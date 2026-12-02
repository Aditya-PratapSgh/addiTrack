import { useEffect, useState } from 'react'
import type { Task } from '../types'
import { deleteTask, fetchArchived, restoreTask, setArchived } from '../lib/tasks'
import { useToast } from './Toast'
import EmptyState from './EmptyState'
import ErrorNote from './ErrorNote'

export default function ArchiveView() {
  const toast = useToast()
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = () => { setLoading(true); setError(''); fetchArchived().then(setTasks).catch((e) => setError(e.message)).finally(() => setLoading(false)) }
  useEffect(load, [])

  async function restore(t: Task) {
    try {
      await setArchived([t.id], false); setTasks((p) => p.filter((x) => x.id !== t.id))
      toast(`Restored to ${t.task_date}`, async () => { await setArchived([t.id], true); setTasks((p) => [t, ...p]) })
    } catch (e) { setError((e as Error).message) }
  }
  async function remove(t: Task) {
    try {
      await deleteTask(t.id); setTasks((p) => p.filter((x) => x.id !== t.id))
      toast('Deleted for good', async () => { await restoreTask(t); setTasks((p) => [t, ...p]) })
    } catch (e) { setError((e as Error).message) }
  }

  return (
    <section className="space-y-4">
      <p className="text-sm text-mist">Archived tasks are hidden from your lists but still count toward streaks and charts.</p>
      {error && <ErrorNote message={error} onRetry={load} />}
      {loading ? <p className="text-center text-mist">Loading…</p> : tasks.length === 0 && !error ? (
        <EmptyState icon="🗄️" title="Nothing archived" hint="Tap “Archive” on a finished task, or use “Archive old completed tasks” in All days, to keep your lists short." />
      ) : (
        <ul className="space-y-2">
          {tasks.map((t) => (
            <li key={t.id} className="flex items-center gap-3 rounded-xl bg-abyss border border-reef px-3 py-2.5">
              <div className="min-w-0 flex-1"><div className={`break-words ${t.completed ? 'line-through text-mist' : ''}`}>{t.title}</div><div className="text-xs text-mist">{t.task_date}</div></div>
              <button onClick={() => restore(t)} className="text-sm text-teal" aria-label={`Restore ${t.title}`}>Restore</button>
              <button onClick={() => remove(t)} className="text-sm text-mist hover:text-danger" aria-label={`Delete ${t.title} permanently`}>Delete</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
