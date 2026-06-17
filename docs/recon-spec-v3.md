# Recon — Feature Spec v3

A hyper-specific race intelligence tool for MTB and gravel racers. Paste a race link, get a deeply researched briefing that actually goes with you to the start line.

---

## Core principle: No guessing.

This is the most important rule in the entire app. It overrides everything else.

The AI must never fabricate information. If evidence is thin or missing, the app shows nothing rather than a confident-sounding guess. This is enforced architecturally, not just by prompt instruction.

### How we enforce it

1. **Structured AI output with mandatory evidence.** Every AI-generated claim returns as JSON with this shape:
   ```
   {
     claim: string,
     evidence: [{ source: string, url: string, excerpt: string }],
     confidence: "high" | "medium" | "low" | "insufficient_data"
   }
   ```
   No `evidence` array means the claim is dropped server-side before reaching the user.

2. **Confidence-tiered rendering.**
   - `high`: render normally
   - `medium`: render with a subtle "Based on limited data" badge
   - `low`: do not render
   - `insufficient_data`: show clean empty state

3. **Source transparency.** Every AI claim is clickable and shows the sources it pulled from.

4. **Calculated, not generated, where possible.** Pacing math, fueling math, weather impact are computed from formulas with documented inputs. AI is only used for synthesis of unstructured text (course descriptions, race reports, competitor profiles).

---

## Platform

- Web app, mobile-responsive, dark mode only
- PWA with full offline-first race-day mode (premium)

## Disciplines

- MTB (XC, marathon, ultra-endurance)
- Gravel

## Units

- Imperial by default
- Metric toggle in settings
- Storage standard: all data stored in metric, converted at display time

## Monetization

Freemium. Free tier gets the core race brief online. Premium unlocks competitor scout (with sandbag detector), post-ride analysis, race-day mode with offline access, season planner.

---

## The strategic flywheel

These features compound. Each one feeds the next, making Recon defensible over time:

1. User imports race → gets brief (Tier 1)
2. User uses race-day mode on race morning → captures real conditions, recovery, decisions (Tier 2)
3. User logs race report after → captures planned vs actual (Tier 2)
4. Future briefs auto-calibrate to user's actual race-day reality (Tier 2)
5. Aggregated user data feeds competitor scout / sandbag detector (Tier 2, anonymized)
6. The longer a user stays, the better Recon predicts them — switching costs compound

This is the moat. v1 doesn't need it, but the architecture should anticipate it.

---

## Feature tiers

### Tier 1: Core (v1, free)

**1. Race input by URL (smart fetcher)**
- User pastes any race URL (Bikereg, Intermountain Cup, USAC, race-specific sites)
- Fetcher pulls page, AI extracts structured data: name, date, location, distance, elevation, discipline, GPX link if present
- AI fact-checks extracted data against visible source on the page
- If GPX is found, auto-download
- If extraction is incomplete, fall back to manual confirmation, never invent
- Manual GPX upload remains as backup

**2. Course analysis**
- Parse GPX for distance, elevation gain, max grade, sustained climbs, technical descents
- AI identifies critical sections only when supported by GPX + race description text
- Visual elevation chart with annotated critical sections
- Each annotation shows confidence and source
- Empty state when data insufficient

**3. Pacing strategy**
- User inputs FTP, recent race times, or experience level
- Math-based segment-by-segment effort targets calculated from grade, distance, rider inputs
- Total time estimate as a range with confidence interval
- Rules surface only when grounded in course data

**4. Fueling plan**
- Calculated from race duration, intensity zone distribution, rider weight
- Carb/hour, sodium/hour, fluid/hour targets from published research
- Specific timeline with mile/time markers
- Pre-race meal recommendation, race morning timing

**5. Weather integration**
- Pull forecast for race location and date (OpenWeatherMap)
- AI interpretation only when forecast within 7 days
- Outside that window: show historical climate normals with explicit framing

**6. Race day checklist**
- Auto-generated from race profile, weather, distance
- Gear, nutrition pack, pre-race timeline
- User can check off, add custom items, save

**7. PDF race brief export**
- One-page printable PDF, jersey-pocket-friendly
- Course profile thumbnail, pacing key points, fueling timeline, checklist, weather summary
- Generated server-side, downloadable from race brief page

**8. User dashboard**
- Saved races (upcoming and past)
- Days-until-race countdown
- Profile with weight, FTP, experience, bike specs

**9. Auth**
- Email/password + Google OAuth via Supabase
- Free tier and paid tier flag

