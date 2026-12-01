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
create policy "Members read groups" on public.study_groups for select to authenticated
  using (public.is_group_member(id));
create policy "Owner updates group" on public.study_groups for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "Owner deletes group" on public.study_groups for delete to authenticated
  using (owner_id = auth.uid());

-- Members: members can see each other; you can leave (the owner cannot); joining only via join_group()
create policy "Members read members" on public.group_members for select to authenticated
  using (public.is_group_member(group_id));
create policy "Leave group" on public.group_members for delete to authenticated
  using (user_id = auth.uid()
         and not exists (select 1 from public.study_groups g where g.id = group_id and g.owner_id = auth.uid()));

-- Posts: members read; members write as themselves; authors delete their own
create policy "Members read posts" on public.group_posts for select to authenticated
  using (public.is_group_member(group_id));
create policy "Members write posts" on public.group_posts for insert to authenticated
  with check (user_id = auth.uid() and public.is_group_member(group_id));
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
