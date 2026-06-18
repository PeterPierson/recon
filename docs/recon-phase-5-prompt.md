# Recon — Phase 5 build brief (for Claude Code)

Before writing any code, re-read `CLAUDE.md` and `docs/recon-spec-v3.md` features 5 (Weather),
6 (Race day checklist), and 7 (PDF export). Confirm back to me how the no-guessing rule
applies to weather (real forecast only inside the forecast horizon, historical normals beyond,
clearly framed) and then show me your plan in plan mode and wait for approval.

Phases 1 to 4 are shipped and live on ridewithrecon.com: auth, profile, races, units layer,
GPX parsing with lat/lon profile points, AI course analysis, URL import, and the deterministic
pacing + fueling engines on the brief page (Sections 01–04). Build Phase 5 on top of all of it
and reuse it — especially the fueling totals (for the checklist's nutrition pack) and the GPX
coordinates (for the weather location).

This is the last build phase before v1. After this comes Phase 6 (polish + PWA) and v1 ships.

---

## What Phase 5 is — three features

- Section 05 — Weather: forecast or historical normals for the race location and date, with a
  short grounded AI interpretation when a real forecast exists.
- Section 06 — Race-day checklist: auto-generated from distance/duration, weather, and
  discipline; checkable, with user-added custom items, persisted.
- PDF export: a one-page, print-friendly, jersey-pocket brief generated server-side and
  downloadable from the brief page.

The `weather_json` and `checklist_json` columns already exist on `race_briefs` (from Phase 2,
nullable). Populate them. Likely no migration needed; if you need one small column, use a
`005_*.sql` file and walk me through it.

---

## Scope — Phase 5 only

1. A weather module behind a provider interface, implemented with Open-Meteo (see below).
2. Forecast-vs-normals logic with honest framing, plus a brief grounded AI weather read.
3. A deterministic race-day checklist with AI as an optional grounded supplement.
4. A `@react-pdf/renderer` one-page PDF export, print-friendly.
5. The three new brief sections / the export control, matched to v5 (the PDF is the one
   intentional exception to dark-only — see PDF section).

Do NOT build: Race Day Mode (Phase 8), offline caching / service worker (Phase 11), Stripe or
any paywall (Phase 7), or per-bike gear setup (Phase 7). Use the existing profile + computed
data only.

---

## Weather (`src/lib/weather/`)

- Put the provider behind an interface (`getForecast(lat, lon, date)` /
  `getNormals(lat, lon, date)`) so it's swappable. Implement with **Open-Meteo** (free, no API
  key, no account). The spec named OpenWeatherMap; we're using Open-Meteo because its free tier
  provides both a multi-day forecast and a free historical archive, with no key. Keep the
  interface clean so OWM could be added later.
- Location resolution: use the race's GPX start coordinate (first profile point lat/lon) when a
  GPX exists. If no GPX, geocode the race `location` text via Open-Meteo's free geocoding
  endpoint. If neither yields coordinates, show an empty state asking for a GPX or a clearer
  location — never invent a location.
- Forecast horizon logic (the no-guessing core):
  - If the race date is within Open-Meteo's forecast horizon (~14 days), fetch the real
    forecast: temperature curve across the race window, wind speed + direction, precipitation
    probability, conditions. This is deterministic display data.
  - If the race date is beyond the horizon, fetch the historical archive for that calendar date
    across the last several years and present averaged "typical conditions" — explicitly
    labeled as historical normals, not a forecast. Make the framing unmissable.
- Grounded AI interpretation (only when a real forecast exists): a short race-specific read
  (e.g. exposure on a known climb, a cold descent, wind on an open section), grounded in the
  forecast values and the course segments. Reuse the Phase 2 AI pattern: forced tool use,
  evidence required (cite the forecast figures), confidence-tiered, validated, dropped if
  unsupported. No AI interpretation in the normals case — there's no forecast to ground on, so
  show the normals plainly.
- Cache `weather_json` with a `fetched_at`. Re-fetch when stale (forecast older than ~6–12 h)
  or on an explicit refresh. Normals can cache longer.

---

## Race-day checklist (`src/lib/checklist/`)

Deterministic-first, grounded, reliable. The bulk is rule-based; AI is an optional supplement,
never the source of essential items.

