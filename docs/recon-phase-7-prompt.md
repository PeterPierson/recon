# Recon — Phase 7: Premium & cost foundations + gear garage (for Claude Code)

Re-read `CLAUDE.md` and `docs/recon-roadmap-revised.md` (Phase 7). This phase builds the
foundations the premium arc sits on, plus the first piece of real gear data. There is NO Stripe
and NO paywall in this phase. Show me your plan in plan mode and wait for approval — this touches
the DB, security, and the AI endpoints, so I want to review the architecture first.

Four parts. Build them so they share cleanly.

---

## Part 1 — Gear garage

A place for a user to store their bikes and baseline setup. This is data Phase 8 (Race-Day Mode)
will use to calculate tire pressure and suspension.

- New table (migration 005), e.g. `bikes`: `user_id` (FK, RLS so users only see their own),
  `name`, `type` (mtb / gravel), `fork_model` (text, nullable), `shock_model` (text, nullable —
  hardtails have none), `tire_size` (front + rear), `tire_pressure_front`, `tire_pressure_rear`
  (baseline). RLS policies mirror the existing per-user tables.
- **Units:** follow the existing units layer — store pressures in one canonical metric unit
  (kPa or bar) and convert to psi at display time, exactly like every other physical quantity.
  Do not store psi directly.
- CRUD UI: a "Garage" area (near profile/settings) to add, edit, and delete bikes. Match the v5
  design. Reuse the existing server-action + zod patterns.
- **Decision (flag if you disagree):** the garage itself is FREE / available to all — it's just
  data storage with no AI cost, and a populated garage makes the premium Phase 8 features more
  compelling. The premium gating built in Part 2 is machinery for Phase 8+ features to use, not a
  wall around the garage.
- Do NOT build race↔bike association or any pressure/suspension calculation here — that's Phase 8.
  This part is just the garage.

## Part 2 — Tier-gating machinery (built open)

A single, clean way to gate premium features by tier, currently letting everyone through.
- Confirm the `tier` column exists on profiles (from Phase 1). If not, add it (migration), default
  `'free'`.
- One source of truth: a small module mapping features → required tier, plus a helper like
  `canUseFeature(user, feature)` / `requireTier(...)` used server-side.
- **Built open:** a single global flag (e.g. `PREMIUM_GATES_OPEN = true`) currently makes the
  premium-feature checks pass for everyone. Flipping that one flag later (when payments exist) is
  what turns gating on. Document this clearly so future-me knows the single switch.
- This is distinct from Part 3 — feature gates are open now; usage limits are active now.

## Part 3 — Usage limits on the AI endpoints

Protect against runaway Anthropic cost. **Unlike the feature gates, these are ACTIVE now** — just
generous. Tier-aware so the future paid tier raises the ceiling.
- New table (migration 005), e.g. `ai_usage_events`: `user_id`, `endpoint`/`kind` (course
  analysis / url extraction / etc.), `created_at`, and the token counts from the API response
  (`input_tokens`, `output_tokens`) so this same table also powers Part 4's cost view. RLS:
  users can't read others'; server/admin reads via the existing admin path.
- Pattern per AI endpoint: **check the limit BEFORE the call** (a reliable count of the user's
  events in the current period vs their tier's limit), and **log the event AFTER** the call
  (best-effort — a logging failure must not fail the user's request, but the pre-call check must
  be reliable).
- Per-tier limits live in a config constant, set GENEROUSLY for now (only a heavy user should
  ever feel them). Only the expensive AI endpoints are limited (course analysis, URL extraction,
  any AI synthesis). Free actions — viewing briefs, editing, PDF download, deterministic
  pacing/fueling/weather — are NEVER limited.
- **Graceful limit-reached UX:** a clear message ("You've used your N course analyses this
  month — resets on <date>"), never a raw error. Degrade cleanly; let them still use everything
  that doesn't cost money.

## Part 4 — Anthropic cost visibility in admin

So you can watch what users actually cost as they grow.
- Extend the existing admin dashboard (reuse the admin guard + service-role path — do NOT widen
  access) with a cost section reading `ai_usage_events`: total AI calls, breakdown by endpoint
  and by model, estimated cost (token counts × a per-model rate constant), over a period, and the
  top-consuming users.
- Capture the token usage from the Anthropic API responses (the `usage` field) at call time so
  the numbers are real, not guessed. Put the per-model $/token rates in a clearly-labeled
  constant that's easy to update.

---

## How to work with me
- Plan mode first. Show: the migration(s) and RLS for the new tables; the tier-gating module and
  exactly where the "gates open" switch lives; the per-endpoint limit-check/log flow; and the
  admin cost section. Wait for approval.
- Reuse existing patterns: server actions, zod, the units layer, the admin-only module + guard,
  RLS conventions. Keep service-role usage confined to the existing admin path.
- No Stripe, no paywall, no checkout — none of that this phase.
- Before declaring done: a user can add/edit/delete bikes (own data only, pressures stored metric
  / shown imperial); premium feature gates exist but pass for everyone via the single flag; AI
  endpoints enforce generous tier-aware limits with a graceful limit-reached message and never
  limit free actions; AI calls are logged with real token counts; and the admin dashboard shows
  real usage + estimated cost behind the existing guard. Then commit and push.

When you've read this and the roadmap, outline your plan — especially the DB schema/RLS, the
single tier-gate switch, and the limit-check flow.
