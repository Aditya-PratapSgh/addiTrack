import type { Task } from '../types'
import { shiftDay } from './dates'

export interface DayCount { total: number; done: number }

export function byDate(tasks: Pick<Task, 'task_date' | 'completed'>[]): Map<string, DayCount> {
  const m = new Map<string, DayCount>()
  for (const t of tasks) {
    const c = m.get(t.task_date) ?? { total: 0, done: 0 }
    c.total++
    if (t.completed) c.done++
    m.set(t.task_date, c)
  }
  return m
}

// A day "counts" when you completed at least `goal` tasks.
export function calcStreak(m: Map<string, DayCount>, goal: number, today: string): number {
  const ok = (d: string) => (m.get(d)?.done ?? 0) >= goal
  let d = today
  if (!ok(d)) d = shiftDay(d, -1) // today isn't over yet, so don't break the streak
  let n = 0
  while (ok(d)) { n++; d = shiftDay(d, -1) }
  return n
}

export function longestStreak(m: Map<string, DayCount>, goal: number): number {
  const days = [...m.entries()].filter(([, c]) => c.done >= goal).map(([d]) => d).sort()
  let best = 0, run = 0, prev = ''
  for (const d of days) {
    run = prev && shiftDay(prev, 1) === d ? run + 1 : 1
    best = Math.max(best, run)
    prev = d
  }
  return best
}
