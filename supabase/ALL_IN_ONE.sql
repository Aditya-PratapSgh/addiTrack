-- ADITRACK ALL-IN-ONE SETUP. Supabase -> SQL Editor -> New query -> paste ALL -> Run.
-- Safe to run again and again (it will not break existing data).


-- ===== schema.sql =====
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run

create table if not exists public.tasks (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title       text not null check (char_length(trim(title)) > 0),
  task_date   date not null,
  completed   boolean not null default false,
  created_at  timestamptz not null default now()
);

create index if not exists tasks_user_date_idx on public.tasks (user_id, task_date);

alter table public.tasks enable row level security;

drop policy if exists "Users can view their own tasks" on public.tasks;
create policy "Users can view their own tasks" on public.tasks for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can add their own tasks" on public.tasks;
create policy "Users can add their own tasks" on public.tasks for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can edit their own tasks" on public.tasks;
create policy "Users can edit their own tasks" on public.tasks for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own tasks" on public.tasks;
create policy "Users can delete their own tasks" on public.tasks for delete to authenticated
  using (auth.uid() = user_id);

-- No scheduled jobs or triggers delete anything: tasks stay until you delete them.


-- ===== schema_v2.sql =====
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

drop policy if exists "Own profile only" on public.profiles;
create policy "Own profile only" on public.profiles for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Own roadmap only" on public.roadmap_items;
create policy "Own roadmap only" on public.roadmap_items for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);


-- ===== schema_v3.sql =====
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
drop policy if exists "Own focus sessions only" on public.focus_sessions;
create policy "Own focus sessions only" on public.focus_sessions for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);


-- ===== schema_v4.sql =====
-- Run ONCE in Supabase SQL Editor (after schema.sql, schema_v2.sql, schema_v3.sql).

-- 1) Themes + accent colour
alter table public.profiles drop constraint if exists profiles_theme_check;
update public.profiles set theme = 'dark-ocean'    where theme = 'dark';
update public.profiles set theme = 'light-minimal' where theme = 'light';
alter table public.profiles alter column theme set default 'dark-ocean';
alter table public.profiles add constraint profiles_theme_check
  check (theme in ('dark-ocean','light-minimal','midnight-amoled','forest','lavender','sunset','system'));
alter table public.profiles add column if not exists accent text not null default ''
  check (accent in ('','teal','blue','violet','pink','orange','green'));

-- 2) Mistake journal
create table if not exists public.mistakes (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title            text not null check (char_length(trim(title)) > 0),
  topic            text not null default '',
  reason           text not null default '',
  correct_approach text not null default '',
  needs_revision   boolean not null default true,
  last_revised     date,
  created_at       timestamptz not null default now()
);

-- 3) Skill readiness
create table if not exists public.skills (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  track      text not null check (track in ('DSA','Full Stack')),
  name       text not null check (char_length(trim(name)) > 0),
  level      text not null check (level in ('Beginner','Intermediate','Advanced')),
  created_at timestamptz not null default now(),
  unique (user_id, track, name)
);

-- 4) Project milestones
create table if not exists public.projects (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name        text not null check (char_length(trim(name)) > 0),
  description text not null default '',
  created_at  timestamptz not null default now()
);
create table if not exists public.project_steps (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  stage      text not null check (stage in ('Planning','UI','API','Database','Testing','Deployment')),
  title      text not null check (char_length(trim(title)) > 0),
  completed  boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists project_steps_project_idx on public.project_steps (project_id);

alter table public.mistakes enable row level security;
alter table public.skills enable row level security;
alter table public.projects enable row level security;
alter table public.project_steps enable row level security;

drop policy if exists "Own mistakes only" on public.mistakes;
create policy "Own mistakes only" on public.mistakes for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Own skills only" on public.skills;
create policy "Own skills only" on public.skills for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Own projects only" on public.projects;
create policy "Own projects only" on public.projects for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Own project steps only" on public.project_steps;
create policy "Own project steps only" on public.project_steps for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);


-- ===== schema_v5.sql =====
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
drop policy if exists "Own resources only" on public.resources;
create policy "Own resources only" on public.resources for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Own mock rounds only" on public.mock_rounds;
create policy "Own mock rounds only" on public.mock_rounds for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);


-- ===== schema_v6_groups.sql =====
-- Run ONCE in Supabase SQL Editor (after the other schema files). Study Groups.
-- PRIVACY MODEL: your tasks/notes/roadmap stay private (their RLS is unchanged).
-- Group members only see what you post, or what you explicitly share with "Share my week".

