-- Run this ONCE in Supabase SQL Editor (after schema.sql). Adds profiles + roadmap tables.

create table if not exists public.profiles (
  user_id    uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  username   text not null default '',
  theme      text not null default 'dark' check (theme in ('dark','light')),
  daily_goal int  not null default 3 check (daily_goal between 1 and 50)
);

create table if not exists public.roadmap_items (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users(id) on delete cascade,
  track            text not null check (track in ('DSA','Full Stack')),
  day_no           int  not null check (day_no >= 1),
  title            text not null check (char_length(trim(title)) > 0),
  description      text not null default '',
  difficulty       text not null default 'Easy' check (difficulty in ('Easy','Medium','Hard')),
  resource_url     text not null default '',
  completed        boolean not null default false,
  needs_revision   boolean not null default false,
  notes            text not null default '',
  important_points text not null default '',
  created_at       timestamptz not null default now()
);
create index if not exists roadmap_user_track_idx on public.roadmap_items (user_id, track, day_no);

alter table public.profiles enable row level security;
alter table public.roadmap_items enable row level security;

create policy "Own profile only" on public.profiles for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Own roadmap only" on public.roadmap_items for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
