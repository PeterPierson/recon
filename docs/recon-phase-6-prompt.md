# Recon — Phase 6 build brief (for Claude Code)

Before writing any code, re-read `CLAUDE.md`. This is the polish-and-PWA phase that brings v1
to a finished feel. It is mostly cleanup, a few decided features, and PWA basics — NOT new core
systems. Show me your plan in plan mode and wait for approval.

Phases 1 to 5 are shipped and live on ridewithrecon.com: the full core brief (course analysis,
pacing, fueling, weather, checklist, PDF), three input paths, auth, profile. Build Phase 6 on
top of all of it.

After this phase, v1 is considered shipped. Several bigger items (marketing/landing page, legal
docs, a security review, analytics + admin) are deliberately deferred to their own focused
prompts after Phase 6 — do NOT build them here.

---

## Scope — Phase 6

1. Fix the imperial/metric leak (priority bug).
2. A first-run onboarding flow that collects rider info.
3. Two new optional profile inputs: gear weight and age.
4. Laps, with a per-lap / total toggle, feeding pacing and fueling.
5. Archive and per-race delete (NOT account deletion — deferred).
6. `.xml` GPX upload support with a validity check.
7. Mobile solidity + loading/error/empty states everywhere.
8. PWA basics: manifest + installable to home screen.
9. The parked cosmetic nits.

Do NOT build: a landing/marketing page, privacy policy / terms, a security audit, analytics, an
admin page, or full account deletion. Those come after, separately.

---

## 1. Imperial/metric leak (priority bug)

Metric values are leaking through to the UI in multiple places even when the user selected
imperial. Do a SYSTEMATIC sweep, not spot fixes:
- Audit every component that displays a physical quantity (distance, elevation, weight, speed,
  temperature, fluid) and confirm it routes through the Phase 1 units layer's display helpers
  rather than printing a raw metric value.
- Check the newer surfaces especially: pacing segment table, fueling totals/timeline, weather
  (temperature, wind), checklist, the PDF, and anything added in Phases 4–5.
- Storage stays metric; only display converts. Where you find a raw value, fix it at the
  display call, and note any component that wasn't using the units layer at all.
- Report back the full list of places you found leaking, so we know the sweep was complete.

## 2. First-run onboarding flow

Right now a new user lands on an empty dashboard, and pacing/fueling silently don't work until
they happen to fill out their profile. Add a guided first-run onboarding after signup that
collects rider info up front so the product works the first time:
- Steps (keep it short, a few screens or one clean form): weight, FTP (optional), experience
  level, unit preference, gear weight (optional), age (optional).
- All fields except unit preference are skippable, with the existing sensible fallbacks — never
  block the user from reaching the app. Show what each input unlocks (e.g. "FTP improves your
  pacing estimate").
- Store to the existing profile. Mark onboarding complete so it doesn't show again; let users
  re-edit everything later in the profile page.
- Match v5; this is a first impression, make it clean.

## 3. Gear weight and age

- Gear weight: promote the bike/gear mass from a hardcoded pacing assumption to an optional
  profile field. When set, the pacing engine uses it instead of the discipline default; when
  unset, keep the current default as fallback. Still surfaced in the assumptions panel.
- Age: an optional profile field, collected in onboarding too. Use it lightly in the
  pacing/fueling physiology defaults (small effect only). Keep it optional and never let it
  drive assumptions about what a user "should" weigh or eat. Store it in a way that's easy to
  act on later for age-related handling. (No legal logic in this phase — just store it.)

## 4. Laps (per-lap / total toggle)

Many races advertise as "X mi lap × N" and others as total. Support both:
- On race entry and import: a toggle between "per-lap values + lap count" and "total." In
  per-lap mode the user enters lap distance/elevation and a lap count; the app computes the
  total. In total mode they enter the total directly and laps are informational.
- Store lap count and the mode. The TOTAL distance/elevation (computed or entered) is what
  feeds the existing pacing and fueling math — a lapped race's true total drives duration,
  which drives fueling, so this must flow through correctly.
- A small `006_*.sql` migration if you need columns for lap_count / lap_mode; walk me through
  running it. Reuse existing distance/elevation columns for the totals.

## 5. Archive and per-race delete

- Archive: hide a race from the active dashboard without destroying it (a status / archived_at
  column + a dashboard filter and an "archived" view). Reversible.
- Per-race delete: remove a race and cascade through its brief, ai_sources, and its stored GPX
  file in Supabase Storage. The DB cascade is already set up via the Phase 1 FKs; make sure the
  STORAGE file is also deleted, not orphaned. Confirm before deleting (it's destructive).
- This is per-race only. Do NOT build account deletion — that's a deferred, separate piece.

## 6. `.xml` GPX upload

The user's phone saves GPX data with a `.xml` extension, and the uploader rejects it. A `.gpx`
file is already XML, so:
- Accept `.xml` in the upload filter alongside `.gpx`.
- After parsing, VALIDATE it actually contains GPX track points (`<trkpt>`/track structure)
  before trusting it, so a non-GPX `.xml` (or a different format like TCX/KML) fails cleanly
  with a clear message instead of silently producing garbage. Don't attempt to parse TCX/KML in
  this phase — just reject them clearly.

## 7. Mobile solidity + states

- Walk the whole app at phone width and fix what breaks: overflow, cramped tables (the pacing
  and fueling tables especially), tap targets, the brief page, forms, onboarding. Race-day users
  are on phones — this matters more than desktop.
- Add proper loading, error, and empty states everywhere they're missing: anything that fetches
  or computes (import, analysis, weather, PDF generation) should show a clear loading state, a
  clear error state, and a designed empty state, consistent with the existing empty-state
  pattern. No raw spinners-into-nothing or unhandled errors.

## 8. PWA basics

- Add a web app manifest (name, icons, theme color `#0a0a0a`, standalone display) so Recon is
  installable to the home screen on mobile.
- App icons in the required sizes, matched to the brand.
- This phase is the manifest + installability only. Do NOT build the service worker / offline
  caching — that's Phase 11. Make sure nothing here pre-empts that.

## 9. Parked cosmetic nits

- The earlier text-contrast item (the tier indicator left dark) — fix in this sweep.
- Any other small visual inconsistencies you notice while doing the mobile pass.

---

## How to work with me

Same as before:
- Start in plan mode; show the plan, including the full list of metric-leak locations you found
  and the onboarding flow structure; wait for approval.
- Explain non-obvious decisions plainly.
- Stop with exact steps for any migration.
- Before calling Phase 6 done: imperial mode shows imperial EVERYWHERE (you've swept and
  listed the fixes); a brand-new signup is walked through onboarding and lands with a working
  brief; gear weight and age save and feed pacing; a lapped race computes the right total and
  the fueling reflects it; archive hides and delete removes-with-storage-cleanup; a `.xml` GPX
  uploads and parses, and a non-GPX file is rejected cleanly; the app holds together at phone
  width with proper loading/error/empty states; and Recon installs to a phone home screen via
  the manifest. Then commit and push (which deploys to the live site).

When you've read everything, outline your Phase 6 plan.
