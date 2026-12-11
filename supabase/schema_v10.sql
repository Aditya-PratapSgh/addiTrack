-- addiTrack v10: Monthly timetable (date-wise, bulk, recurring, per-date edits).
-- SAFE: only ADDS nullable columns / relaxes nothing. No data is changed or deleted. Safe to run again.
-- Reuses the existing tables schedule_items and schedule_log (no new tables). RLS policies stay as they are.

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

notify pgrst, 'reload schema';
