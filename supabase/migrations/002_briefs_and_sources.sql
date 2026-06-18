-- Recon Phase 2 schema
-- Run this in the Supabase SQL Editor.

-- Add race description column to races table
-- This is the user-pasted race description that grounds AI analysis.
alter table public.races add column if not exists race_description text;

-- race_briefs table
-- One row per race. Only course_analysis_json is populated in Phase 2;
-- the other JSON columns are nullable placeholders for later phases.
create table if not exists public.race_briefs (
  id                    uuid        primary key default gen_random_uuid(),
  race_id               uuid        not null references public.races(id) on delete cascade,
  course_analysis_json  jsonb,
  pacing_strategy_json  jsonb,
  fueling_plan_json     jsonb,
  weather_json          jsonb,
  checklist_json        jsonb,
  generated_at          timestamptz,
  last_refreshed_at     timestamptz,
  created_at            timestamptz not null default now(),
  constraint race_briefs_race_id_unique unique (race_id)
);

-- ai_sources table
-- Mirrors claim sources from course_analysis_json into a queryable table,
-- keyed by claim_id which appears in both this table and the JSON.
create table if not exists public.ai_sources (
  id              uuid        primary key default gen_random_uuid(),
  race_brief_id   uuid        not null references public.race_briefs(id) on delete cascade,
  claim_id        text,
  source_type     text,
  source_url      text,
  excerpt         text,
  confidence      text,
  created_at      timestamptz not null default now()
);

-- Row Level Security
alter table public.race_briefs  enable row level security;
alter table public.ai_sources   enable row level security;

-- race_briefs: access allowed only when the user owns the parent race
create policy "Users can view own race briefs"
  on public.race_briefs for select
  using (
    exists (
      select 1 from public.races
      where races.id = race_briefs.race_id
        and races.user_id = auth.uid()
    )
  );

create policy "Users can insert own race briefs"
  on public.race_briefs for insert
  with check (
    exists (
      select 1 from public.races
      where races.id = race_briefs.race_id
        and races.user_id = auth.uid()
    )
  );

create policy "Users can update own race briefs"
  on public.race_briefs for update
  using (
    exists (
      select 1 from public.races
      where races.id = race_briefs.race_id
        and races.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.races
      where races.id = race_briefs.race_id
        and races.user_id = auth.uid()
    )
  );

-- ai_sources: access allowed only when the user owns the parent race
create policy "Users can view own ai sources"
  on public.ai_sources for select
  using (
    exists (
      select 1 from public.race_briefs rb
        join public.races r on r.id = rb.race_id
      where rb.id = ai_sources.race_brief_id
        and r.user_id = auth.uid()
    )
  );

create policy "Users can insert own ai sources"
  on public.ai_sources for insert
  with check (
    exists (
      select 1 from public.race_briefs rb
        join public.races r on r.id = rb.race_id
      where rb.id = ai_sources.race_brief_id
        and r.user_id = auth.uid()
    )
  );

create policy "Users can delete own ai sources"
  on public.ai_sources for delete
  using (
    exists (
      select 1 from public.race_briefs rb
        join public.races r on r.id = rb.race_id
      where rb.id = ai_sources.race_brief_id
        and r.user_id = auth.uid()
    )
  );

-- =============================================================================
-- STORAGE: gpx-files bucket
-- =============================================================================
-- 1. Create the bucket manually in Supabase Dashboard:
--    Storage → New bucket → name "gpx-files" → toggle Private → Create bucket
--
-- 2. Then run the following storage policies:

insert into storage.buckets (id, name, public)
values ('gpx-files', 'gpx-files', false)
on conflict (id) do nothing;

create policy "Users can upload own GPX files"
  on storage.objects for insert
  with check (
    bucket_id = 'gpx-files'
    and auth.uid()::text = (string_to_array(name, '/'))[1]
  );

create policy "Users can read own GPX files"
  on storage.objects for select
  using (
    bucket_id = 'gpx-files'
    and auth.uid()::text = (string_to_array(name, '/'))[1]
  );

create policy "Users can update own GPX files"
  on storage.objects for update
  using (
    bucket_id = 'gpx-files'
    and auth.uid()::text = (string_to_array(name, '/'))[1]
  );

create policy "Users can delete own GPX files"
  on storage.objects for delete
  using (
    bucket_id = 'gpx-files'
    and auth.uid()::text = (string_to_array(name, '/'))[1]
  );
