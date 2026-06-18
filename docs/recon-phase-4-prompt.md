# Recon — Phase 4 build brief (for Claude Code)

Before writing any code, re-read `CLAUDE.md` and `docs/recon-spec-v3.md` features 3 (Pacing
strategy) and 4 (Fueling plan). Confirm back to me, in your own words, that this phase is
fully deterministic (no Claude API calls) and that every output is a range with surfaced
assumptions, not a single confident number. Then show me your plan in plan mode and wait for
approval.

Phases 1 to 3 are shipped: auth, profile (weight, FTP, experience level, unit preference),
races, units layer, GPX upload + deterministic parsing (distance, elevation, smoothed grade,
sustained climbs and descents as segments), the AI course-analysis pipeline, the brief page
at `/races/[id]` with Section 01 (course) and Section 02 (AI analysis), and URL import. Build
Phase 4 on top of all of it and reuse it. In particular, reuse the deterministic GPX segments
already computed in Phase 2 as the input to pacing.

---

## What Phase 4 is

Two new brief sections, both pure calculation, both grounded:
- Section 03 — Pacing: segment-by-segment effort targets and a total-time estimate as a
  range, from the course segments plus the rider's FTP, weight, and experience.
- Section 04 — Fueling: carb / fluid / sodium per-hour targets and a timeline with time and
  distance markers, from the estimated duration, intensity, and rider weight, grounded in
  published sports-nutrition guidelines.

This phase makes ZERO Claude API calls. It is deterministic math. The `race_briefs` columns
`pacing_strategy_json` and `fueling_plan_json` already exist (nullable, from Phase 2) — this
phase populates them. Recompute and overwrite when inputs change (new GPX, edited profile,
edited assumptions). Cache the result in those columns; render from the cache.

---

## Scope — Phase 4 only

1. A pacing engine (`src/lib/pacing/`) — power model, total-time range, per-segment efforts.
2. A fueling engine (`src/lib/fueling/`) — research-grounded rates, totals, and a timeline.
3. Section 03 and Section 04 on the brief page, matched to the v5 design.
4. Graceful handling of missing rider inputs (prompt to fill profile, never guess).
5. Every recommendation shows its grounding: the formula and inputs used, or the cited
   guideline.

Do NOT build: weather, checklist, or PDF (Phase 5), the premium `bikes` table or per-bike
setup (Phase 7 — use sensible default bike/gear mass as a surfaced assumption for now), race
reports or calibration (Phase 9), or any AI synthesis of the plan. No Claude calls this phase.

---

## The honesty rule for this phase (no false precision)

MTB and gravel time prediction from FTP is inherently rough. Do not present a single finish
time. Every estimate is a range, and every range carries the assumptions it rests on, shown
to the user and editable where reasonable. Confidence is lower than the deterministic course
metrics, and the UI says so. This is the no-guessing principle for calculated advice: a
number the model can't stand behind precisely is shown as a range with its basis, or not at
all.

---

## Pacing engine (`src/lib/pacing/`)

Use a standard cycling power model. For a segment at grade θ, the power needed to hold speed
v is:

```
P = (1/η) · [ Crr·m·g·cos(θ)·v  +  0.5·ρ·CdA·v³  +  m·g·sin(θ)·v ]
```

Invert per segment: given the rider's sustainable power for the event and the segment grade,
solve for v (numerically is fine), then segment time = length / v. Sum across the Phase 2
segments for total time.

Sustainable power for the event:
- If FTP is set: sustainable power = FTP × an intensity factor (IF) that depends on event
  duration. Use a documented IF-by-duration curve, roughly: ~1 hr 0.88, ~2 hr 0.80, ~3 hr
  0.74, ~4 hr 0.69, 6 hr+ / ultra 0.60. Duration and IF are circular (you need duration to
  pick IF, IF to compute duration), so solve iteratively: seed a duration, pick IF, compute
  time, repeat until it converges (a few iterations).
- If FTP is not set but experience level is: fall back to a coarser W/kg estimate by
  experience (clearly lower confidence, wider range), using weight.
- If neither FTP nor weight is available: do not invent a time. Show an empty state that
  links to the profile to add FTP and weight.

Default assumptions (surface ALL of these to the user as the basis, and make the obvious ones
editable on the brief page):
- Bike + gear mass: ~12 kg MTB, ~10 kg gravel (added to rider weight). Total mass m.
- Crr by discipline (rough, surface-dependent): MTB ~0.015, gravel ~0.010. Note it's an
  assumption; real surface varies.
- CdA: ~0.35 MTB, ~0.32 gravel (upright position).
- Air density ρ: adjust for altitude using the race's elevation —
  ρ ≈ 1.225 · exp(−elevation_m / 8500). Many target races are at 1800–3000 m, which is not
  negligible. Note that altitude also reduces sustainable aerobic power (~6–8% per 1000 m
  above ~1500 m); apply this as a documented reduction to sustainable power and surface it.
- Drivetrain efficiency η ≈ 0.97, g = 9.81.

Output:
- Total time as a RANGE (e.g. apply a ± band reflecting the model's uncertainty, wider for
  MTB/technical, wider when on the experience-level fallback). Show a confidence label.