create table if not exists public.study_groups (
  id               uuid primary key default gen_random_uuid(),
  owner_id         uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name             text not null check (char_length(trim(name)) between 1 and 60),
  goal             text not null default '' check (char_length(goal) <= 300),
  challenge        text not null default '' check (char_length(challenge) <= 300),
  challenge_target int  not null default 0 check (challenge_target between 0 and 500),
  invite_code      text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 8)),
  created_at       timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id     uuid not null references public.study_groups(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  display_name text not null default 'Member' check (char_length(display_name) <= 40),
  joined_at    timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table if not exists public.group_posts (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid not null references public.study_groups(id) on delete cascade,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  author_name text not null default 'Member',
  kind        text not null default 'update' check (kind in ('update','progress')),
  body        text not null default '' check (char_length(body) <= 500),
  tasks_done  int check (tasks_done is null or tasks_done between 0 and 1000),
  week_start  date,
  created_at  timestamptz not null default now()
);
create index if not exists group_posts_group_idx on public.group_posts (group_id, created_at desc);

-- Helper: is the current user a member? (security definer avoids recursive RLS)
create or replace function public.is_group_member(gid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.group_members where group_id = gid and user_id = auth.uid())
$$;
revoke all on function public.is_group_member(uuid) from public, anon;
grant execute on function public.is_group_member(uuid) to authenticated;

alter table public.study_groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_posts enable row level security;

-- Groups: members can read; only the owner can edit/delete; creation only via create_group()
drop policy if exists "Members read groups" on public.study_groups;
create policy "Members read groups" on public.study_groups for select to authenticated
  using (public.is_group_member(id));
drop policy if exists "Owner updates group" on public.study_groups;
create policy "Owner updates group" on public.study_groups for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "Owner deletes group" on public.study_groups;
create policy "Owner deletes group" on public.study_groups for delete to authenticated
  using (owner_id = auth.uid());

-- Members: members can see each other; you can leave (the owner cannot); joining only via join_group()
drop policy if exists "Members read members" on public.group_members;
create policy "Members read members" on public.group_members for select to authenticated
  using (public.is_group_member(group_id));
drop policy if exists "Leave group" on public.group_members;
create policy "Leave group" on public.group_members for delete to authenticated
  using (user_id = auth.uid()
         and not exists (select 1 from public.study_groups g where g.id = group_id and g.owner_id = auth.uid()));

-- Posts: members read; members write as themselves; authors delete their own
drop policy if exists "Members read posts" on public.group_posts;
create policy "Members read posts" on public.group_posts for select to authenticated
  using (public.is_group_member(group_id));
drop policy if exists "Members write posts" on public.group_posts;
create policy "Members write posts" on public.group_posts for insert to authenticated
  with check (user_id = auth.uid() and public.is_group_member(group_id));
drop policy if exists "Authors delete posts" on public.group_posts;
create policy "Authors delete posts" on public.group_posts for delete to authenticated
  using (user_id = auth.uid());

-- The server (not the browser) sets who wrote a post, so nobody can post under another name.
create or replace function public.group_posts_fill() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.user_id := auth.uid();
  select display_name into new.author_name from public.group_members
    where group_id = new.group_id and user_id = auth.uid();
  return new;
end $$;
drop trigger if exists group_posts_fill_trg on public.group_posts;
create trigger group_posts_fill_trg before insert on public.group_posts
  for each row execute function public.group_posts_fill();

-- Create a group + add yourself as the first member, atomically
create or replace function public.create_group(p_name text, p_display text) returns public.study_groups
language plpgsql security definer set search_path = public as $$
declare g public.study_groups;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  insert into public.study_groups (owner_id, name) values (auth.uid(), trim(p_name)) returning * into g;
  insert into public.group_members (group_id, user_id, display_name)
    values (g.id, auth.uid(), left(coalesce(nullif(trim(p_display), ''), 'Member'), 40));
  return g;
end $$;

-- Join with an invite code (max 20 members per group)
create or replace function public.join_group(p_code text, p_display text) returns uuid
language plpgsql security definer set search_path = public as $$
declare gid uuid; n int;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select id into gid from public.study_groups where invite_code = upper(trim(p_code));
  if gid is null then raise exception 'Invalid invite code'; end if;
  select count(*) into n from public.group_members where group_id = gid;
  if n >= 20 and not exists (select 1 from public.group_members where group_id = gid and user_id = auth.uid()) then
    raise exception 'This group is full';
  end if;
  insert into public.group_members (group_id, user_id, display_name)
    values (gid, auth.uid(), left(coalesce(nullif(trim(p_display), ''), 'Member'), 40))
    on conflict (group_id, user_id) do nothing;
  return gid;
end $$;

revoke all on function public.create_group(text, text) from public, anon;
revoke all on function public.join_group(text, text) from public, anon;
grant execute on function public.create_group(text, text) to authenticated;
grant execute on function public.join_group(text, text) to authenticated;


-- ===== schema_v7.sql =====
-- addiTrack v7: archive, setup wizard, task templates, practice-sheet progress.
-- Safe to run again. (Also included at the end of ALL_IN_ONE.sql.)

-- Archive for tasks (hidden from lists, still counted in streaks and charts)
alter table public.tasks add column if not exists archived boolean not null default false;
create index if not exists tasks_user_archived_idx on public.tasks (user_id, archived, task_date);

-- Setup wizard flag. Existing profiles are marked as done so they don't see the wizard.
do $$
begin
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'profiles' and column_name = 'onboarded') then
    alter table public.profiles add column onboarded boolean not null default false;
    update public.profiles set onboarded = true;
  end if;
