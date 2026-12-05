import { supabase } from './supabase'
import { insert, list, patchRow, removeRow } from './db'
import type { ScheduleItem } from '../types'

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

export interface ScheduleInput { kind: 'activity' | 'habit'; title: string; start_time: string | null; end_time: string | null; days: number[] }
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
  const { data, error } = await supabase.from('schedule_log').select('item_id').eq('done_on', date)
  if (error) throw error
  return new Set((data as { item_id: string }[]).map((r) => r.item_id))
}
export async function setItemDone(itemId: string, date: string, done: boolean) {
  const { error } = done
    ? await supabase.from('schedule_log').upsert({ item_id: itemId, done_on: date }, { onConflict: 'item_id,done_on' })
    : await supabase.from('schedule_log').delete().eq('item_id', itemId).eq('done_on', date)
  if (error) throw error
}
