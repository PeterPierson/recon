-- Recon Phase 3 schema
-- Run this in the Supabase SQL Editor.
--
-- Adds import_json to races for storing raw extraction results (fields + evidence + confidence).
-- All other columns used by Phase 3 (source_url, fetch_status, gpx_url, race_description)
-- already exist from Phase 1. No new RLS needed — existing races policies cover the new column.

alter table public.races add column if not exists import_json jsonb;
