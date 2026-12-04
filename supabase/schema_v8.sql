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
