-- Recon Phase 7 schema
-- Part 1: Gear Garage + Part 3: AI usage tracking
-- Run via: supabase db push  (or paste into Supabase SQL Editor)

-- ─── BIKES ──────────────────────────────────────────────────────────────────
-- Pressures stored in kPa (1 psi = 6.89476 kPa). Display converts to psi.

create table if not exists public.bikes (
  id                       uuid        primary key default gen_random_uuid(),
  user_id                  uuid        not null references auth.users(id) on delete cascade,
  name                     text        not null,
  type                     text        not null check (type in ('mtb', 'gravel')),
  fork_model               text        null,
  shock_model              text        null,   -- null = hardtail
  tire_size_front          text        null,
  tire_size_rear           text        null,
  tire_pressure_front_kpa  numeric     null,
  tire_pressure_rear_kpa   numeric     null,
  created_at               timestamptz not null default now()
);

alter table public.bikes enable row level security;

create policy "Users can view own bikes"
  on public.bikes for select
  using (auth.uid() = user_id);

create policy "Users can insert own bikes"
  on public.bikes for insert
  with check (auth.uid() = user_id);

create policy "Users can update own bikes"
  on public.bikes for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own bikes"
  on public.bikes for delete
  using (auth.uid() = user_id);

-- ─── AI USAGE EVENTS ────────────────────────────────────────────────────────
-- Logs every AI API call with real token counts for cost visibility + rate limiting.
-- Service role (admin path) reads all rows; users read/insert only their own.

create table if not exists public.ai_usage_events (
  id            uuid        primary key default gen_random_uuid(),
  user_id       uuid        not null references auth.users(id) on delete cascade,
  endpoint      text        not null,   -- 'course-analysis' | 'url-extraction' | 'weather-analysis'
  model         text        not null,   -- e.g. 'claude-sonnet-4-6'
  input_tokens  int         not null default 0,
  output_tokens int         not null default 0,
  created_at    timestamptz not null default now()
);

alter table public.ai_usage_events enable row level security;

create policy "Users can view own usage"
  on public.ai_usage_events for select
  using (auth.uid() = user_id);

create policy "Users can insert own usage"
  on public.ai_usage_events for insert
  with check (auth.uid() = user_id);

-- Index for monthly count queries: count rows by user + endpoint in the current month
create index if not exists ai_usage_events_user_endpoint_created
  on public.ai_usage_events (user_id, endpoint, created_at);