- Deterministic core, generated from data you already have:
  - Nutrition pack: derived from the Phase 4 fueling totals (e.g. number of gels/bars to hit
    the carb target, bottles to hit fluid, sodium). Reuse the fueling plan, don't recompute.
  - Clothing/gear from weather: rule-based mapping of temperature / wind / precipitation to
    items (base layer, vest, arm warmers, jacket, gloves, eyewear). Use the Phase 5 weather
    when available; degrade gracefully when it isn't.
  - Discipline/essentials: helmet, shoes, spares (tube/plug/CO2), multitool, pump, lights for
    night/endurance events, hydration setup. Vary by MTB vs gravel.
  - Pre-race timeline: simple backward schedule from a user-entered start time (wake, eat,
    arrive, warm up, stage). If no start time, prompt for one rather than guessing.
- Optional AI supplement: a few course-specific items grounded in the course analysis or race
  description (e.g. "extra sealant — the description notes goathead thorns"). Clearly marked,
  evidence-cited, confidence-tiered, droppable. Never let AI add essentials the rules already
  own, and never invent.
- Interactivity + persistence: items are checkable; the user can add custom items and remove
  suggested ones. Persist the generated items, checked state, and custom items in
  `checklist_json`. Group by category, match v5 styling.

---

## PDF export

- Use **`@react-pdf/renderer`**, not Puppeteer. Puppeteer needs a headless browser that doesn't
  run cleanly on Vercel serverless (the same reason we deferred Playwright); `@react-pdf/renderer`
  is pure JS and works server-side fine.
- Generate server-side in a route handler (e.g. `src/app/races/[id]/brief.pdf/route.ts`) that
  loads the brief data and streams the PDF with a `Content-Disposition: attachment` filename
  like `recon-{race-ref}.pdf`. Add a "Download PDF" control on the brief page.
- One page, dense, jersey-pocket. Include: the race header + ref code, a course-profile
  thumbnail (draw the elevation profile as an SVG path using `@react-pdf/renderer`'s SVG
  primitives, same data as the on-screen chart), pacing key points (total-time range + the key
  climbs/efforts, condensed), the fueling timeline, a weather summary, and the checklist.
- Print-friendly theme — the one intentional exception to dark-only. Light background, dark
  text, accent `#ff7a45` used sparingly, brand fonts (register Inter Tight + JetBrains Mono;
  Helvetica fallback is acceptable if registration is troublesome). Reason: a printable
  jersey-pocket page on a dark background wastes ink and prints poorly. This applies to the PDF
  only; the app stays dark.
- Reuse the already-computed brief data; do not recompute pacing/fueling or re-call any AI for
  the PDF. If a section has no data (e.g. no weather yet), omit it cleanly rather than printing
  an empty box.

---

## Grounding / no-guessing recap for this phase

- Weather: a forecast renders only when one really exists for that date; otherwise historical
  normals, explicitly labeled. AI interprets only a real forecast, with cited figures.
- Checklist: essentials are deterministic rules; AI items are grounded and droppable.
- Missing inputs (no coordinates, no start time, no fueling/weather yet) produce clean empty
  states or prompts, never invented values.

---

## How to work with me

Same as before. I rely on you for architecture and can't reliably catch subtle mistakes in
review, so:
- Start in plan mode; show the plan, the file structure, the weather provider interface, and
  the checklist rule tables; wait for approval.
- Explain non-obvious decisions in plain language, especially the forecast-vs-normals threshold
  and the PDF rendering approach.
- Stop with exact steps if a migration is needed. (No new external account this phase —
  Open-Meteo needs no key, and the Anthropic key already exists for the weather interpretation.)
- Don't invent product behavior; if the spec is silent, ask.
- Before calling Phase 5 done: `npm run dev` builds clean; a near-term race shows a real
  forecast with a grounded interpretation; a far-out race shows clearly-labeled historical
  normals with no AI forecast claims; the checklist generates from fueling + weather +
  discipline, is checkable, persists, and takes custom items; and the brief downloads as a
  clean one-page print-friendly PDF with the course thumbnail, pacing, fueling, weather, and
  checklist. Then commit with clear messages and push (which also deploys to the live site).

When you've read the docs, confirm the weather no-guessing logic and outline your Phase 5 plan.
