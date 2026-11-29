import { useEffect, useMemo, useState } from 'react'
import type { Task } from '../types'
import { fetchRecentTasks } from '../lib/tasks'
import { prettyDate, relativeLabel } from '../lib/dates'
import { countTasks } from './Stats'

const PAGE = 500

export default function HistoryView({ onOpenDay }: { onOpenDay: (d: string) => void }) {
  const [limit, setLimit] = useState(PAGE)
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true); setError('')
    fetchRecentTasks(limit)
      .then((t) => { if (!cancelled) setTasks(t) })
      .catch((e) => { if (!cancelled) setError(e.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [limit])

  const groups = useMemo(() => {
    const map = new Map<string, Task[]>()
    for (const t of tasks) {
      const list = map.get(t.task_date) ?? []
      list.push(t)
      map.set(t.task_date, list)
    }
    return [...map.entries()] // already sorted newest date first by the query
  }, [tasks])

  if (loading && tasks.length === 0) return <p className="text-mist text-center">Loading history…</p>
  if (error) return <p className="text-sm text-red-300" role="alert">{error}</p>
  if (groups.length === 0) return <p className="text-mist text-center py-6">No tasks yet. Add one from the Day tab.</p>

  return (
    <section className="space-y-3">
      {groups.map(([date, list]) => {
        const c = countTasks(list)
        const label = relativeLabel(date)
        return (
          <div key={date} className="rounded-2xl bg-abyss border border-reef p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="font-semibold">{label || prettyDate(date)}</div>
                {label && <div className="text-sm text-mist">{prettyDate(date)}</div>}
              </div>
              <button onClick={() => onOpenDay(date)} className="shrink-0 text-sm text-teal underline">Open day</button>
            </div>
            <p className="mt-1 text-sm text-mist">
              {c.total} total · <span className="text-teal">{c.done} completed</span> · {c.pending} pending
            </p>
            <ul className="mt-3 space-y-1.5">
              {list.map((t) => (
                <li key={t.id} className="flex items-center gap-2 text-sm">
                  <span className={t.completed ? 'text-teal' : 'text-mist'}>{t.completed ? '✓' : '○'}</span>
                  <span className={t.completed ? 'line-through text-mist' : ''}>{t.title}</span>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
      {tasks.length >= limit && (
        <button onClick={() => setLimit(limit + PAGE)}
          className="w-full rounded-xl border border-reef py-2.5 text-mist hover:text-teal hover:border-teal">
          {loading ? 'Loading…' : 'Load older tasks'}
        </button>
      )}
    </section>
  )
}
