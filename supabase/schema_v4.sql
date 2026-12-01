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

create policy "Own mistakes only" on public.mistakes for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Own skills only" on public.skills for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Own projects only" on public.projects for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Own project steps only" on public.project_steps for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
