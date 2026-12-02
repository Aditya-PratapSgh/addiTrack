import { useEffect, useMemo, useState } from 'react'
import type { Task } from '../types'
import { fetchOldCompleted, fetchRecentTasks, setArchived } from '../lib/tasks'
import { prettyDate, relativeLabel, shiftDay, todayYMD } from '../lib/dates'
import { countTasks } from './Stats'
import EmptyState from './EmptyState'
import ErrorNote from './ErrorNote'
import { useToast } from './Toast'

const PAGE = 500

export default function HistoryView({ onOpenDay }: { onOpenDay: (d: string) => void }) {
  const toast = useToast()
  const [limit, setLimit] = useState(PAGE)
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true); setError('')
    fetchRecentTasks(limit)
      .then((t) => { if (!cancelled) setTasks(t) })
      .catch((e) => { if (!cancelled) setError(e.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [limit, reload])

  const groups = useMemo(() => {
    const map = new Map<string, Task[]>()
    for (const t of tasks) {
      const list = map.get(t.task_date) ?? []
      list.push(t)
      map.set(t.task_date, list)
    }
    return [...map.entries()] // already sorted newest date first by the query
  }, [tasks])

  async function archiveOld() {
    try {
      const old = await fetchOldCompleted(shiftDay(todayYMD(), -7))
      if (old.length === 0) return toast('No completed tasks older than 7 days.')
      const ids = old.map((t) => t.id)
      await setArchived(ids, true)
      setReload((k) => k + 1)
      toast(`Archived ${ids.length} old completed task${ids.length > 1 ? 's' : ''}`, async () => { await setArchived(ids, false); setReload((k) => k + 1) })
    } catch (e) { setError((e as Error).message) }
  }

  if (loading && tasks.length === 0) return <p className="text-mist text-center">Loading history…</p>
  if (error) return <ErrorNote message={error} onRetry={() => setReload((k) => k + 1)} />
  if (groups.length === 0) return <EmptyState icon="📅" title="No tasks yet" hint="Your days will appear here once you add tasks. Use the ＋ button to add your first one." />

  return (
    <section className="space-y-3">
      <div className="flex justify-end">
        <button onClick={archiveOld} className="btn-ghost">🗄️ Archive old completed tasks</button>
      </div>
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
                  <span className={t.completed ? 'text-teal' : 'text-mist'} aria-hidden>{t.completed ? '✓' : '○'}</span>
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
