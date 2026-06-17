# Recon — Complete Project Handoff

*Last updated: 17 June 2026*

This document is everything about Recon. The product, the spec, the design, the principles, and where the project stands. A new Claude conversation (or a new collaborator) should be able to read this and pick up exactly where the work left off.

---

## Part 1 · What is Recon?

Recon is a hyper-specific race intelligence tool for MTB and gravel racers. The product promise is in one line: paste a race link, get a deeply researched briefing.

It compresses what currently takes a racer 3 hours of digging through Reddit threads, race director emails, Pinkbike reports, YouTube course previews, and Strava segments into a 30-second AI-synthesized brief — with sources cited for every claim, and no guessing where data is thin.

**The product vision in one sentence:**
A tool that feels like an unfair advantage — the kind racers screenshot to send to friends, the kind that makes you a sharper competitor the more you use it.

**Why it's defensible:**
Race day mode captures real conditions, race report capture logs planned vs actual, and that data calibrates future briefs. After 5 races, your version of Recon predicts you better than any new app ever could. This is the moat.

---

## Part 2 · The user (me)

The product is being built by Peter, a freshman in Sandy, Utah, with a base level of code knowledge and intermediate HTML/CSS. He competes in Utah high school MTB (4th at state championship, XC) and is training for the 25-Hour MTB endurance race at Frog Hollow as his A-race.

His own use of Recon is the test case. He's building it for himself first. Monetization is a "nice if it happens" goal, not the primary driver. This matters because it means: every feature should be one he himself wants to use, not theoretical features for a theoretical user.

The plan is to "vibe code" the project — use Claude Code as the primary builder with detailed phase-by-phase prompts, because hands-on coding skill is limited. The spec needs to be precise enough that Claude Code makes good architectural decisions without the user catching mistakes in code review.

---

## Part 3 · The core principle that overrides everything

**No guessing.**

This is the most important rule in the entire app. It overrides everything else, including feature completeness, including UI niceness, including launch deadlines.

The AI must never fabricate information. If evidence is thin or missing, the app shows nothing rather than a confident-sounding guess. This is enforced architecturally, not just by prompt instruction.

### How it's enforced

**Structured AI output with mandatory evidence.** Every AI-generated claim returns as JSON:

```
{
  claim: string,
  evidence: [{ source: string, url: string, excerpt: string }],
  confidence: "high" | "medium" | "low" | "insufficient_data"
}
```

No evidence array means the claim is dropped server-side before reaching the user.

**Confidence-tiered rendering.**
- `high`: render normally
- `medium`: render with a subtle "Based on limited data" badge
- `low`: do not render
- `insufficient_data`: show clean empty state ("We don't have enough data on this yet")

**Source transparency.** Every AI claim has a visible ↳ arrow showing the sources it pulled from. Users can verify everything.

**Calculated, not generated, where possible.** Pacing math, fueling math, weather impact are computed from formulas with documented inputs. AI is only used for synthesis of unstructured text (course descriptions, race reports, competitor profiles). Not for "intelligent estimates."

**Empty states everywhere.** Every AI section has a designed "we don't have enough info" state. These are not errors, they're features. The forecast section at 180 days out literally says "Forecast unavailable" and shows historical climate normals instead of inventing a forecast. This is the principle made tangible.

---

## Part 4 · The strategic flywheel (the moat)

These features compound. Each one feeds the next.

1. **User imports race** → gets brief (Tier 1, free)
2. **User opens Race Day Mode** on race morning → captures real conditions, recovery, decisions made (Tier 2, premium)
3. **User logs race report** after the race → captures planned vs actual (Tier 2, premium)
4. **Future briefs auto-calibrate** to user's actual race-day reality (Tier 2, premium)
5. **Aggregated user data** feeds Competitor Scout / Sandbag Detector (Tier 2, premium, anonymized)
6. **The longer a user stays**, the better Recon predicts them — switching costs compound

v1 doesn't need this loop to work, but the data architecture has to anticipate it from day one.

---

## Part 5 · Platform decisions (locked)

- **Web app**, mobile-responsive
- **Dark mode only.** No light mode. The user hates light modes and doesn't want to maintain two themes.
- **PWA-ready** (manifest + service worker) with full offline-first race-day mode (premium feature)
- **Disciplines:** MTB (XC, marathon, ultra-endurance) and Gravel only. Not road, not triathlon.
- **Units:** Imperial by default, metric toggle in settings. ALL data stored in metric in the database, converted at display time. This is non-negotiable.
- **Monetization:** Freemium. Free tier gets the core race brief online. Premium unlocks Race Day Mode, Competitor Scout (with sandbag detector), Race Report Capture, Offline Mode, and Season Planner.

