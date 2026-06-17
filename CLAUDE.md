# CLAUDE.md — Recon

Recon is a race intelligence tool for MTB and gravel racers. Paste a race link, get a
deeply researched briefing with sources cited for every claim.

This file is the standing context for the project. For full detail read
`docs/recon-spec-v3.md` and `docs/recon-handoff.md`. For the canonical design, read
`docs/recon-v5.jsx` and match it.

---

## Non-negotiables (do not violate, do not re-litigate)

1. **No guessing.** The AI never fabricates. Every AI-generated claim returns structured
   JSON with a mandatory `evidence` array and a `confidence` field
   (`high | medium | low | insufficient_data`). A claim with no evidence is dropped
   server-side before it ever reaches the user. `low` = do not render.
   `insufficient_data` = show a designed empty state, not an error. This is enforced in
   code, not just in prompts. It overrides feature completeness, UI polish, and deadlines.

2. **Math first, AI second.** Pacing, fueling, and weather impact are deterministic
   calculations from documented formulas and inputs. AI is only for synthesizing
   unstructured text (course descriptions, race reports, competitor profiles). Never use
   AI for "intelligent estimates" of anything that can be calculated.

3. **Imperial display, metric storage.** All physical quantities are stored in metric
   (kg, km, m, °C). Imperial is a display-time conversion only. Never store imperial.

4. **Dark mode only.** No light theme. Do not add one.

5. **Disciplines are MTB (XC, marathon, ultra) and gravel only.** Not road, not triathlon.

---

## Tech stack (locked)

Next.js (App Router) + React + Tailwind + shadcn/ui. Supabase (Postgres + auth + storage).
Claude API (Sonnet for synthesis, Haiku for cheap extraction). Playwright + Cheerio for
scraping. OpenWeatherMap for weather. `gpxparser` for GPX. Recharts for charts.
`@react-pdf/renderer` or Puppeteer for PDF. Workbox + `idb` for offline. Stripe (later).
Vercel for hosting. Supabase Storage for uploaded GPX files.

Version note: the project is scaffolded on **Next.js 16**. The original spec said Next 14,
which reached end of life in October 2025. Same framework, current major version.
Turbopack is the default bundler, React 19 ships with it, and shadcn/ui works on 16.

---

## Design language (the design IS the product)

North star: "serious tool, almost a secret weapon." Bloomberg Terminal information density,
Linear's restraint, tactical/aviation-HUD single-color discipline. Explicitly NOT the
vibe-coded-AI-app look: no glassmorphism, no gradients, no giant hero with one accent word,
no untweaked shadcn defaults, no Lucide icons in every section.

**Palette:**
- Background `#0a0a0a` (near-black, not pure black)
- Elevated surfaces `#121212`, `#181818`
- Text: primary `#f5f5f5`, secondary `#b8b8b8`, tertiary `#707070`, quaternary `#4a4a4a`
- Accent `#ff7a45` — used surgically only: critical numbers, primary actions, brand mark
- Borders `#222222` (line), `#2e2e2e` (line-2)
- Semantic: success `#7dd87d`, warn `#ffb84d`, danger `#ff6b6b`

**Type:**
- Inter Tight for display + body. Display uses light weight (300) at large sizes.
- JetBrains Mono for numbers + labels, with tabular figures (`font-feature-settings:
  'tnum' 1, 'zero' 1`).
- Labels: 10.5px mono, uppercase, 0.1em letter-spacing, tertiary gray.

**Layout:**
- Hairline 1px borders hold the layout together, not cards or panels.
- Generous spacing (24px+ container padding, large gaps between sections).
- Tables over card grids for dense data.
- Reference codes everywhere (race IDs like `25HFH-26`, section numbers `01`, `02`).

**Copy:** coach voice, not assistant voice. Confident, clipped, declarative. No marketing
copy, no exclamation points, no apologies. Specific numbers and sources over vague summaries.

`docs/recon-v5.jsx` is the source of truth for all of the above.

---

## Confidence-tiered rendering (how "no guessing" looks on screen)

- `high` — render normally.
- `medium` — render with a subtle "Based on limited data" badge.
- `low` — do not render at all.
- `insufficient_data` — show a clean, designed empty state ("We don't have enough data on
  this yet"). Empty states are features, not failures.

Every AI claim shows its sources with a visible `↳` arrow. Users can verify everything.

---

## Build order — phases are real boundaries

Build strictly one phase at a time. Do NOT build features from a later phase, even if
they seem easy to add now. Scope creep is the single biggest risk to this project.

- **Phase 1 (current): Skeleton.** Supabase auth (email + Google OAuth). Dashboard shell
  with empty states. Manual race entry form. Profile page (weight, FTP, experience level,
  units toggle). Database schema for `users` and `races`. Imperial/metric conversion
  utilities. Stored metric, displayed per user preference.
- Phase 2: GPX upload + parsing, elevation chart, AI course analysis (grounded output).
- Phase 3: URL fetcher with AI extraction (Bikereg + Intermountain Cup first).
- Phase 4: Pacing + fueling generation (math + AI explanation, all sourced).
- Phase 5: Weather + AI checklist + PDF export.
- Phase 6: PWA basics + mobile polish + empty/loading/error states. **v1 ships here.**
- Phase 7+: premium (Stripe, season planner, race-day mode, race reports + calibration,
  competitor scout + sandbag detector, full offline mode).

See `docs/recon-handoff.md` Part 8 for the complete phase list.

---

## Data model anchor

All physical units stored metric. Core v1 tables: `users`, `races`. Brief/AI data
(`race_briefs`, `ai_sources`) arrives Phase 2. Premium tables (`bikes`, `race_day_logs`,
`race_reports`, `user_calibration`, `competitor_reports`) arrive in their phases — but the
schema should not block them later. See handoff Part 9 for the full rough schema.
