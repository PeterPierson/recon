# Recon — Analytics + admin dashboard (for Claude Code)

Two related pieces: traffic analytics via Vercel, and a private admin dashboard reading your
own data. Re-read `CLAUDE.md` for design context. This is security-sensitive (a new privileged
surface and a use of the service_role key), so show me your plan in plan mode and wait for
approval, and be careful with the access control.

---

## Part 1 — Vercel Analytics (traffic)

- Add Vercel Web Analytics: install `@vercel/analytics` and render `<Analytics />` in the root
  layout. Optionally add `@vercel/speed-insights` with `<SpeedInsights />`.
- It's cookieless and collects no PII, so no cookie banner is needed.
- Note for me: I must also enable Web Analytics in the Vercel project dashboard (a toggle) for
  data to flow — include that in your final instructions.

---

## Part 2 — Admin dashboard (private)

A page at `/admin` showing aggregate product metrics, visible only to me. Counts + a recent
activity feed + simple charts over time.

### Access control — do this exactly
- Admins are defined by an environment variable `ADMIN_USER_IDS` (comma-separated Supabase
  user UUIDs), read server-side only. Do NOT add an `is_admin` column to `profiles` — users can
  update their own profile row, which would make a flag there a privilege-escalation risk.
- A server-side guard checks the authenticated user's id against `ADMIN_USER_IDS`. If the user
  isn't an admin (or isn't logged in), return a 404 — do not reveal the page exists, and do not
  rely on hiding the nav link. Enforce the guard on the page AND on every admin data fetch /
  action, not just the route.
- Prompt me to get my Supabase user UUID (from the Supabase dashboard, Authentication → Users)
  and set `ADMIN_USER_IDS` in `.env.local` and in Vercel's environment variables.

### Reading cross-user data — controlled service_role use
- The dashboard must read across all users, which RLS correctly blocks for a normal session. So
  the admin data queries use the Supabase **service_role** key, which bypasses RLS.
- Lock it down: create the service_role client ONLY inside an admin-only, server-only module
  (`import 'server-only'`), and ONLY after the admin guard has confirmed the requester is an
  admin. The service_role key is a new server env var (`SUPABASE_SERVICE_ROLE_KEY`), never
  `NEXT_PUBLIC_`, never imported anywhere a normal user path can reach. Prompt me to add it
  from the Supabase dashboard (Project Settings → API).
- This is the only place in the app that should ever touch the service_role key.

### What to show
- Counts: total users, total races, total briefs generated, total URL imports, races by
  discipline (MTB vs gravel), active vs archived races.
- Recent activity feed: most recent signups (date, and email is fine since this is admin-only)
  and most recent races created (name, date). Keep it to a reasonable recent window.
- Charts over time: signups per day and races created per day over the last ~30 days. Use
  Recharts (already in the stack), restyled to the v5 dark aesthetic — no default gridlines or
  colors, mono tick labels, accent used sparingly. Reuse the chart styling approach from the
  elevation chart.
- All server-rendered behind the guard. Keep queries simple aggregates; this is fine at current
  scale.

### Design
- Match v5: section numbers, hairline borders, mono labels, tabular figures. It's a tool for
  you, so prioritize density and clarity over decoration. Mobile-friendly is nice but desktop
  is the primary use.

---

## How to work with me
- Plan mode first; show the access-control approach, the service_role isolation, and the metric
  list; wait for approval.
- Stop with exact steps for the things only I can do: enabling Vercel Web Analytics in the
  dashboard, getting my user UUID, and setting `ADMIN_USER_IDS` and `SUPABASE_SERVICE_ROLE_KEY`
  in both `.env.local` and Vercel.
- Before declaring done: `<Analytics />` is live; `/admin` returns 404 for a normal logged-in
  user and for a logged-out visitor, and shows the dashboard only for an admin id; the
  service_role client exists only in the admin server module; and the counts, activity feed,
  and over-time charts render from real data. Then commit and push.
- Important: verify the 404-for-non-admins behavior explicitly — log in as a normal (non-admin)
  account and confirm `/admin` is not reachable. That test is the whole point of the access
  control.

When you've read this, outline your plan, including exactly how the admin guard and the
service_role isolation work.