- Per-segment effort targets: for each climb / descent / flat segment, the target power (and
  %FTP) and an RPE, plus the segment's contribution to total time. Climbs near or just below
  threshold, descents as recovery, framed as guidance.
- A surfaced "assumptions used" panel listing mass, Crr, CdA, air density / altitude, IF, and
  which rider inputs drove it. This panel IS the source citation for pacing.

---

## Fueling engine (`src/lib/fueling/`)

Grounded in established endurance sports-nutrition guidelines (cite them as the basis; these
are research ranges, not invented):

- Carbohydrate per hour, by estimated duration and intensity:
  - under ~45–60 min: minimal / none needed
  - ~1–2 hr: ~30–60 g/hr
  - ~2–3 hr: ~60–90 g/hr
  - over ~2.5–3 hr: up to ~90 g/hr, and trained athletes using multiple-transportable-carb
    (glucose:fructose) mixes can target ~90–120 g/hr
  Present as a target with a range, scaled toward the higher end for longer/higher-intensity
  events, and note the gut-training caveat for the top of the range.
- Fluid per hour: ~400–800 ml/hr default range, higher in heat. Sweat rate is individual and
  not known unless the user provides it, so present a range and say it's conditions- and
  individual-dependent. (Phase 5's weather will let this tighten later; do not pull weather
  in this phase.)
- Sodium per hour: ~300–700 mg/hr typical, up to ~1000+ for heavy/salty sweaters in heat.
  Present as a range.
- Totals: per-hour rate × estimated duration (from the pacing engine). If duration is a
  range, totals are ranges.
- Timeline: distribute intake across the duration mapped to course position via the pacing
  time estimates — e.g. a carb intake every ~30–45 min and fluid every ~15–20 min, each
  tagged with its time mark and the distance/segment it falls on.
- Pre-race meal + morning timing: ~1–4 g/kg carbohydrate in the 1–4 hr before start (using
  the rider's weight), with a simple timing recommendation. General guidance.
- If weight is not set: scale what you can and show an empty state for the weight-dependent
  parts linking to the profile.

Include a brief, non-intrusive note that these are general research-based ranges, individual
needs vary, and this is not medical advice. Frame everything as adequate fueling for
performance (athletes commonly under-fuel) — never restriction, never weight loss.

---

## Grounding / no-guessing for calculated advice

Every number on screen traces to one of two things, and the UI makes that visible:
1. A calculation — show the inputs and assumptions that produced it (the assumptions panel,
   the rider inputs used).
2. A published guideline — cite it as the basis (e.g. the carb-per-hour research ranges).

When a required rider input is missing, prompt the user to add it to their profile. Never
substitute a guessed value to fill the gap. Lower-confidence fallbacks (experience-level
instead of FTP) are allowed but must be labeled as such with a wider range.

---

## UI — brief page Sections 03 and 04

- Add Section 03 (Pacing) and Section 04 (Fueling) below the existing course and AI-analysis
  sections, matched to the v5 Brief design: mono section numbers, hairline borders, tabular
  figures, accent only on the genuinely key numbers.
- Pacing: the total-time range up top with its confidence label, a per-segment effort
  table (segment, grade, target power/%FTP, RPE, time), and the collapsible "assumptions
  used" panel.
- Fueling: per-hour targets (carb/fluid/sodium) with ranges, the totals, the timeline, and
  the pre-race meal note, plus the brief guidance disclaimer.
- All values in the user's unit preference via the Phase 1 units layer (distance, elevation;
  fluid in ml vs oz; weight where shown). Time as H:MM:SS. Power in watts.
- Where inputs are missing, the section shows a clean empty state linking to the profile,
  consistent with the empty-state pattern from earlier phases.
- Recompute when GPX, profile, or editable assumptions change; persist to
  `pacing_strategy_json` / `fueling_plan_json`.

---

## Schema

Likely none required — reuse existing `race_briefs` JSON columns and existing profile fields
(weight, FTP, experience). If you find you need an optional editable assumption stored per
race (e.g. a user-overridden bike weight), add a single nullable column in a small
`004_*.sql` migration and walk me through running it; otherwise no migration. Do not add the
premium `bikes` table — that's Phase 7.

---

## How to work with me

Same as before. I rely on you for architecture and can't reliably catch subtle math mistakes
in review, so:
- Start in plan mode; show the plan, the file structure, and the exact pacing/fueling formulas
  and constants you'll use; wait for my approval. I'll check the model before you build.
- Explain the pacing model and the iterative duration solve in plain language.
- Stop with exact steps if a migration is needed.
- Don't invent product behavior or rider inputs; if the spec is silent, ask.
- Before calling Phase 4 done: `npm run dev` builds clean; a race with a GPX and a profile
  with FTP + weight shows a pacing range with a per-segment table and a visible assumptions
  panel, and a fueling plan with ranges, a timeline, and the pre-race note; removing FTP or
  weight produces a clean "add this to your profile" empty state instead of a guessed number;
  changing the profile or assumptions recomputes; everything is in the user's units; and it
  matches v5. Then commit with clear messages and push.

When you've read the docs, confirm the deterministic-and-ranges principle and outline your
Phase 4 plan, including the exact formulas and default constants.
