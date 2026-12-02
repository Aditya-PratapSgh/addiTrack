import { useEffect, useState } from 'react'
import type { Task } from '../types'
import { addTask, deleteTask, fetchTasksByDate, restoreTask, setArchived, updateTask } from '../lib/tasks'
import { prettyDate, relativeLabel, shiftDay, todayYMD } from '../lib/dates'
import TaskItem from './TaskItem'
import Stats from './Stats'
import EmptyState from './EmptyState'
import ErrorNote from './ErrorNote'
import { useToast } from './Toast'

const byCreated = (a: Task, b: Task) => a.created_at.localeCompare(b.created_at)

export default function DayView({ date, setDate }: { date: string; setDate: (d: string) => void }) {
  const toast = useToast()
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [title, setTitle] = useState('')
  const [adding, setAdding] = useState(false)

  const load = () => {
    setLoading(true); setError('')
    return fetchTasksByDate(date).then(setTasks).catch((e) => setError(e.message)).finally(() => setLoading(false))
  }
  useEffect(() => {
    let cancelled = false
    setLoading(true); setError('')
    fetchTasksByDate(date)
      .then((t) => { if (!cancelled) setTasks(t) })
      .catch((e) => { if (!cancelled) setError(e.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [date])

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    const clean = title.trim()
    if (!clean) return
    setAdding(true); setError('')
    try {
      const created = await addTask(clean, date)
      setTasks((prev) => [...prev, created])
      setTitle('')
      toast('Task added', async () => { await deleteTask(created.id); setTasks((p) => p.filter((t) => t.id !== created.id)) })
    } catch (err) { setError((err as Error).message) }
    setAdding(false)
  }

  async function setDone(task: Task, completed: boolean) {
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, completed } : t)))
    try { await updateTask(task.id, { completed }) }
    catch (err) {
      setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, completed: !completed } : t)))
      setError((err as Error).message); return false
    }
    return true
  }
  async function handleToggle(task: Task) {
    const next = !task.completed
    if (await setDone(task, next)) toast(next ? 'Marked as done' : 'Marked as pending', () => { setDone(task, !next) })
  }

  async function handleRename(task: Task, newTitle: string) {
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, title: newTitle } : t)))
    try { await updateTask(task.id, { title: newTitle }) }
    catch (err) {
      setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, title: task.title } : t)))
      setError((err as Error).message)
    }
  }

  async function handleDelete(task: Task) {
    try {
      await deleteTask(task.id)
      setTasks((prev) => prev.filter((t) => t.id !== task.id))
      toast('Task deleted', async () => { await restoreTask(task); setTasks((p) => [...p, task].sort(byCreated)) })
    } catch (err) { setError((err as Error).message) }
  }

  async function handleArchive(task: Task) {
    try {
      await setArchived([task.id], true)
      setTasks((prev) => prev.filter((t) => t.id !== task.id))
      toast('Task archived', async () => { await setArchived([task.id], false); setTasks((p) => [...p, task].sort(byCreated)) })
    } catch (err) { setError((err as Error).message) }
  }

  const label = relativeLabel(date)

  return (
    <section className="space-y-5">
      <div className="rounded-2xl bg-abyss border border-reef p-4">
        <div className="flex items-center justify-between gap-2">
          <button onClick={() => setDate(shiftDay(date, -1))} aria-label="Previous day"
            className="rounded-lg border border-reef px-3 py-2 text-mist hover:text-teal hover:border-teal">‹</button>
          <div className="text-center min-w-0">
            <div className="text-lg font-semibold">{label || 'Selected day'}</div>
            <div className="text-sm text-mist">{prettyDate(date)}</div>
          </div>
          <button onClick={() => setDate(shiftDay(date, 1))} aria-label="Next day"
            className="rounded-lg border border-reef px-3 py-2 text-mist hover:text-teal hover:border-teal">›</button>
        </div>
        <div className="mt-3 flex items-center justify-center gap-3">
          <input
            type="date" value={date} aria-label="Pick a date"
            onChange={(e) => e.target.value && setDate(e.target.value)}
            className="rounded-lg bg-deep border border-reef px-3 py-1.5 text-sm text-foam"
          />
          {date !== todayYMD() && (
            <button onClick={() => setDate(todayYMD())} className="text-sm text-teal underline">Back to today</button>
          )}
        </div>
      </div>

      <Stats tasks={tasks} />

      <form onSubmit={handleAdd} className="flex gap-2">
        <input
          value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} aria-label="New task title"
          placeholder={`Add a task for ${label ? label.toLowerCase() : 'this day'}`}
          className="flex-1 min-w-0 rounded-xl bg-abyss border border-reef px-4 py-3 text-foam placeholder:text-mist"
        />
        <button disabled={adding || !title.trim()}
          className="rounded-xl bg-teal px-5 font-semibold text-deep hover:bg-teal-dim disabled:opacity-50">
          Add task
        </button>
      </form>

      {error && <ErrorNote message={error} onRetry={() => { load() }} />}

      {loading ? (
        <p className="text-mist text-center">Loading tasks…</p>
      ) : tasks.length === 0 && !error ? (
        <EmptyState icon="📝" title="No tasks for this day yet" hint="Type a task above, or tap the ＋ button for templates like “Solve 2 DSA problems”." />
      ) : (
        <ul className="space-y-2">
          {tasks.map((t) => (
            <TaskItem key={t.id} task={t} onToggle={handleToggle} onRename={handleRename} onDelete={handleDelete} onArchive={handleArchive} />
          ))}
        </ul>
      )}
    </section>
  )
}
