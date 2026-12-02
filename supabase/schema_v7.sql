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
