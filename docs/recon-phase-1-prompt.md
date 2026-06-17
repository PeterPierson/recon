# Recon — Phase 1 build brief (for Claude Code)

Before writing any code, read `CLAUDE.md` (project root) and the three files in `docs/`:
`recon-spec-v3.md`, `recon-handoff.md`, and `recon-v5.jsx`. `recon-v5.jsx` is the
canonical design and you must match it. When you've read them, confirm back to me the five
non-negotiables from CLAUDE.md so I know you've absorbed them, then show me your plan.

The project is already scaffolded: Next.js 16 (App Router), TypeScript, Tailwind, ESLint,
`src/` directory, pushed to GitHub. A placeholder homepage and a rough `globals.css` exist
from initial setup — you will replace those with the real design system. Assume nothing
else is built.

---

## Scope — Phase 1 only

Build exactly this, and nothing from a later phase:

1. Design system foundation matched to `recon-v5.jsx` (palette, fonts, layout primitives,
   header, footer).
2. Supabase integration for auth and database, using the modern `@supabase/ssr` pattern.
3. Auth: email/password and Google OAuth. Signup, login, logout, protected routes, auth
   callback.
4. Database schema for `profiles` and `races`, with Row Level Security. All physical data
   stored in metric.
5. Profile page: weight, FTP, experience level, and a units toggle (imperial/metric).
6. An imperial/metric conversion layer. Metric storage, display in the user's chosen units.
7. Dashboard shell with designed empty states (the "no races yet" state).
8. Manual race entry form.

Do NOT build, even if it seems quick: GPX parsing, course analysis, any Claude/AI API
calls, the URL fetcher, weather, pacing, fueling, checklist, PDF export, or any premium
feature. Those are Phases 2 through 11. If you feel the pull to add one, stop.

---

## Architecture decisions (use these — don't reinvent)

### Supabase clients
- Use `@supabase/ssr`. Do not use the deprecated `auth-helpers-nextjs`.
- Create a browser client (`src/lib/supabase/client.ts`), a server client
  (`src/lib/supabase/server.ts`, using `cookies()`), and a root `middleware.ts` that
  refreshes the session on every request.
- Env vars live in `.env.local`: `NEXT_PUBLIC_SUPABASE_URL` and
  `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Confirm `.env*.local` is gitignored. Prompt me for these
  two values and tell me exactly where in the Supabase dashboard to find them (Project
  Settings → API). Never ask for or use the service_role key in client code.

### Auth
- Email/password signup, login, and logout, fully working on their own.
- Google OAuth as a second option. Build the code path, then give me click-by-click steps
  for what only I can do: create OAuth credentials in Google Cloud, set the authorized
  redirect URI to the Supabase callback, enable the Google provider in the Supabase
  dashboard, and set my site + redirect URLs. Do not let Google setup block email/password.
- An `/auth/callback` route handler that exchanges the code for a session (covers both
  OAuth and email confirmation).
- Protected routes: dashboard and profile require a session; redirect anonymous users to
  login. Enforce in both middleware and server components.

### Database schema
Provide this as a SQL migration file in `supabase/migrations/` and walk me through running
it in the Supabase SQL editor. Then generate TypeScript types from the schema into
`src/lib/database.types.ts` and use them everywhere.

- `profiles` table (this is the handoff's "users" — named `profiles` to avoid colliding
  with Supabase's built-in `auth.users`):
  `id uuid primary key references auth.users(id) on delete cascade`,
  `weight_kg numeric`, `ftp int`, `experience_level text`,
  `unit_preference text not null default 'imperial'`,
  `tier text not null default 'free'`, `created_at timestamptz not null default now()`.
- `races` table:
  `id uuid primary key default gen_random_uuid()`,
  `user_id uuid not null references auth.users(id) on delete cascade`,
  `name text not null`, `race_date date`, `location text`,
  `distance_km numeric`, `elevation_gain_m numeric`,
  `discipline text check (discipline in ('mtb','gravel'))`,
  `gpx_url text`, `source_url text`, `fetch_status text`,
  `manual_entry boolean not null default true`,
  `cached_for_offline_at timestamptz`,
  `created_at timestamptz not null default now()`.
- A trigger that auto-inserts a `profiles` row when a new `auth.users` row is created
  (`handle_new_user` function on `auth.users` insert).
- Row Level Security ON for both tables, with policies so a user can only read and write
  their own rows (`auth.uid() = id` for profiles, `auth.uid() = user_id` for races). This
  is critical — without RLS the data is publicly readable.
- Everything metric: distance in km, elevation in meters, weight in kg.

### Units (`src/lib/units.ts`)
- Pure conversion functions: kg↔lb, km↔mi, m↔ft, °C↔°F.
- Display helpers that take a metric value plus the user's `unit_preference` and return a
  formatted string in the right unit (e.g. 13.0 km → "8.1 mi" when imperial).
- Form inputs: let me enter values in my preferred unit, convert to metric before saving.
  Never store imperial.

### Data and mutations
- Server Components read via the Supabase server client. Use Server Actions for mutations
  (profile update, race create), and revalidate the affected paths after.
- Avoid client-side data fetching unless a piece of UI genuinely needs interactivity.

### Design system (match `recon-v5.jsx`)
- Inter Tight (display + body) and JetBrains Mono (numbers + labels, tabular figures) via
  `next/font`.
- Tailwind theme tokens for the full palette: background `#0a0a0a`, surfaces `#121212` /
  `#181818`, text `#f5f5f5` / `#b8b8b8` / `#707070` / `#4a4a4a`, accent `#ff7a45`, borders
  `#222222` / `#2e2e2e`, semantic `#7dd87d` / `#ffb84d` / `#ff6b6b`.
- Header and footer matching v5: brand mark, nav, the pulse-dot session indicator, and the
  bottom status bar (indexed count, version). Hairline 1px borders, generous spacing, mono
  uppercase labels.
- Install shadcn/ui but restyle every component to the Recon palette and type. Do not ship
  the default shadcn look.

### Folder structure
Organized under `src/`: `app/` for routes, `components/` for shared UI, `lib/` for
supabase clients, units, and types.

---

## How to work with me

I'm a beginner relying on you for architecture — I can't reliably catch subtle code
mistakes in review. So:

- Start in plan mode. Show me the plan and the full file structure before writing code, and
  wait for my approval.
- Explain non-obvious decisions in plain language as you go.
- When you need something only I can do (Supabase keys, running SQL, Google Cloud setup),
  stop and give me exact step-by-step instructions.
- Don't invent product behavior. If the spec is silent on something, ask me.
- Before calling Phase 1 done: `npm run dev` builds with no errors; email/password
  signup → login → dashboard works end to end; the schema and RLS are applied in Supabase;
  and the UI matches the v5 design language. Then commit with clear messages and push.

When you've read CLAUDE.md and the docs, confirm the five non-negotiables and outline your
Phase 1 plan.
