# Recon — Revised Roadmap (supersedes the build order in spec v3)

*Last updated: June 2026. This reflects decisions made after v1 shipped and replaces the
original Phase 7–11 ordering in `recon-spec-v3.md`. The core principles in the spec (no
guessing, math-first, imperial display / metric storage, dark-only, phase discipline) all
still hold.*

---

## Where things stand

**v1 is shipped and live at ridewithrecon.com.** Phases 1–6 are complete: auth, profile,
three input paths (URL / GPX / manual), deterministic course analysis, AI course insights
(sourced + confidence-tiered), pacing, fueling, weather, checklist, PDF brief, plus the
Phase 6 polish (onboarding, laps, archive/delete, mobile, PWA basics).

**The post-v1 cluster is also done:** security review, analytics + a locked-down admin
dashboard, legal (privacy policy + terms), the landing page + brand icon, OAuth fixes, and the
foldable pocket-card PDF redesign.

What follows is the premium and growth arc, starting at Phase 7.

---

## Cross-cutting principles for everything below

1. **Tier-aware, but open.** Every premium feature (Phase 8 onward, plus the usage limits in
   Phase 7) is built behind the existing `tier` flag, with the gate defaulting OPEN — everyone
   gets in for now. This makes turning on payments later a switch, not a renovation. Never build
   a premium feature with no notion of tiers.
2. **Payments come later, separately.** Stripe and the paywall are deferred to their own phase,
   slotted in once there's a real user base and evidence people want to pay — not tied to a
   number. Build the valuable features first, unlocked.
3. **Usage limits = the future monetization mechanism.** The free-tier usage caps built in
   Phase 7 are the same machinery as paid tiers later; the paid tier just raises the ceiling.
4. **Cost visibility.** The expensive thing is the Anthropic API. Surface usage/cost in the
   admin dashboard so cost is always visible as users grow.
5. **Messaging discipline.** Describe Recon as "free while in early access," never "free
   forever." Update the terms when payments arrive.
6. **Grounding hierarchy (the no-guessing principle, applied to estimates).** When Recon
   estimates performance, observed evidence beats a model. Order of preference: the user's real
   ride/race data on relevant terrain (best) → their FTP + physics model → their experience
   level (roughest). Estimates stay confidence-tiered and range-based — more confident with
   better evidence, never falsely precise.

---

## Phase 7 — Premium & cost foundations + gear garage

Tier-flagged but unlocked. No Stripe.
- **Gear garage:** the spec's `bikes` feature — per-bike name, type, fork model, shock model,
  tire sizes, and baseline tire pressures (front/rear). This is the data Race-Day Mode's gear
  call builds on.
- **Tier system wiring:** premium features check `tier`; the gate defaults open.
- **Usage limits:** tier-aware caps on the expensive AI endpoints (course analysis, URL
  extraction, weather interpretation). Generous limits for now. Free stuff (viewing, editing,
  PDF download) stays unlimited. Hitting a limit degrades gracefully with a clear "resets on X"
  message — never a raw error.
- **Cost visibility:** add Anthropic API usage + rough cost to the admin dashboard.

## Phase 8 — Race-Day Mode

The signature premium feature; depends on Phase 7's gear garage. Tier-flagged but open.
- Wake check (sleep, HRV/recovery, body weight vs baseline).
- Conditions update (live weather + course-overlaid wind/temperature for race time).
- **Gear call:** calculated tire pressure (from rider weight + tire size + conditions) and
  suspension settings for the user's specific fork — anchored to the garage baselines.
- Drop bag manifest, personalized pre-race timeline, and the ultras-only mid-race adjuster.

## Phase 9 — Ride-file calibration (the strongest grounding source)

*The feature where the user uploads a real ride to ground the estimate in their actual
performance, instead of relying only on the FTP + physics model.*
- Upload a ride file — a pre-ride of the actual race course (highest confidence) OR any similar/
  relevant past ride (lower confidence) — and Recon reads the real power + time + position data.
- **Formats: GPX, TCX, and FIT.** Note: GPX/TCX are XML (parse with existing tooling); FIT is a
  binary format and needs a dedicated parser library — this is the bulk of the new work.
