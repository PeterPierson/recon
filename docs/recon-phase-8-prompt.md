# Recon — Phase 8: Race-Day Mode (for Claude Code)

Re-read `CLAUDE.md` and `docs/recon-roadmap-revised.md` (Phase 8). This is the signature premium
feature and the first to use the gear garage. It's a LARGE phase — several sub-features — so in
plan mode, **propose a sensible build order** and expect to build/review in stages. Show me the
plan and wait for approval, especially the data model and the gear-call models.

**Keep it all deterministic / math-first. No AI calls anywhere in this phase** (so no usage-limit
concerns) — rules-based logic throughout, in the no-guessing spirit. Premium-gate everything via
the Phase 7 `tier` machinery (`canUseFeature(tier, 'race-day-mode')`), with the gate still OPEN.
Reuse the existing pacing, fueling, weather, units, and garage code — don't rebuild them.

---

## Data model (migration 006)

A `race_day` table keyed to a race (one per race) holding the inputs:
- `race_id` (FK, unique), `bike_id` (FK → bikes, nullable — the bike being raced), wake-check
  inputs (`sleep_hours`, `sleep_quality`, `hrv`, `race_weight_kg`, `checked_at`), `created_at`.
- RLS: the user can only touch race_day rows for races they own (mirror existing patterns).
- This adds the race↔bike association deferred from Phase 7. Everything else (gear call, timeline,
  drop bag, wind) is COMPUTED on the fly from existing data — don't store derived values.

---

## Components

### 1. Race-Day Mode entry + bike selection
- A "Race Day" section/mode on the race, premium-gated (open). Most relevant near race day; fine
  to be available anytime.
- The user picks which bike (from their garage) they're racing → saved to `race_day.bike_id`. The
  gear call uses it. If the garage is empty, prompt them to add a bike first.

### 2. Conditions refresh
- Reuse the Phase 5 weather. Near race day the race is inside the forecast window, so pull the
  real forecast for the race start time: temperature, wind (speed + direction), precipitation.
- Honesty: hedge by proximity — a forecast 10 days out is softer than 1 day out. Carry the
  existing forecast-vs-normals distinction.

### 3. Gear call — THE safety-critical centerpiece. Grounded, hedged, ranges not gospel.
- **Tire pressure:** compute from an established model — system weight (rider + bike + gear from
  profile/garage), tire width, wheel size, surface (mtb vs gravel), and wet/dry from conditions.
  Output a recommended RANGE (front + rear, rear typically higher) presented as a **tested
  starting point**, not a single authoritative number. Note the model/approach used.
- **Suspension:** sag-based. Give the target sag % for the discipline and a method to set it, plus
  a rider-weight ballpark clearly labeled a STARTING POINT. **Do NOT fabricate a precise
  model-specific air pressure** — air-spring curves vary by fork/shock model and Recon doesn't
  have them. Explicitly tell the user to verify against their specific fork/shock manufacturer's
  chart (name the model from the garage). Methodology + target, not invented precision.
- **Safety framing throughout:** these are starting points to test in a pre-ride, never gospel;
  too-low/too-high tire pressure and wrong suspension have real consequences. Present ranges with
  the reasoning, and defer to the manufacturer for fork-specifics. This is where no-guessing
  matters most.

### 4. Per-segment wind overlay (deterministic geometry)
- For each course segment, compute its bearing (direction of travel) from the GPX, compare to the
  forecast wind direction, and classify the relative wind as head / tail / cross (with the
  component). Highlight the notable into-the-wind climbs/stretches.
- Hedge: it's forecast-based, and wind direction is among the less certain forecast fields —
  present accordingly, more confident closer to race day.

### 5. Wake check (full) — rules-based readiness, hedged
- Morning inputs: sleep hours + quality, HRV / recovery, body weight.
- A **qualitative, hedged readiness read** computed by simple rules (e.g., short sleep + HRV below
  the user's baseline → "readiness: moderate; consider a more conservative opening"). NOT a
  precise physiological prescription, NOT fabricated watt adjustments — a qualitative nudge with
  reasoning. Any pacing suggestion is optional and clearly hedged.
- `race_weight_kg` feeds the gear call (system weight) and power-to-weight; it's race-day weight,
  not a silent overwrite of the profile baseline.

### 6. Pre-race timeline (deterministic)
- A personalized countdown from the race start time: wake, breakfast (digestion-based offset),
  top-off, arrive, warm-up (scaled to discipline — a short XC effort warms up differently than an
  ultra), staging. Derived from start time + standard sports-science timings + race length.

### 7. Drop-bag / feed manifest (deterministic)
- From the fueling plan + race length + conditions (+ laps/feed zones): what to stage — gels,
  bottles, sodium, spare layers if cold, etc. For lapped races, per-lap staging. Derive from the
  fueling totals you already compute; let the user note feed-zone points if needed.

### 8. Ultra mid-race adjuster (deterministic, ultras only)
- For long races: input current status (elapsed time, distance done, how it's going / behind
  pace) → recompute pacing + fueling for the REMAINING course by reusing the existing engines on
  the remaining distance. Show only for long/ultra races (or behind an explicit toggle).
- It's a recalculation tool — hedged, not a guarantee.

---

## How to work with me
- Plan mode first. Show: the `race_day` schema + RLS; the **tire-pressure model and the
  suspension/sag approach** (this is what I'll scrutinize — it must be grounded and hedged, not
  invented precision); how each component reuses existing engines; and your proposed BUILD ORDER
  for staging this large phase.
- Everything deterministic, no AI calls. Premium-gated via the Phase 7 tier flag (open). Reuse
  pacing/fueling/weather/units/garage. Units follow the existing layer (metric storage, display
  conversion; tire pressure in psi per Phase 7).
- Before declaring done (per built component): bike selection saves; conditions pull the real
  forecast near race day; the gear call gives grounded hedged ranges that defer to the fork
  manufacturer for suspension specifics; the wind overlay classifies segments correctly; the wake
  check gives a hedged rules-based readiness read and its weight feeds the gear call; the timeline
  and drop-bag derive correctly; and the ultra adjuster recomputes the remaining course. Commit
  and push as you complete logical chunks.

When you've read this and the roadmap, outline your plan with the data model, the gear-call
models, and your staged build order.
