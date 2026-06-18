# Recon — Phase 2 build brief (for Claude Code)

Before writing any code, re-read `CLAUDE.md` and skim `docs/recon-spec-v3.md` (feature 2,
"Course analysis") and `docs/recon-v5.jsx` (the Brief view and its elevation chart). The
v5 Brief view is the canonical design for everything you build here. Confirm back to me the
deterministic-vs-AI split described below in your own words before you start, then show me
your plan in plan mode and wait for approval.

Phase 1 is shipped and working: Next.js 16 + Tailwind v4, Supabase auth with `@supabase/ssr`,
`profiles` and `races` tables with RLS, a units layer (`src/lib/units.ts`), a profile page,
dashboard, and manual race entry. Build Phase 2 on top of that. Do not rebuild it.

---

## Scope — Phase 2 only

1. Manual GPX upload, stored in Supabase Storage, linked to an existing race.
2. Deterministic GPX parsing into course metrics (math, no AI).
3. An annotated elevation chart (Recharts), restyled to the v5 design.
4. AI course analysis with structured, evidence-required output (first Claude API call).
5. Confidence-tiered rendering of AI claims with visible sources.
6. A race brief page (`/races/[id]`) that shows the above, matched to the v5 Brief view.
7. Schema additions: `race_briefs` and `ai_sources` tables, plus the storage bucket.

Do NOT build, even if it seems close: the URL fetcher (Phase 3), pacing or fueling
(Phase 4), weather, checklist, or PDF export (Phase 5), or anything premium. GPX arrives by
manual upload only in this phase. If you feel the pull to add a later-phase section to the
brief page, stop.

---

## The core architectural decision: deterministic vs AI

This split is the product. Get it exactly right.

**Deterministic (computed from the GPX, never AI, always shown when a GPX exists).** These
are facts, labeled as calculated:
- Total distance, total elevation gain.
- Max grade — but smooth/resample the elevation data first (raw GPS elevation is noisy and
  produces garbage spikes). Resample to fixed distance intervals and smooth before
  computing any grade, or max grade and segment grades will be wrong.
- Sustained climbs: detect contiguous uphill runs above a grade-and-length threshold;
  report each climb's length, gain, and average grade. Identify the longest and steepest.
- Descent segments by grade (steepness is math).

**AI synthesis (only when grounded in a cited source, confidence-tiered, may be empty).**
This is narrative the GPX cannot tell you:
- Which sections are decisive or race-defining.
- Technical character (rocky, loose, exposed, off-camber) — note that "technical" is NOT
  derivable from a GPX. A GPX has position and elevation, not surface. Steepness is math;
  technicality is a claim that requires source text or it does not exist.
- Strategic notes about specific sections.

Every AI item is a claim with an `evidence` array citing its grounding (a specific GPX
segment and/or an excerpt from the race description). No evidence means the claim does not
exist. Never let the AI infer trail character from elevation alone — that is guessing, and
it is the exact failure mode this whole architecture exists to prevent.

---

## No-guessing enforcement (in code, not just the prompt)

The AI returns claims in this shape:

```
{
  claim: string,
  evidence: [{ source: string, url: string | null, excerpt: string }],
  confidence: "high" | "medium" | "low" | "insufficient_data"
}
```

Build a validation layer (`src/lib/ai/validate.ts`) that runs on the AI output server-side
before anything is stored or rendered:
- Parse the JSON (strip code fences or prose if present).
- Validate the shape with zod.
- Drop any claim whose `evidence` array is empty or missing. This is the hard rule.
- Map confidence to a render decision: `high` renders normally; `medium` renders with a
  subtle "Based on limited data" badge; `low` is dropped and never rendered;
  `insufficient_data` produces a designed empty state, not an error.

