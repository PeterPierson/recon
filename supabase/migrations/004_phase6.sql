-- Recon Phase 6 schema
-- Run this in the Supabase SQL Editor (or via `supabase db push`).
--
-- Adds: onboarding_complete, gear_weight_kg, age to profiles
--       lap_count, lap_mode, status, archived_at to races

-- profiles: onboarding + new rider fields
alter table public.profiles
  add column if not exists onboarding_complete boolean not null default false,
  add column if not exists gear_weight_kg      numeric null,
  add column if not exists age                 int null;

-- races: laps support
alter table public.races
  add column if not exists lap_count int  null,
  add column if not exists lap_mode  text null
    check (lap_mode in ('per_lap', 'total'));

-- races: archive support
alter table public.races
  add column if not exists status      text not null default 'active'
    check (status in ('active', 'archived')),
  add column if not exists archived_at timestamptz null;