---

## Part 6 · Feature tiers

### Tier 1 (v1, free, build first)

**1. Race input by URL — smart fetcher.** User pastes any race URL. Fetcher pulls the page. Claude AI extracts structured data (name, date, location, distance, elevation, discipline, GPX link). Fact-checks against visible source. Auto-downloads GPX if found. Falls back to "couldn't auto-fetch this field, please confirm" rather than guessing. Manual GPX upload as backup.

**2. Course analysis.** Parse GPX for distance, elevation gain, max grade, sustained climbs, technical descents. AI identifies critical sections ONLY when supported by GPX gradient data + race description text. Visual elevation chart with annotated critical sections. Every annotation shows confidence and sources.

**3. Pacing strategy.** User inputs FTP, recent race times, or experience level. Math-based segment-by-segment effort targets calculated from grade, distance, rider inputs. Total time estimate as a range, not a single number, with confidence interval.

**4. Fueling plan.** Calculated from race duration, intensity zone distribution, rider weight. Carb/hour, sodium/hour, fluid/hour targets from published sports nutrition research. Specific timeline with mile/time markers. Pre-race meal, race morning timing.

**5. Weather.** Pull forecast for race location and date (OpenWeatherMap free tier). AI interpretation only when forecast is within 7 days. Outside that window: show historical climate normals with explicit framing ("Historical average for this date and location"). Never invent a forecast.

**6. Race day checklist.** Auto-generated from race profile, weather, distance. Gear, nutrition pack, pre-race timeline. User can check off, add custom items.

**7. PDF brief export.** One-page printable PDF, jersey-pocket-friendly. Course profile thumbnail, pacing key points, fueling timeline, checklist, weather summary.

**8. User dashboard.** Saved races (upcoming and past). Days-until-race countdown. Profile with weight, FTP, experience, bike specs.

**9. Auth.** Email/password + Google OAuth via Supabase. Free tier and paid tier flag in user record.

### Tier 2 (premium, after Tier 1 ships)

**10. Race Day Mode** — the signature premium feature. Activates the morning of any saved race. A dedicated mobile-first route. Walks through:

