-- Run ONCE in Supabase SQL Editor (after schema.sql and schema_v2.sql).
alter table public.roadmap_items
  add column if not exists revision_count int not null default 0,
  add column if not exists next_revision date,
  add column if not exists last_revised date;

create table if not exists public.focus_sessions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  label        text not null default '',
  minutes      int  not null check (minutes between 1 and 600),
  completed_at timestamptz not null default now()
);
create index if not exists focus_user_time_idx on public.focus_sessions (user_id, completed_at desc);
alter table public.focus_sessions enable row level security;
create policy "Own focus sessions only" on public.focus_sessions for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
