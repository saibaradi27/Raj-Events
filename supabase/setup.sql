-- ============================================================
-- Raj Events & Decorations — Supabase One-Time Setup SQL
-- Run this once in: Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================

-- 1. Create the live website content table (single row id = 1)
create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security (RLS)
alter table public.site_settings enable row level security;

-- Anyone visiting the website can READ live content
drop policy if exists "Public can read site settings" on public.site_settings;
create policy "Public can read site settings"
  on public.site_settings
  for select
  using (true);

-- Only the logged-in Owner (authenticated user) can INSERT or UPDATE
drop policy if exists "Owner can insert site settings" on public.site_settings;
create policy "Owner can insert site settings"
  on public.site_settings
  for insert
  to authenticated
  with check (true);

drop policy if exists "Owner can update site settings" on public.site_settings;
create policy "Owner can update site settings"
  on public.site_settings
  for update
  to authenticated
  using (true)
  with check (true);

-- 2. Create public storage bucket for uploaded event photos
insert into storage.buckets (id, name, public)
values ('event-photos', 'event-photos', true)
on conflict (id) do update set public = true;

-- Anyone can VIEW photos from the event-photos bucket
drop policy if exists "Public can view event photos" on storage.objects;
create policy "Public can view event photos"
  on storage.objects
  for select
  using (bucket_id = 'event-photos');

-- Only the logged-in Owner can UPLOAD, UPDATE, or DELETE photos
drop policy if exists "Owner can upload event photos" on storage.objects;
create policy "Owner can upload event photos"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'event-photos');

drop policy if exists "Owner can update event photos" on storage.objects;
create policy "Owner can update event photos"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'event-photos')
  with check (bucket_id = 'event-photos');

drop policy if exists "Owner can delete event photos" on storage.objects;
create policy "Owner can delete event photos"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'event-photos');
