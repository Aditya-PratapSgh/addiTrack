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

create policy "Users can view their own tasks"
  on public.tasks for select to authenticated
  using (auth.uid() = user_id);

create policy "Users can add their own tasks"
  on public.tasks for insert to authenticated
  with check (auth.uid() = user_id);

create policy "Users can edit their own tasks"
  on public.tasks for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own tasks"
  on public.tasks for delete to authenticated
  using (auth.uid() = user_id);

-- No scheduled jobs or triggers delete anything: tasks stay until you delete them.
