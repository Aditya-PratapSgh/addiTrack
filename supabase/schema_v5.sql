-- Run ONCE in Supabase SQL Editor (after schema.sql, v2, v3, v4).
-- Adds: roadmap ordering, resource library, postponed counter, planner goals, mock interview log.

alter table public.roadmap_items add column if not exists position int not null default 0;
alter table public.tasks add column if not exists postponed_count int not null default 0;
alter table public.profiles add column if not exists weekly_goal int not null default 15 check (weekly_goal between 1 and 300);
alter table public.profiles add column if not exists daily_minutes int not null default 120 check (daily_minutes between 15 and 960);

create table if not exists public.resources (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  item_id    uuid not null references public.roadmap_items(id) on delete cascade,
  kind       text not null check (kind in ('link','video','practice')),
  title      text not null check (char_length(trim(title)) > 0),
  url        text not null check (url ~* '^https?://'),
  created_at timestamptz not null default now()
);
create index if not exists resources_item_idx on public.resources (item_id);

create table if not exists public.mock_rounds (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  total      int not null check (total >= 1),
  solved     int not null check (solved >= 0),
  minutes    int not null check (minutes >= 0),
  details    jsonb not null default '[]',
  created_at timestamptz not null default now()
);

alter table public.resources enable row level security;
alter table public.mock_rounds enable row level security;
create policy "Own resources only" on public.resources for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Own mock rounds only" on public.mock_rounds for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