- Match the ride's segments to the race's segments by grade, build a **personal performance
  profile** (the rider's real watts/speed per grade band), and use it to calibrate pacing and
  fueling — replacing model assumptions with observed evidence.
- Confidence-tiered and range-based: high confidence for a true pre-ride of the course, lower for
  a loosely-similar ride. Never a falsely precise single number.
- Builds the shared **calibration engine** that Phase 10 also uses. (Order with Phase 10 is
  flexible; this goes first because it's immediately valuable and builds the engine.)

## Phase 10 — Race reports + calibration

- Post-race debrief: finish time/placement (auto-pulled where possible), structured tags,
  lap-by-lap for ultras, planned-vs-actual comparison.
- Feeds the same calibration engine from Phase 9 with real race results, so future briefs
  compound toward the user's reality over time.
- **Also the results backbone for field estimation:** a user's own logged finish times live here
  and feed Phases 11–12.

## Phase 11 — Field estimation (basic)

*The reframed "competitor scout" — benchmarking and self-placement, NOT sandbag detection. The
adversarial sandbag-flagging from the original spec is dropped.*
- Cross-reference this year's entrants against their past results at this race / similar races,
  using results sources that are **statically fetchable** (the existing fetch + Cheerio path).
- Drop the user's (now calibration-sharpened) predicted finish time into the field to estimate
  where they'd place.
- Grounded and sourced, with confidence (same no-guessing discipline). Public results only.

## Phase 12 — Field estimation (complete)

- Add the **headless-browser data tier** (the capability deferred back in Phase 3, motivated by
  JS-heavy sites like intermountaincup.com) so JavaScript-heavy results sources become readable.
  This also improves the URL importer.
- Name disambiguation / results normalization across events, and richer field analysis.

## Phase 13 — Full offline race-day mode

Last on purpose — offline caching wraps around finished, stable features.
- Service worker (Workbox), IndexedDB, smart pre-caching at T-7/T-3/T-1, "available offline"
  and "last synced" states, honest about what needs a connection.

## Payments & paywall — its own phase, timing TBD

Slotted in once there's a user base and signal people want to pay. Stripe, subscription state,
webhooks, billing edge cases. At this point the open tier gates close to their real limits, and
the terms get the billing/subscription/refund language.

---

## Parked items (real, not forgotten — slot in when it fits)

- **Account & data deletion (self-service):** currently handled on request by email. Deserves
  its own careful pass (cascades through races, briefs, sources, storage; privacy-relevant).
  Natural fit around the payments/account phase.
- **Season planner:** smaller premium feature from the spec (A/B/C races, taper, conflict
  detection). Not yet slotted; fold into a premium phase when convenient.
- **Security follow-ups:** the CSP header (deferred for needing a staging env — Vercel preview
  deploys cover that) and zod validation across all server actions.
- **Landing-page 3D:** the hero animation can be enriched later; the static page stands on its
  own now.
- **Race-Day Mode navigation/presentation pass:** Race-Day Mode is built as a section inside the
  race brief (section 07) for now — that's a build-it-first placement, not its final home. Later,
  give it a proper presentation: make it VERY prominent on a race the day before / day of (e.g. a
  dedicated race-day view that takes over, surfaced front-and-center on the dashboard and the race
  when the race is imminent), and a cleaner in-race placement (e.g. a Brief vs Race Day toggle)
  the rest of the time. Not a global top-bar tab — it's race-specific, so the top bar (which is
  global) can't answer "which race?". Do this pass after Phase 8's features all work; check the
  original v5 design for navigation intent.

---

## Dependency notes (why this order)

- Phase 8 (Race-Day Mode) needs Phase 7's gear garage → 7 before 8.
- Phases 9 and 10 share one calibration engine; Phase 9 (ride files) builds it and is
  immediately useful, Phase 10 (race results) reuses it. Order between them is flexible.
- Phases 11–12 (field estimation) lean on the user's own results from Phase 10 → 10 before 11.
- Phase 12 needs the headless-browser tier → it lands there (and helps the importer too).
- Phase 13 (offline) caches finished features → it goes last.
- Payments gate features that must already exist and be wanted → after a user base.
