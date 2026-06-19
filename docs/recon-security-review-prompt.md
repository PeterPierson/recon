# Recon — Security review (for Claude Code)

This is an audit-and-fix pass, not a feature build. Recon is live on ridewithrecon.com and is
about to add payments and real users, so the goal is to find and fix security issues across
the whole codebase before that happens. Re-read `CLAUDE.md` for context, then work through the
checklist below.

## How to handle fixes

Fix issues as you find them, with ONE exception: pause and confirm with me before changing
anything that touches authentication or the RLS / data-access policies. Those run the live
site, and a wrong change there could lock me or real users out. For those, explain the issue
and the proposed change and wait for my go-ahead. Everything else (ownership checks, fetcher
hardening, rate limiting, key hygiene, input validation, headers) — fix directly.

At the end, give me a single clear report: every issue found, its severity, and what you did
about it (fixed / needs my action / left alone and why).

---

## What to check

### 1. Row Level Security (the data wall) — verify, pause before changing
- Confirm RLS is ENABLED on every table: `profiles`, `races`, `race_briefs`, `ai_sources`, and
  any others. A table without RLS is world-readable through the anon key.
- Confirm policies correctly scope every operation (select/insert/update/delete) to the owner.
  Check that `race_briefs` and `ai_sources` policies correctly join through `races.user_id =
  auth.uid()`, and that UPDATE policies have a `with check`, not just a `using`, so a row can't
  be reassigned to another user.
- Confirm the Supabase Storage bucket (`gpx-files`) is private and its policies scope by the
  user's id path, so no one can read another user's GPX.
- Report any gap before changing a live policy.

### 2. Secret + key hygiene — fix directly, but flag rotations
- Confirm no secret (the Supabase `service_role` key, `ANTHROPIC_API_KEY`) appears in client
  code or in any `NEXT_PUBLIC_` variable. Only the anon key and public URL may be `NEXT_PUBLIC_`.
- Check git history: was `.env.local` or any secret EVER committed, even in an early commit?
  If a secret was ever committed, it is compromised — tell me which key and that I must rotate
  it (in the Supabase or Anthropic dashboard); you can't rotate it for me.
- Confirm `ANTHROPIC_API_KEY` is only used in server-only modules, never shipped to the browser.
- Confirm the `service_role` key isn't used anywhere in the app (it should generally not be
  needed; flag any use).

### 3. Authorization on every server action and route — fix directly
Defense in depth beyond RLS: every server action and route handler that reads or mutates data
must verify there's an authenticated session AND that the user owns the resource before acting.
Audit each one, including: the analyze / weather / extraction actions, `processGpxAction`,
`confirmImportAction`, `createRaceAction`, `deleteRace`, `archiveRace`, the checklist mutations,
the profile/onboarding actions.
- **The PDF route especially** (`/races/[id]/brief.pdf`): confirm it verifies the requesting
  user owns that race. If it just loads by id, anyone could fetch anyone's brief PDF by guessing
  an id (an IDOR). Fix it to scope by the authenticated user.

### 4. The URL fetcher — SSRF hardening — fix directly
The Phase 3 importer fetches an arbitrary user-supplied URL server-side. Without guards, a user
could point it at internal addresses to make your server fetch things it shouldn't (SSRF). Add
validation before fetching:
- Allow only `http`/`https` schemes.
- Resolve and block private/internal ranges: localhost / 127.0.0.0/8, 10.x, 172.16–31.x,
  192.168.x, 169.254.x (link-local), and the cloud metadata endpoint 169.254.169.254.
- Block non-public hostnames. Keep the existing timeout and single-request behavior.
This applies anywhere the server fetches a user-provided URL (the importer, and the GPX
auto-download in `confirmImportAction`).

### 5. Cost-abuse rate limiting — fix directly
The AI actions (analyze, weather interpretation, extraction) cost real money on your Anthropic
key, and the fetcher hits external sites. Add per-user rate limiting on these so one user (or a
malicious one) can't spam them and run up your bill or get you blocked. A simple per-user
time-window limit is fine; explain what you chose.

### 6. Input validation — fix directly
- Confirm server actions validate inputs with zod (or equivalent), not just the client.
- Confirm GPX upload validates file type AND size server-side, and the `.xml` validity check
  from Phase 6 is in place.
- Confirm the `age` field (and other numerics) reject out-of-range / nonsensical values.

### 7. Auth + storage details — verify
- Confirm email confirmation is on for production and the Supabase Site URL / redirect URLs are
  the production domain (from the deploy step).
- Confirm GPX files are served via signed URLs (time-limited), not public URLs.

### 8. Dependencies + error leakage — fix directly
- Run `npm audit` and report/fix what's safely fixable; flag anything that needs a major bump.
- Confirm production error responses don't leak stack traces or internal details to users.
- Consider basic security headers (e.g. a sensible Content-Security-Policy, `X-Content-Type-
  Options`, frame options) via Next config; propose before adding if it risks breaking
  anything.

---

## After the review
- Because this touches the live site, after any auth/RLS/authorization change, confirm the core
  flows still work: signup, login, viewing your own brief, and NOT being able to view someone
  else's. Don't break legitimate access in the name of tightening.
- Commit with clear messages and push.
- Give me the final report described above.

Start by reading the codebase and the Supabase policies, then work the checklist. Pause before
any auth/RLS change.
