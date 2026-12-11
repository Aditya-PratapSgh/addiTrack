import { supabase } from './supabase'
import { insert, insertMany, list, patchRow, removeRow } from './db'
import type { OccStatus, ScheduleItem } from '../types'
import { mondayOf, parseYMD, shiftDay, toYMD } from './dates'

export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const DAY_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0] // weeks start on Monday
export const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6]
export const WEEKDAYS = [1, 2, 3, 4, 5]
export const WEEKEND = [6, 0]

// ---------- time helpers (the database sends "HH:MM:SS") ----------
export const hhmm = (t: string | null | undefined) => (t ? t.slice(0, 5) : '')
export const toMin = (t: string | null | undefined): number | null => (t ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)) : null)
export function fmtTime(t: string | null | undefined): string {
  if (!t) return ''
  return new Date(2000, 0, 1, Number(t.slice(0, 2)), Number(t.slice(3, 5))).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}
export function daysLabel(days: number[]): string {
  const s = [...new Set(days)]
  const same = (a: number[]) => a.length === s.length && a.every((x) => s.includes(x))
  if (same(EVERY_DAY)) return 'Every day'
  if (same(WEEKDAYS)) return 'Weekdays'
  if (same(WEEKEND)) return 'Weekends'
  return DAY_ORDER.filter((d) => s.includes(d)).map((d) => DAY_NAMES[d]).join(', ')
}

// ---------- today's timetable ----------
export const forWeekday = (items: ScheduleItem[], weekday: number) => items.filter((i) => (i.days ?? []).includes(weekday))

/** Chronological: timed items by start time, then items without a time (habits) by name. */
export function sortDay(items: ScheduleItem[]): ScheduleItem[] {
  return [...items].sort((a, b) => {
    const sa = toMin(a.start_time), sb = toMin(b.start_time)
    if (sa === null && sb === null) return a.title.localeCompare(b.title)
    if (sa === null) return 1
    if (sb === null) return -1
    return sa - sb || (toMin(a.end_time) ?? sa) - (toMin(b.end_time) ?? sb) || a.title.localeCompare(b.title)
  })
}

export type SlotState = 'done' | 'now' | 'next' | 'later' | 'missed' | 'anytime'

/** Status of every item for the given minute of the day. `sorted` must come from sortDay(). */
export function slotStates(sorted: ScheduleItem[], done: Set<string>, nowMin: number): Record<string, SlotState> {
  const out: Record<string, SlotState> = {}
  let nextFound = false
  for (const i of sorted) {
    const s = toMin(i.start_time)
    if (done.has(i.id)) { out[i.id] = 'done'; continue }
    if (s === null) { out[i.id] = 'anytime'; continue }
    const e = toMin(i.end_time) ?? s + 30 // a habit with only a start time counts as a 30 minute window
    if (nowMin >= e) out[i.id] = 'missed'
    else if (nowMin >= s) out[i.id] = 'now'
    else if (!nextFound) { out[i.id] = 'next'; nextFound = true }
    else out[i.id] = 'later'
  }
  return out
}

// ---------- database ----------
export const fetchSchedule = () => list<ScheduleItem>('schedule_items', 'created_at', true)

export interface ScheduleInput {
  kind: 'activity' | 'habit'; title: string; start_time: string | null; end_time: string | null; days: number[]
  category?: string | null; start_date?: string | null; end_date?: string | null
}
export const addScheduleItem = (i: ScheduleInput) => insert<ScheduleItem>('schedule_items', i)
export const updateScheduleItem = (id: string, patch: Partial<ScheduleInput>) => patchRow('schedule_items', id, patch)
export const deleteScheduleItem = (id: string) => removeRow('schedule_items', id)
export async function restoreScheduleItem(i: ScheduleItem) {
  const { user_id: _u, ...row } = i // user_id is filled in by the database
  void _u
  const { error } = await supabase.from('schedule_items').insert(row)
  if (error) throw error
}

export async function fetchDone(date: string): Promise<Set<string>> {
  const { data, error } = await supabase.from('schedule_log').select('item_id').eq('done_on', date).eq('status', 'done')
  if (error) throw error
  return new Set((data as { item_id: string }[]).map((r) => r.item_id))
}
export async function setItemDone(itemId: string, date: string, done: boolean) {
  const { error } = done
    ? await supabase.from('schedule_log').upsert({ item_id: itemId, done_on: date }, { onConflict: 'item_id,done_on' })
    : await supabase.from('schedule_log').delete().eq('item_id', itemId).eq('done_on', date)
  if (error) throw error
}

