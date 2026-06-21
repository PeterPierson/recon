-- Recon Phase 8 schema
-- Race-Day Mode: race_day table + bike weight column
-- Run via: supabase db push  (or paste into Supabase SQL Editor)

-- ─── BIKES: add weight field ─────────────────────────────────────────────────
-- Weight stored in kg. Used in gear call for system weight calculation.
alter table public.bikes add column if not exists weight_kg numeric null;

-- ─── RACE_DAY ─────────────────────────────────────────────────────────────────
-- One row per race. Stores race-day inputs; everything else is computed on the fly.

create table if not exists public.race_day (
  id               uuid        primary key default gen_random_uuid(),
  race_id          uuid        not null unique references public.races(id) on delete cascade,
  user_id          uuid        not null references auth.users(id) on delete cascade,
  bike_id          uuid        null references public.bikes(id) on delete set null,
  -- Pre-race timeline anchor
  start_time       time        null,    -- local race start time
  -- Wake check inputs (morning-of)
  sleep_hours      numeric     null,
  sleep_quality    int         null check (sleep_quality between 1 and 5),
  hrv              numeric     null,
  race_weight_kg   numeric     null,    -- race-day body weight; feeds system weight in gear call
  checked_at       timestamptz null,    -- when wake check was last filled in
  created_at       timestamptz not null default now()
);

alter table public.race_day enable row level security;

-- user_id is denormalized from the race FK so RLS can avoid a join on the hot read path.
-- INSERT/UPDATE WITH CHECK verifies race ownership to prevent spoofing another user's race_id.

create policy "Users can view own race_day"
  on public.race_day for select
  using (auth.uid() = user_id);

create policy "Users can insert own race_day"
  on public.race_day for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.races where races.id = race_id and races.user_id = auth.uid()
    )
  );

create policy "Users can update own race_day"
  on public.race_day for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.races where races.id = race_id and races.user_id = auth.uid()
    )
  );

create policy "Users can delete own race_day"
  on public.race_day for delete
  using (auth.uid() = user_id);

-- Index for the common query pattern: fetch race_day by race_id
create index if not exists race_day_race_id_idx on public.race_day (race_id);
