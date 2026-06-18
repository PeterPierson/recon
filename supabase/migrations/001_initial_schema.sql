-- Recon Phase 1 schema
-- Run this in the Supabase SQL Editor (not the CLI).

-- profiles table
-- Named 'profiles' to avoid collision with Supabase's internal auth.users table.
-- id references auth.users so rows are cleaned up when accounts are deleted.
--
-- TODO (Phase 7): account deletion + per-race delete
-- Full account deletion must be a user-accessible action (privacy expectation; likely legally
-- required once there are real users). Steps:
--   1. Delete storage objects under gpx-files/{user_id}/ — NOT covered by cascade; must be
--      called explicitly via Supabase Storage API or a Postgres function + pg_net.
--   2. Delete the auth.users row — cascades automatically through:
--        auth.users → profiles (on delete cascade)
--        auth.users → races (on delete cascade)
--        races → race_briefs (on delete cascade, see 002 migration)
--        race_briefs → ai_sources (on delete cascade, see 002 migration)
--   3. Per-race delete follows the same cascade (races → race_briefs → ai_sources) plus
--      deleting the individual storage file at gpx-files/{user_id}/{race_id}.gpx.
-- The cascade FKs are already in place. The only gap is storage file cleanup.
create table if not exists public.profiles (
  id              uuid        primary key references auth.users(id) on delete cascade,
  weight_kg       numeric,
  ftp             int,
  experience_level text,
  unit_preference text        not null default 'imperial',
  tier            text        not null default 'free',
  created_at      timestamptz not null default now()
);

-- races table
-- All physical measurements stored in metric (km, meters).
-- Imperial is a display-time conversion only.
create table if not exists public.races (
  id                    uuid        primary key default gen_random_uuid(),
  user_id               uuid        not null references auth.users(id) on delete cascade,
  name                  text        not null,
  race_date             date,
  location              text,
  distance_km           numeric,
  elevation_gain_m      numeric,
  discipline            text        check (discipline in ('mtb', 'gravel')),
  gpx_url               text,
  source_url            text,
  fetch_status          text,
  manual_entry          boolean     not null default true,
  cached_for_offline_at timestamptz,
  created_at            timestamptz not null default now()
  -- TODO (Phase 5/8): add laps integer null
  -- Used for per-lap fueling calc (Phase 5) and drop bag manifest + mid-race adjuster (Phase 8).
  -- Nullable — single-loop races leave it null (treated as 1 lap).
  --
  -- TODO (Phase 9): add race archiving
  -- Suggested columns: status text default 'active' check (status in ('active', 'archived'))
  --                    archived_at timestamptz null
  -- Dashboard query adds .eq('status', 'active') by default; archived view is a toggle.
  -- Natural fit alongside Phase 9 race reports — a race gets archived after the report is filed.
  -- Per-race delete (see profiles TODO below) is the nuclear option; archiving is the soft one.
);

-- Auto-create a profile row whenever a new auth user is created.
-- set search_path = '' prevents search_path injection on a security definer function.
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id)
  values (new.id);
  return new;
end;
$$ language plpgsql security definer set search_path = '';

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Row Level Security
-- Without RLS, all data is publicly readable via the anon key. RLS is non-negotiable.
alter table public.profiles enable row level security;
alter table public.races    enable row level security;

-- profiles: a user can only read and write their own row
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- races: a user can only read and write their own races
create policy "Users can view own races"
  on public.races for select
  using (auth.uid() = user_id);

create policy "Users can insert own races"
  on public.races for insert
  with check (auth.uid() = user_id);

create policy "Users can update own races"
  on public.races for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own races"
  on public.races for delete
  using (auth.uid() = user_id);