---

### Tier 2: Premium (paid, build after Tier 1 ships)

**10. Race Day Mode**
*The signature premium feature. Activates the morning of any saved race.*

A dedicated mobile-first route at `/race/[id]/today`. Walks through:

- **Wake check (5 min after waking):** sleep hours, sleep quality 1-5, HRV (manual entry or Garmin import), perceived recovery 1-5, body weight (hydration check vs baseline)
- **Conditions update:** live weather + 6-hour forecast, wind direction overlaid on course, temperature curve for race duration, overnight changes flagged
- **Gear call:** tire pressure (front/rear PSI calculated from rider weight + tire size + conditions), suspension settings (compression/rebound clicks for user's specific fork), kit recommendations (jersey/baselayer/arm warmers/vest based on temp + wind), eyewear, hydration setup
- **Drop bag manifest:** what goes in each lap's drop bag, generated from fueling timeline + course laps + gear list. Print-friendly.
- **Pre-race timeline:** personalized backwards from start time. Wake → coffee window → solid food cutoff → on bike → warm-up → start. Each item is a checkbox.
- **Mid-race adjuster (ultras only):** input current time/feel at aid stations, get adjusted pacing for remaining laps

**11. Competitor Scout with Sandbag Detector**

For races with public results history (Bikereg, USAC, race websites):

- User selects category
- Recon scrapes past results, identifies multi-year category attendees
- Per competitor: avg finish time, performance trajectory, related race results, inferred strength profile (climber/all-rounder/sprinter)
- AI synthesis with full source citations

**Sandbag detection (within scout):**
- Two-tier flag system
- Tier 1 (light): "Three riders in your category have placed top-5 in higher categories at recent races. They may be sandbagging."
- Tier 2 (deep): synthesizes results + race history + course-similarity analysis. "Rider X placed 3rd in Cat 1 at IMC #2 last month but signed up for Cat 2 here. Climbing power profile puts him at the front of Cat 1."
- Ethical line: never accuses, only flags inconsistencies. Always sourced. All public data.
- Privacy: public results only, no Strava scraping

**12. Race Report Capture & Compounding Calibration**

After every race, structured debrief:

- Auto-pull finish time and placement when possible (Bikereg, USAC results)
- Free text + structured tags: what worked, what didn't, mechanicals, nutrition issues, weather surprises
- Lap-by-lap breakdown for ultras: time per lap, RPE per lap, food consumed, problems
- **Planned vs actual comparison:** "You planned 1:48, finished 1:53. Climb pace was 8% slower than projected. Fueling held up. RPE on lap 2 climb was 9/10 vs expected 7/10."

**The compounding part:**
- After 3+ races, pattern recognition surfaces: "Across your last four races, you start 11% above plan power on lap 1. Adjusting future briefs accordingly."
- Future briefs explicitly note calibration: "Your pacing zones for this race are calibrated 7% conservative based on your last three race reports."
- The longer you use Recon, the more accurate YOUR briefs get vs anyone else's

**13. Offline Race-Day Mode**
*The "your competitors don't have this" feature.*

Most races happen in places without cell signal. Premium users get full offline access to their race brief on race day.

- Service worker caches everything when user views race brief while online
- Auto-refresh and re-cache at T-7, T-3, T-1 days
- Within 24 hours of race day, proactively pre-cache: brief JSON, elevation SVG, fonts, icons, PDF, race-day mode shell
- Visible "Available offline" badge per race when fully cached
- "Last synced: X hours ago" indicator at all times in offline mode
- All race-day mode flow works entirely offline (no network calls during race-day prep)
- Honest about limitations: weather updates and live results require connection

What's cached:
- Race brief (full)
- Elevation chart and course data
- Pacing plan
- Fueling timeline
- Drop bag manifest
- Race-day checklist
- Gear setup recommendations
- Pre-race timeline
- Weather snapshot from last sync

What's NOT available offline:
- URL fetcher (needs network)
- Live weather updates
- Competitor scout refresh
- Race report submission (queued for next sync)

**14. Season Planner**
- Add A-races, B-races, C-races for the year
- Schedules training emphasis, taper, recovery
- Conflict detection (can't peak twice in 3 weeks)

---

### Tier 3: Future (do not build in v1 or v2)

- Training plan generation
- Daily ride tracking
- Weight training
- Calorie tracking
- Strava/Garmin integration (read-only HRV/sleep import is the exception, considered for race-day mode)
- Trailforks integration
- Live race-day broadcasting/social
- Native mobile app
- Team/coach features

---

## Tech stack

- **Frontend**: Next.js 14 (App Router), React, Tailwind CSS, shadcn/ui
- **Backend**: Next.js API routes (serverless on Vercel)
- **Database**: Supabase (Postgres + auth + storage)
- **AI**: Claude API (Sonnet for synthesis, Haiku for cheap extraction)
- **Scraping**: Playwright for JS-heavy sites, fetch + Cheerio for static HTML
- **Weather**: OpenWeatherMap API (free tier)
- **GPX parsing**: `gpxparser` npm package
- **Charts**: Recharts
- **PDF generation**: `@react-pdf/renderer` or Puppeteer
- **Offline**: Workbox for service worker, IndexedDB via `idb` for local storage
- **Payments**: Stripe
- **Hosting**: Vercel

---

## Build order

Each phase is its own Claude Code session.

**Phase 1: Skeleton (1-2 days)** — Auth, dashboard shell, profile, manual race entry, units toggle

**Phase 2: GPX + course analysis (3-4 days)** — Upload, parse, elevation chart, AI course analysis with grounded output

**Phase 3: URL fetcher (2-3 days)** — Smart fetcher with AI extraction, GPX auto-download, manual fallback

**Phase 4: Personalization (2 days)** — Pacing, fueling, all grounded with sources

**Phase 5: Weather + checklist + PDF (2-3 days)** — Weather API, AI checklist, PDF export

**Phase 6: Polish + PWA basics (1-2 days)** — Manifest, service worker shell, mobile responsive, loading states

**Phase 7: Premium foundations (3-4 days)** — Stripe, paywall, season planner

**Phase 8: Race-day mode (4-5 days)** — Wake check, conditions, gear call, drop bag, pre-race timeline, mid-race adjuster

**Phase 9: Race report capture + compounding calibration (3-4 days)** — Debrief flow, planned vs actual, pattern recognition across races

**Phase 10: Competitor scout + sandbag detector (5-7 days)** — Bikereg/USAC scraping, name disambiguation, results normalization, sandbag flagging logic

**Phase 11: Full offline race-day mode (3-4 days)** — Workbox, IndexedDB, smart pre-caching, offline UI states

---

## Database schema (rough)

```
users
  id, email, weight_kg, ftp, experience_level,
  unit_preference, tier, created_at

bikes (premium)
  id, user_id, name, type, fork_model, shock_model,
  tire_size_front, tire_size_rear, base_pressure_front, base_pressure_rear

races
  id, user_id, name, date, location, distance_km,
  elevation_gain_m, discipline, gpx_url, source_url,
  fetch_status, manual_entry, created_at, cached_for_offline_at

race_briefs
  id, race_id, course_analysis_json, pacing_strategy_json,
  fueling_plan_json, weather_json, checklist_json,
  generated_at, last_refreshed_at

ai_sources
  id, race_brief_id, claim_id, source_type,
  source_url, excerpt, confidence

race_day_logs (premium)
  id, race_id, user_id, sleep_hours, sleep_quality,
  hrv, perceived_recovery, body_weight, gear_chosen_json, completed_at

race_reports (premium)
  id, race_id, user_id, finish_time, placement, category,
  laps_json, narrative, tags, created_at

user_calibration (premium)
  id, user_id, last_recalculated_at, ftp_actual_offset,
  pacing_offset_climbing, pacing_offset_flats, fueling_actual_uptake,
  notes_json -- pattern recognition output

competitor_reports (premium)
  id, race_id, user_id, report_json, sandbag_flags_json, generated_at
```

---

## What this spec is NOT specifying yet

- Specific UI mockups (we have v4 mockup as reference, will iterate)
- Exact Claude API prompts per feature (drafted per phase)
- Stripe webhook details (Phase 7)
- Detailed scraping logic for competitor scout (its own spec doc when we get to Phase 10)
- Sandbag detection thresholds and ethics review (its own spec doc)

---

## Final reminders

1. **No guessing.** Every AI output cites sources. Thin sources = empty state.
2. **Phase boundaries are real.** Don't build Phase 5 features in Phase 2.
3. **Math first, AI second.** Deterministic calculations wherever possible.
4. **Imperial display, metric storage.** Don't mix.
5. **Mobile-first responsive.** Race-day users will be on phones, possibly offline.
6. **The flywheel matters.** Race-day mode → race report → calibration → better briefs. This loop is the moat.