Store the surviving validated claims; render from the stored result. Empty states are
features here — when there is no grounded analysis, the section says so cleanly (e.g. "Not
enough sourced data to analyze critical sections yet") rather than showing nothing or
faking confidence.

---

## AI pipeline (`src/lib/ai/`)

- Use the official Anthropic SDK (`@anthropic-ai/sdk`), called only server-side. Add
  `import 'server-only'` to the AI modules. The key is `ANTHROPIC_API_KEY` in `.env.local`,
  never `NEXT_PUBLIC`. Prompt me for it and tell me to get it from console.anthropic.com
  with a few dollars of credit.
- Define the model as a single config constant (`src/lib/ai/config.ts`) so it is swappable.
  Use Claude Sonnet (`claude-sonnet-4-6`) for course-analysis synthesis. Verify the current
  model string against Anthropic's docs if unsure, but keep it a constant either way.
- Get structured output reliably by defining a tool (forced tool use) whose input schema is
  the claims array above, so Claude returns guaranteed-shaped JSON. Keep zod validation as a
  backstop, and retry once on a parse/validation failure before degrading to an empty state.
- The synthesis input is: the deterministic GPX-derived segment data (so the model can cite
  specific segments) plus the user-pasted race description text (the grounding source for
  now; Phase 3's fetcher will populate this field automatically later). If the description
  is empty, the model has only the GPX, which supports steepness/length claims but not
  technical or strategic ones — let it return `insufficient_data` for those rather than
  inventing them.
- Caching: generating analysis costs money and should be deterministic to the user. Run it
  on an explicit "Analyze course" action, store the result in `race_briefs`, and render from
  the stored copy. Provide a manual "Re-generate" action. Do not re-run the AI on every page
  view.
- Handle failures (bad GPX, network, rate limit, unparseable output) gracefully into clear
  states. An AI failure never produces fake data.

---

## Schema — `supabase/migrations/002_briefs_and_sources.sql`

Provide as a migration file and walk me through running it in the Supabase SQL editor, then
update `src/lib/database.types.ts` to match.

- `race_briefs`: `id uuid pk default gen_random_uuid()`,
  `race_id uuid not null references public.races(id) on delete cascade`,
  `course_analysis_json jsonb`, `pacing_strategy_json jsonb`, `fueling_plan_json jsonb`,
  `weather_json jsonb`, `checklist_json jsonb`,
  `generated_at timestamptz`, `last_refreshed_at timestamptz`,
  `created_at timestamptz not null default now()`.
  (Only `course_analysis_json` is populated this phase; the others are nullable for later
  phases. One brief row per race.)
- `ai_sources`: `id uuid pk default gen_random_uuid()`,
  `race_brief_id uuid not null references public.race_briefs(id) on delete cascade`,
  `claim_id text`, `source_type text`, `source_url text`, `excerpt text`,
  `confidence text`, `created_at timestamptz not null default now()`.
  The validated analysis JSON (with embedded evidence) is what the UI reads from
  `course_analysis_json`; also mirror each claim's sources into `ai_sources` for the
  transparency/query layer, keyed by a `claim_id` that appears in both.
- RLS ON for both tables. A user may access a brief (and its sources) only when they own the
  parent race. Write policies that join through `races.user_id = auth.uid()`.

### Storage
- Create a Supabase Storage bucket for GPX files (private, not public).
- Storage policies so a user can upload to and read only their own files (path-scope by
  user id). Store the resulting path in `races.gpx_url`.

---

## GPX upload + parsing

- An upload control on the race's page (and/or race detail) accepting `.gpx`. Validate file
  type and size. Upload to the storage bucket under the user's id, save the path to the
  race.
- Parse server-side with the `gpxparser` package, then run your own smoothing/resampling and
  metric computation on the parsed points (don't trust raw points for grade). Persist the
  deterministic metrics (with the brief, or compute on read — your call, but be consistent).
- All physical values stored metric; displayed via the Phase 1 units layer in the user's
  preferred units. Grade is a percentage, unit-agnostic.

---

## Elevation chart (Recharts) + brief page

- Build the race brief page at `/races/[id]`, protected, matched to the v5 Brief view:
  race ref code and header, a deterministic course-metrics block (distance, gain, max grade,
  climb count, longest/steepest climb), the elevation chart, then the AI critical-sections
  section with confidence treatment and a visible `↳` source citation per claim.
- The elevation chart is elevation vs distance. Restyle Recharts completely to v5 — no
  default gridlines or default colors. Dark background, hairline axes, mono tick labels,
  tabular figures, accent `#ff7a45` used only on genuinely critical annotations. Annotate
  deterministic sustained climbs as bands/markers (these are math, always shown);
  AI-identified sections get the confidence treatment.
- Section ordering and spacing follow v5. Do not stub out future sections (pacing, fueling,
  weather, checklist) — they belong to later phases and should not appear yet.

---

## How to work with me

Same as Phase 1. I rely on you for architecture and can't reliably catch subtle code
mistakes in review, so:
- Start in plan mode; show the plan and file structure; wait for my approval.
- Explain non-obvious decisions in plain language, especially anything about the AI call or
  the validation layer.
- Stop and give exact step-by-step instructions when only I can act (the Anthropic API key,
  running the migration, creating the storage bucket if that's a dashboard step).
- Don't invent product behavior; if the spec is silent, ask.
- Before calling Phase 2 done: `npm run dev` builds clean; I can upload a GPX to a race and
  see correct deterministic metrics and a styled elevation chart; running "Analyze course"
  with a pasted description returns sourced, confidence-tiered claims, and unsourced claims
  are dropped or shown as empty states; the result is cached in `race_briefs`; and it all
  matches the v5 design. Then commit with clear messages and push.

When you've read the docs, confirm the deterministic-vs-AI split back to me and outline your
Phase 2 plan.
