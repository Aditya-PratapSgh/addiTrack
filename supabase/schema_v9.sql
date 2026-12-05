-- addiTrack v9 (Dashboard upgrade): task priority + due time, timetable/habits, per-day completion.
-- Safe to run again. Also included at the end of ALL_IN_ONE.sql.

-- 1) Tasks get a priority and an optional due time
alter table public.tasks add column if not exists priority text not null default 'medium'
  check (priority in ('low', 'medium', 'high'));
alter table public.tasks add column if not exists due_time time;

-- 2) Timetable activities AND habits (one table, "kind" tells them apart).
--    days = weekdays it repeats on: 0 = Sunday ... 6 = Saturday.
create table if not exists public.schedule_items (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind       text not null default 'activity' check (kind in ('activity', 'habit')),
  title      text not null check (char_length(trim(title)) between 1 and 120),
  start_time time,
  end_time   time,
  days       smallint[] not null default '{0,1,2,3,4,5,6}'
             check (cardinality(days) between 1 and 7 and days <@ array[0,1,2,3,4,5,6]::smallint[]),
  created_at timestamptz not null default now(),
  check (kind <> 'activity' or (start_time is not null and end_time is not null)),
  check (end_time is null or start_time is not null),
  check (start_time is null or end_time is null or end_time > start_time)
);

-- 3) Which activity or habit you completed on which day
create table if not exists public.schedule_log (
  item_id    uuid not null references public.schedule_items(id) on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  done_on    date not null,
  created_at timestamptz not null default now(),
  primary key (item_id, done_on)
);
create index if not exists schedule_log_user_day_idx on public.schedule_log (user_id, done_on);

-- 4) Row Level Security: every row belongs to exactly one user
alter table public.schedule_items enable row level security;
alter table public.schedule_log enable row level security;

drop policy if exists "Own schedule only" on public.schedule_items;
create policy "Own schedule only" on public.schedule_items for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Own schedule log only" on public.schedule_log;
create policy "Own schedule log only" on public.schedule_log for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id
              and exists (select 1 from public.schedule_items i where i.id = item_id and i.user_id = auth.uid()));