end $$;
alter table public.profiles add column if not exists focus_track text not null default 'both'
  check (focus_track in ('DSA', 'Full Stack', 'both'));

-- Your own task templates for Quick Add
create table if not exists public.task_templates (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title      text not null check (char_length(trim(title)) between 1 and 200),
  created_at timestamptz not null default now()
);

-- Progress on the DSA and Full Stack practice sheets
create table if not exists public.sheet_progress (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  sheet      text not null check (sheet in ('dsa', 'fullstack')),
  problem_id text not null check (char_length(problem_id) between 1 and 200),
  solved     boolean not null default false,
  solved_on  date,
  revise     boolean not null default false,
  note       text not null default '' check (char_length(note) <= 2000),
  updated_at timestamptz not null default now(),
  primary key (user_id, sheet, problem_id)
);

alter table public.task_templates enable row level security;
alter table public.sheet_progress enable row level security;

drop policy if exists "Own templates only" on public.task_templates;
create policy "Own templates only" on public.task_templates for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Own sheet progress only" on public.sheet_progress;
create policy "Own sheet progress only" on public.sheet_progress for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);


-- ===== schema_v8.sql (DSA Pattern Mastery) =====
-- addiTrack v8 (Phase 1): DSA Pattern Mastery. Safe to run again.
-- Also included at the end of ALL_IN_ONE.sql.

-- 1) Your own coding problems (private to you)
create table if not exists public.dsa_problems (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title          text not null check (char_length(trim(title)) between 1 and 200),
  pattern        text not null check (pattern in ('arrays','strings','hashing','two-pointers','sliding-window','binary-search','linked-lists','stacks-queues','trees-bst','heaps','backtracking','greedy','dp','graphs','tries','bit-manipulation')),
  difficulty     text not null check (difficulty in ('Easy','Medium','Hard')),
  url            text not null default '' check (url = '' or url ~* '^https?://'),
  platform       text not null default 'Other' check (platform in ('LeetCode','GeeksforGeeks','Codeforces','Other')),
  note           text not null default '' check (char_length(note) <= 5000),
  solved         boolean not null default false,
  solved_on      date,
  revise         boolean not null default false,
  revision_count int not null default 0 check (revision_count >= 0),
  next_revision  date,
  last_revised   date,
  created_at     timestamptz not null default now()
);
create index if not exists dsa_problems_user_idx on public.dsa_problems (user_id, pattern);

-- 2) Revision history (one row every time you mark something as revised)
create table if not exists public.revision_log (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  source     text not null check (source in ('roadmap','sheet','custom')),
  ref_id     text not null check (char_length(ref_id) between 1 and 200),
  revised_on date not null default current_date,
  created_at timestamptz not null default now()
);
create index if not exists revision_log_user_idx on public.revision_log (user_id, source, ref_id);

-- 3) Extra progress fields for the built-in sheet problems
alter table public.sheet_progress add column if not exists difficulty text
  check (difficulty is null or difficulty in ('Easy','Medium','Hard'));
alter table public.sheet_progress add column if not exists revision_count int not null default 0
  check (revision_count >= 0);
alter table public.sheet_progress add column if not exists next_revision date;
alter table public.sheet_progress add column if not exists last_revised date;

-- 4) Row Level Security: every row belongs to exactly one user
alter table public.dsa_problems enable row level security;
alter table public.revision_log enable row level security;

drop policy if exists "Own dsa problems only" on public.dsa_problems;
create policy "Own dsa problems only" on public.dsa_problems for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Own revision log only" on public.revision_log;
create policy "Own revision log only" on public.revision_log for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);


-- ===== schema_v9.sql (Dashboard upgrade) =====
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


-- ===== v10: monthly timetable =====

-- 1) Activities get a category and an optional active date range.
--    start_date/end_date null = legacy weekly item (behaves exactly as before).
--    One-off activity on a date = start_date = end_date = that date, days = {weekday of that date}.
alter table public.schedule_items add column if not exists category   text;
alter table public.schedule_items add column if not exists start_date date;
alter table public.schedule_items add column if not exists end_date   date;

alter table public.schedule_items drop constraint if exists schedule_items_category_len;
alter table public.schedule_items add constraint schedule_items_category_len
  check (category is null or char_length(category) <= 40);
alter table public.schedule_items drop constraint if exists schedule_items_date_range;
alter table public.schedule_items add constraint schedule_items_date_range
  check (start_date is null or end_date is null or end_date >= start_date);

create index if not exists schedule_items_user_dates_idx on public.schedule_items (user_id, start_date, end_date);

-- 2) Per-date status on the existing log: 'done' (default, so old rows stay "done"),
--    'skipped' (this date only) or 'removed' (hidden on this date only).
alter table public.schedule_log add column if not exists status text not null default 'done';
alter table public.schedule_log drop constraint if exists schedule_log_status_check;
alter table public.schedule_log add constraint schedule_log_status_check
  check (status in ('done', 'skipped', 'removed'));


-- Make the API see the new tables/columns immediately
notify pgrst, 'reload schema';