// ================= Monthly timetable =================
export const CATEGORIES: { id: string; label: string; color: string }[] = [
  { id: 'study', label: 'Study', color: '#38bdf8' },
  { id: 'work', label: 'Work', color: '#a78bfa' },
  { id: 'class', label: 'Class', color: '#f59e0b' },
  { id: 'health', label: 'Health', color: '#34d399' },
  { id: 'personal', label: 'Personal', color: '#f472b6' },
  { id: 'other', label: 'Other', color: '#94a3b8' },
]
export const catColor = (c?: string | null) => CATEGORIES.find((x) => x.id === c)?.color ?? '#94a3b8'
export const catLabel = (c?: string | null) => CATEGORIES.find((x) => x.id === c)?.label ?? ''

/** First day an item applies. Old weekly items (no start_date) count from the day they were created. */
export const effectiveStart = (i: ScheduleItem): string => i.start_date ?? toYMD(new Date(i.created_at))
export const isOneOff = (i: ScheduleItem) => !!i.start_date && i.start_date === i.end_date

/** Does this item fall on this date? (ignores per-date skips/removals) */
export function occursOn(i: ScheduleItem, date: string): boolean {
  if (date < effectiveStart(i)) return false
  if (i.end_date && date > i.end_date) return false
  return (i.days ?? []).includes(parseYMD(date).getDay())
}
export const itemsOn = (items: ScheduleItem[], date: string) => items.filter((i) => occursOn(i, date))

export function repeatLabel(i: ScheduleItem): string {
  if (isOneOff(i)) return 'One time'
  const base = daysLabel(i.days)
  return i.end_date ? `${base} · until ${parseYMD(i.end_date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}` : base
}

// ---- per-date status (done / skipped / removed) stored in schedule_log ----
export type LogMap = Map<string, OccStatus>
export const logKey = (id: string, date: string) => `${id}|${date}`

export async function fetchLog(from: string, to: string): Promise<LogMap> {
  const { data, error } = await supabase.from('schedule_log').select('item_id,done_on,status').gte('done_on', from).lte('done_on', to)
  if (error) throw error
  const m: LogMap = new Map()
  for (const r of data as { item_id: string; done_on: string; status: OccStatus }[]) m.set(logKey(r.item_id, r.done_on), r.status)
  return m
}
export async function setOccStatus(itemId: string, date: string, status: OccStatus | null) {
  const { error } = status
    ? await supabase.from('schedule_log').upsert({ item_id: itemId, done_on: date, status }, { onConflict: 'item_id,done_on' })
    : await supabase.from('schedule_log').delete().eq('item_id', itemId).eq('done_on', date)
  if (error) throw error
}
/** Items for a date with removed ones hidden (skipped ones stay visible, greyed out). */
export const visibleOn = (items: ScheduleItem[], date: string, log: LogMap) =>
  sortDay(itemsOn(items, date)).filter((i) => log.get(logKey(i.id, date)) !== 'removed')

export interface MonthStats { total: number; done: number; skipped: number; pending: number }
export function monthStats(items: ScheduleItem[], dates: string[], log: LogMap): MonthStats {
  let total = 0, done = 0, skipped = 0
  for (const d of dates) for (const i of visibleOn(items, d, log)) {
    const st = log.get(logKey(i.id, d))
    if (st === 'skipped') skipped++
    else { total++; if (st === 'done') done++ }
  }
  return { total, done, skipped, pending: total - done }
}

// ---- creating many at once ----
const oneOffRow = (v: ScheduleInput, date: string): ScheduleInput => ({ ...v, days: [parseYMD(date).getDay()], start_date: date, end_date: date })
export const addOnDates = (v: ScheduleInput, dates: string[]) => insertMany<ScheduleItem>('schedule_items', dates.map((d) => oneOffRow(v, d)))

/** Copy activities onto other dates as one-time items. Skips ones already there (same title and times). */
export async function copyToDates(src: ScheduleItem[], targets: { date: string; from: ScheduleItem[] }[]): Promise<number> {
  void src
  const rows: ScheduleInput[] = []
  for (const t of targets) for (const i of t.from) {
    rows.push(oneOffRow({ kind: i.kind, title: i.title, start_time: i.start_time, end_time: i.end_time, days: [], category: i.category ?? null }, t.date))
  }
  if (!rows.length) return 0
  await insertMany('schedule_items', rows)
  return rows.length
}

export const weekDates = (anyDate: string) => { const m = mondayOf(anyDate); return Array.from({ length: 7 }, (_, k) => shiftDay(m, k)) }

/** All dates of a month grid (Monday first), including leading/trailing days of neighbouring months. */
export function monthGrid(year: number, month: number): string[] {
  const first = toYMD(new Date(year, month, 1))
  const start = mondayOf(first)
  const last = new Date(year, month + 1, 0)
  const end = shiftDay(mondayOf(toYMD(last)), 6)
  const out: string[] = []
  for (let d = start; d <= end; d = shiftDay(d, 1)) out.push(d)
  return out
}
