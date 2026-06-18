# Recon — Phase 3 build brief (for Claude Code)

Before writing any code, re-read `CLAUDE.md` and `docs/recon-spec-v3.md` feature 1 ("Race
input by URL — smart fetcher"). Confirm back to me the "extraction proposes, the user
confirms, never invent" principle in your own words, then show me your plan in plan mode and
wait for approval.

Phases 1 and 2 are shipped: auth, profile, races with RLS, units layer, manual race entry,
GPX upload to Supabase Storage, deterministic GPX parsing, the AI course-analysis pipeline
with evidence-required validation, and the brief page at `/races/[id]`. Build Phase 3 on top
of all of it and reuse it. Do not rebuild any of it.

---

## What Phase 3 is

A smart URL importer. The user pastes a race URL; the app fetches the page, extracts the
race fields and any GPX link with AI, pulls the page text as the race description, and shows
the user a review screen pre-filled with what it found (and what it couldn't). The user
edits and confirms, then the race is created using the existing creation path, with the GPX
auto-attached and processed when one was found. This makes Phase 2's manual description paste
automatic.

It is mostly a pre-fill layer over existing functionality. The race row, `race_description`
column, storage bucket, `processGpxAction`, and brief page already exist. Reuse them.

---

## Scope — Phase 3 only

1. A URL import entry point (e.g. an "Import from URL" option on the dashboard / add-race).
2. Server-side page fetching: `fetch` + Cheerio for static HTML (see the fetch strategy
   below). No headless browser this phase.
3. AI extraction of structured race fields from the page, evidence-grounded, never invented.
4. Deterministic detection of GPX links on the page; auto-download + process when a direct
   `.gpx` URL exists, reusing Phase 2's pipeline.
5. A review-and-confirm screen: pre-filled fields with their source, blanks for what wasn't
   found, user edits and confirms before the race is saved.
6. Graceful fallback to the existing manual entry whenever fetch or extraction fails.

Do NOT build: a headless browser / Playwright tier (deferred — leave a clean seam for it),
pacing or fueling (Phase 4), weather/checklist/PDF (Phase 5), competitor scout or anything
that scrapes results or other riders (Phase 10, and out of scope here). This phase fetches
only the single race page the user explicitly pastes.

---

## Fetch strategy (`src/lib/fetch/`)

- Fetch the pasted URL server-side with `fetch`. Set a normal browser User-Agent and a
  timeout (~10s). One request per import; do not crawl or follow links beyond the GPX.
- Load the HTML into Cheerio. Strip `script`, `style`, `nav`, `header`, `footer`, and other
  chrome. Extract the main visible text, collapse whitespace, and cap it (~12k characters)
  before sending to the model — pages can be huge.
- Deterministically scan all `<a href>` for GPX links: any href ending in `.gpx` or clearly
  pointing at a GPX download. This is a string match, not an AI task — find candidates in
  code and hand them to the logic directly.
- Detect the "static fetch returned nothing useful" case (almost no text, or an obvious
  client-rendered shell). When that happens, do NOT guess — return a clear "couldn't read
  this page automatically" result that routes the user to manual entry with the URL saved.
- Architecture seam: structure the fetcher so a second tier (a hosted headless-browser
  fetch) could be added later behind the same interface, without touching the extraction or
  UI. Build only the `fetch`+Cheerio tier now.

---

## AI extraction (`src/lib/ai/extract.ts`) — no guessing

- Use Claude Haiku for this (cheap extraction is exactly its job). Add `extractionModel:
  'claude-haiku-4-5-20251001'` to `src/lib/ai/config.ts` alongside the existing Sonnet
  constant; keep it a swappable constant. Server-only, same as the Phase 2 AI modules.
- Forced tool use, same robust pattern as Phase 2. Define a tool whose input schema is the
  extracted fields, each field paired with the evidence that grounds it:
  - `name`, `race_date`, `location`, `distance`, `elevation_gain`, `discipline`
    (`mtb` | `gravel`), and `gpx_url` if found in the text.
  - For each field: the value (or null) plus a short `source_excerpt` quoting the page text
    it came from, and a `confidence` (`high` | `medium` | `low` | `insufficient_data`).
- The hard rule: if the page does not state a field, return null with
  `insufficient_data`. Never infer or invent a value to fill a gap. Distance and elevation
  especially: only extract numbers the page actually states. Validate the tool output with
  zod (reuse the Phase 2 validation approach); drop or null any field whose value isn't
  backed by a `source_excerpt`.
- Discipline: only set `mtb` or `gravel` when the page makes it clear; otherwise null and
  let the user pick.
- Units: pages may state miles/feet or km/m. Capture the number and its stated unit, and
  convert to metric for storage via the Phase 1 units layer. If the unit is ambiguous, leave
  it for the user to confirm on the review screen rather than guessing.

---

## GPX auto-download

- If a direct `.gpx` link was found: download it server-side, upload to the existing
  `gpx-files` bucket under the user's id (use `{ upsert: true }`), set `races.gpx_url`, and
  run the existing `processGpxAction` so deterministic metrics compute immediately. Reuse
  Phase 2 end to end; do not write a parallel path.
- If the course is on a third-party viewer (RideWithGPS, Komoot, Strava) rather than a
  direct `.gpx`: detect and surface it as "GPX found here, but it needs a manual upload,"
  and route to the existing manual upload. Do not attempt to scrape those services.
- If no GPX is found: that's fine — the race is created without one and the brief page's
  existing upload control handles it later.

---

## Review-and-confirm UX

- After fetch + extraction, show a review screen (not an immediate save). Pre-fill the race
  form with the extracted values. For each field, show a small source indicator (the page
  excerpt it came from) and surface low/insufficient fields as empty for the user to fill.
- The extracted page text populates the `race_description` field (editable), so Phase 2's
  manual paste is now automatic.
- The user edits anything, fills blanks, and confirms. On confirm, create the race via the
  existing creation path with `source_url` set and `fetch_status` set appropriately, attach
  the GPX if downloaded, then redirect to the brief page.
- This review step is the no-guessing principle as UX: the AI proposes, the human confirms.
  Never auto-save extracted data without the confirm step.

---

## Schema — `supabase/migrations/003_import.sql`

Keep it minimal; most columns already exist (`source_url`, `fetch_status`, `gpx_url`,
`race_description`).
- Optionally add `races.import_json jsonb` to store the raw extraction result (fields +
  evidence + confidence) for transparency and debugging. Nullable.
- `fetch_status` values used this phase: `pending`, `fetched`, `failed`, `manual`.
- No new RLS surface beyond what already protects `races`. Confirm the existing policies
  cover the new column.

---

## Errors and edge cases (all degrade to manual, never to invention)

- Fetch fails (404, timeout, blocked, non-HTML): show a clear message, keep the URL, route to
  manual entry.
- Page has no recognizable race data: don't invent fields; show what little was found (maybe
  nothing) and let the user fill the form.
- Client-rendered page returns an empty shell: detect it, say so, route to manual.
- Be a polite fetcher: one request, real User-Agent, timeout, no retries hammering the site.

---

## How to work with me

Same as Phases 1 and 2. I rely on you for architecture and can't reliably catch subtle code
mistakes in review, so:
- Start in plan mode; show the plan and file structure; wait for my approval.
- Explain non-obvious decisions in plain language, especially anything in the fetch tiering
  or the extraction validation.
- Stop with exact steps when only I can act (running the 003 migration; there's no new
  external account this phase since the Anthropic key already exists).
- Don't invent product behavior; if the spec is silent, ask.
- Before calling Phase 3 done: `npm run dev` builds clean; pasting a real race URL fetches
  the page, extracts fields with visible sources, and pre-fills the review screen; missing
  fields come back empty rather than invented; a direct `.gpx` link auto-downloads and
  produces course metrics via the existing pipeline; a JS-heavy or broken URL falls back to
  manual entry cleanly; and confirming creates the race and lands on the brief. Then commit
  with clear messages and push.

When you've read the docs, confirm the "propose, confirm, never invent" principle and outline
your Phase 3 plan.