- *Wake check (5-10 min after waking):* sleep hours, sleep quality 1-5, HRV (manual or Garmin import), perceived recovery 1-5, body weight (hydration vs baseline). Calibrates the day's plan based on inputs.
- *Conditions update:* live weather + 6-hour forecast, wind direction overlaid on course, temperature curve for race duration, any overnight changes flagged.
- *Gear call:* tire pressure (front/rear PSI calculated from rider weight + tire size + conditions), suspension (compression/rebound clicks for user's specific fork — requires bike profile), kit choice decision tree (jersey/baselayer/arm warmers/vest based on temp + wind), eyewear, hydration setup (bottle vs pack).
- *Drop bag manifest:* what goes in each lap's drop bag, generated from fueling timeline + course laps + gear list. Print-friendly.
- *Pre-race timeline:* personalized backwards from start time. Wake → coffee window → solid food cutoff → on bike → warm-up → start. Each item is a checkbox.
- *Mid-race adjuster (ultras only):* at aid stations, input current time/feel, get adjusted pacing for remaining laps.

**11. Competitor Scout with Sandbag Detector.** For races with public results history (Bikereg, USAC). User selects category. Recon scrapes past results, identifies multi-year category attendees. Per competitor: avg finish time, performance trajectory, related race results, inferred strength profile (climber/all-rounder/sprinter). AI synthesis with full citations.

Sandbag detection inside the scout:
- Tier 1 (light): "Three riders in your category have placed top-5 in higher categories at recent races. They may be sandbagging."
- Tier 2 (deep): synthesizes results + race history + course-similarity analysis. "Rider X placed 3rd in Cat 1 at IMC #2 last month but signed up for Cat 2 here."
- Ethical line: never accuses, only flags inconsistencies, always linked to public sources. Public results only, no Strava scraping (TOS).

**12. Race Report Capture & Compounding Calibration.** After every race, structured debrief. Auto-pulls finish time and placement from Bikereg/USAC when possible. Free text + structured tags. Lap-by-lap breakdown for ultras. Planned vs actual comparison.

The compounding part: after 3+ races, pattern recognition surfaces. "Across your last four races, you start 11% above plan power on lap 1." Future briefs explicitly note calibration: "Your pacing zones are calibrated 7% conservative based on your last three race reports."

**13. Offline Race-Day Mode.** Premium users get full offline access to their race brief on race day. Service worker caches everything when user views brief online. Auto-refresh and re-cache at T-7, T-3, T-1 days. Visible "Available offline" badge per race when fully cached. "Last synced: X hours ago" indicator. Entire race-day mode flow works offline. Honest about limitations: live weather and live results require connection.

The marketing positioning: "Most races don't have signal. Most apps need it. Recon doesn't."

**14. Season Planner.** Add A-races, B-races, C-races for the year. Schedules training emphasis, taper, recovery. Conflict detection (can't peak twice in 3 weeks).

### Tier 3 (do not build in v1 or v2)

Tempting but kills timelines. Park them:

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

## Part 7 · Tech stack (locked)

- **Frontend:** Next.js 14 (App Router), React, Tailwind CSS, shadcn/ui components
- **Backend:** Next.js API routes (serverless on Vercel)
- **Database:** Supabase (Postgres + auth + storage)
- **AI:** Claude API (Sonnet for synthesis, Haiku for cheap extraction tasks)
- **Scraping:** Playwright for JS-heavy sites, fetch + Cheerio for static HTML
- **Weather:** OpenWeatherMap API (free tier)
- **GPX parsing:** `gpxparser` npm package
- **Charts:** Recharts (elevation profiles, pacing visualizations)
- **PDF generation:** `@react-pdf/renderer` or Puppeteer
- **Offline:** Workbox for service worker, IndexedDB via `idb` for local storage
- **Payments (later):** Stripe
- **Hosting:** Vercel (free tier covers v1)
- **Storage:** Supabase Storage for uploaded GPX files

---

## Part 8 · Build order (phases for Claude Code)

Each phase is its own Claude Code session with its own focused prompt. Phases must not be combined.

**Phase 1: Skeleton (1-2 days)**
Next.js project setup, Tailwind, shadcn/ui. Supabase auth (email + Google). User dashboard shell with empty states. Manual race entry form. Profile page (weight, FTP, experience, units toggle). Database schema for users and races. Imperial/metric conversion utilities.

**Phase 2: GPX + course analysis (3-4 days)**
GPX upload + parsing. Elevation chart rendering. Claude API integration with structured output for course analysis. Confidence-tiered rendering of critical sections. Race brief page.

**Phase 3: URL fetcher (2-3 days)**
Smart URL fetcher with AI extraction. Site-aware logic for Bikereg + Intermountain Cup as priority targets. Fallback to manual entry when extraction fails. GPX auto-download from race pages.

**Phase 4: Personalization (2 days)**
Pacing strategy generation (math + AI explanation). Fueling plan generation (math + AI explanation). All outputs grounded with sources/formulas.

**Phase 5: Weather + checklist + PDF (2-3 days)**
Weather API integration with forecast vs historical framing. AI race day checklist. PDF export of full brief.

**Phase 6: Polish + PWA basics (1-2 days)**
PWA manifest, service worker shell. Mobile responsiveness pass. Loading states, error handling, empty states. Source citation UI throughout.

**Phase 7: Premium foundations (3-4 days)**
Stripe integration, paywall logic. Season planner.

**Phase 8: Race-day mode (4-5 days)**
Wake check, conditions, gear call, drop bag, pre-race timeline, mid-race adjuster. Mobile-first.

**Phase 9: Race report capture + compounding calibration (3-4 days)**
Debrief flow, planned vs actual, pattern recognition across races. The flywheel feature.

**Phase 10: Competitor scout + sandbag detector (5-7 days)**
Bikereg/USAC scraping, name disambiguation, results normalization, sandbag flagging logic. Hardest feature. Deserves its own spec doc.

**Phase 11: Full offline race-day mode (3-4 days)**
Workbox, IndexedDB, smart pre-caching, offline UI states.

End of Phase 6 = v1 ships. Premium features begin Phase 7.

---

## Part 9 · Database schema (rough)

```
users
  id, email, weight_kg, ftp, experience_level,
  unit_preference (imperial/metric), tier (free/paid),
  created_at

bikes (premium)
  id, user_id, name, type, fork_model, shock_model,
  tire_size_front, tire_size_rear,
  base_pressure_front, base_pressure_rear

races
  id, user_id, name, date, location, distance_km,
  elevation_gain_m, discipline (mtb/gravel),
  gpx_url, source_url, fetch_status, manual_entry,
  created_at, cached_for_offline_at

race_briefs
  id, race_id, course_analysis_json, pacing_strategy_json,
  fueling_plan_json, weather_json, checklist_json,
  generated_at, last_refreshed_at

ai_sources
  id, race_brief_id, claim_id, source_type,
  source_url, excerpt, confidence
  -- Every AI claim's sources stored for transparency

race_day_logs (premium)
  id, race_id, user_id, sleep_hours, sleep_quality,
  hrv, perceived_recovery, body_weight,
  gear_chosen_json, completed_at

race_reports (premium)
  id, race_id, user_id, finish_time, placement, category,
  laps_json, narrative, tags, created_at

user_calibration (premium)
  id, user_id, last_recalculated_at, ftp_actual_offset,
  pacing_offset_climbing, pacing_offset_flats,
  fueling_actual_uptake, notes_json
  -- Pattern recognition output

competitor_reports (premium)
  id, race_id, user_id, report_json,
  sandbag_flags_json, generated_at
```

All physical units stored in metric (kg, km, meters, °C). Imperial is a display-time conversion only.

---

## Part 10 · The design language

This is critical and was iterated on heavily. The aesthetic is more important than features for the "feels like an unfair advantage" effect.

### The vibe (named explicitly)

"Serious tool, almost a secret weapon." References:
- **Bloomberg Terminal** — information density, no decoration
- **Linear.app** — restraint, dark, professional, fast
- **Are.na** — quiet, indexed, intentionally non-viral
- **Tactical/military aviation HUDs** — single-color, no chrome

What it explicitly avoids: the "vibe-coded AI website" look (glassmorphism, gradients, big hero text with one accent word, monospace-everywhere, Lucide icons in every section, shadcn defaults untweaked).

### Design rules

**Color palette:**
- Background: `#0a0a0a` (near-black, not pure black)
- Elevated surfaces: `#121212`, `#181818`
- Primary text: `#f5f5f5`
- Secondary text: `#b8b8b8` (must be readable, not muted into the background)
- Tertiary text: `#707070` (for metadata, timestamps)
- Quaternary text: `#4a4a4a` (for dimmest UI elements, separators)
- Accent: `#ff7a45` (bright orange, used surgically)
- Accent soft background: `rgba(255, 122, 69, 0.08)`
- Borders: `#222222` (line), `#2e2e2e` (line-2 for slightly stronger)
- Semantic: success `#7dd87d`, warn `#ffb84d`, danger `#ff6b6b`

**Typography:**
- Display/body: Inter Tight (300, 400, 500, 600, 700 weights)
- Monospace: JetBrains Mono (with `font-feature-settings: 'tnum' 1, 'zero' 1` for tabular numbers)
- Display text uses light weight (300) at large sizes for editorial feel
- Body is 14px default, 16px for race names and important labels
- Labels are 10.5px monospace, uppercase, letter-spacing 0.1em, in tertiary gray

**Layout principles:**
- Hairline borders (1px) hold the layout together, not panels or cards
- Generous spacing: 24px+ padding in containers, 64px gaps between sections
- Tables over card grids for dense data
- Reference codes everywhere (e.g. race ID like `25HFH-26`, section numbers `01`, `02`)
- Single accent color used surgically: critical numbers, primary actions, brand mark, key data points only

**Tone of copy:**
- Confident, slightly conspiratorial, treats user as a peer
- No marketing copy, no apologetic explanations, no exclamation points
- Short, declarative, slightly clipped — coach voice, not assistant voice
- Specific numbers and sources over vague summaries
- Example before: "Most decisive section." Example after: "The race breaks here. Three of the last four winners attacked on this section."
- Example before: "Post-climb. Fatigue zone, prioritize calories." Example after: "Post-climb fatigue zone. Prioritize calories now or you'll bonk by mile eleven."

**Small touches that signal craft:**
- Status bar at top with session indicator, pulse-animated green dot
- Bottom status bar with sync time, version number
- "Last refreshed X min ago" timestamps
- Visible offline-ready badges (green) on cached races
- Reference codes per race
- Section numbers (`01`, `02`, `03`)
- Subtle pulse animation on the online indicator
- "↳" arrow before source citations

### Latest mockup version

The current canonical mockup is `recon-v5.jsx`. It includes all five views: Dashboard, Brief, Race Day mode, Report, Profile. It demonstrates the design language, the no-guessing principle (empty states, source citations), the strategic flywheel (calibration callouts, planned vs actual deltas), and the offline indicators.

When rebuilding the mockup or referencing the design, this v5 file is the source of truth.

---

## Part 11 · Open questions and decisions still pending

- **Domain name:** "Recon" confirmed available as a product name in cycling (no existing app uses it as a product name, only as a feature term). Need to buy a domain. Candidates: recon.app, recon.cc, getrecon.com, ridrecon.com.
- **Bike profile UI:** Phase 8 needs users to enter their specific fork/shock/tire so gear recommendations work. UX for this needs design work.
- **Sandbag detection thresholds:** What confidence level triggers a flag? Needs careful tuning to avoid false positives.
- **Sandbag detection ethics:** Final language for "flagged" vs "accused." Lean conservative.

---

## Part 12 · Current build status

**Code written:** None yet. Spec phase only.

**Mockups completed:** 5 iterations. v5 is current.

**User's computer status:** About to factory reset to run better. Estimated $1,000 budget from a small aeration side hustle to upgrade hardware within ~2 weeks.

**Next concrete action:** Once computer is reset and set up with Node, Git, VS Code, Claude Code, and accounts created (GitHub, Vercel, Supabase, OpenWeatherMap, Anthropic API), the Phase 1 prompt for Claude Code needs to be written. The Phase 1 prompt should be detailed and specific because the user is relying on Claude Code to make good architectural decisions without manual code review.

**Setup checklist for after factory reset:**
1. Run all OS updates fully
2. Install browser, password manager
3. Install Node.js LTS
4. Install Git (Xcode CLI tools on Mac)
5. Install VS Code + Tailwind/React/Prettier extensions
6. Install Claude Code (`npm install -g @anthropic-ai/claude-code`)
7. Create accounts: GitHub, Vercel (link to GitHub), Supabase (create `recon` project, save API keys), OpenWeatherMap, Anthropic API (add $5-10 credit)
8. Make a project folder
9. Run `claude` in that folder
10. Paste the Phase 1 prompt (to be written next)

---

## Part 13 · What the next conversation should do

If this handoff is being read by a new Claude conversation, here's what to know:

**The user has spent significant time iterating with prior-Claude on this spec.** Do not start from scratch. Do not re-litigate decisions that are marked as locked above. Specifically, do not:
- Question the "no guessing" principle (it's the entire product)
- Suggest light mode (the user hates it)
- Suggest building the bigger "everything app" version (this was already considered and rejected)
- Suggest training plans, calorie tracking, or other Tier 3 features for v1
- Suggest a different tech stack
- Suggest different names than Recon

**Do help with:**
- Writing the Phase 1 prompt for Claude Code (the most pressing need)
- Drafting the AI prompts for Phase 2 (course analysis), Phase 4 (pacing/fueling), Phase 5 (checklist) etc. when those phases come
- Refining the mockup further if asked
- Troubleshooting setup or build issues
- Thinking through edge cases on features
- Spec refinements when the user has new ideas

**Tone:** The user prefers direct, honest assessments over validation. Casual and concise. Plain text formatting. No em dashes. Practical step-by-step guidance. Pushback is welcome when warranted — the user has explicitly said this. Do not flatter, do not over-explain, do not bullet-point everything.

**Context on the user:** Peter is a high school freshman with significant interests in MTB racing, endurance training, finance, and AI tools. He runs an aeration/pressure-washing business with friends and has prior experience setting up OpenClaw (a local Claude-API-driven bot) on a DigitalOcean droplet. He has some web dev background but is leaning on Claude Code as the primary builder.

---

## Part 14 · Files that go with this handoff

These should be uploaded to the new conversation alongside this document:

1. `recon-spec-v3.md` — the formal feature spec document
2. `recon-v5.jsx` — the latest UI mockup (React artifact)
3. Optional: previous mockup iterations (v3, v4) for design history reference

---

## Final reminders

- **No guessing.** Every AI output cites sources. Thin sources = empty state. This is the entire product.
- **Phase boundaries are real.** Don't build Phase 5 features in Phase 2. The temptation to scope creep will kill the project.
- **Math first, AI second.** Use deterministic calculations wherever possible. AI is only for unstructured-text synthesis.
- **Imperial display, metric storage.** Don't mix.
- **Mobile-first responsive.** Race-day users will be on phones, possibly offline.
- **The flywheel matters.** Race-day mode → race report → calibration → better briefs. This loop is the moat.
- **The design language is the product.** "Serious tool, almost a secret weapon." Bloomberg Terminal energy. Not a vibe-coded AI app.
