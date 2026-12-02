import { useEffect, useState } from 'react'
import type { RoadmapItem, Task } from '../types'
import { addTask, fetchTasksRange, updateTask } from '../lib/tasks'
import { fetchAllItems } from '../lib/roadmap'
import { prettyDate, toYMD, todayYMD } from '../lib/dates'
import ErrorNote from './ErrorNote'

export default function CalendarView({ onOpenDay }: { onOpenDay: (d: string) => void }) {
  const today = todayYMD()
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const [sel, setSel] = useState(today)
  const [tasks, setTasks] = useState<Task[]>([])
  const [items, setItems] = useState<RoadmapItem[]>([])
  const [title, setTitle] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    fetchTasksRange(toYMD(month), toYMD(new Date(month.getFullYear(), month.getMonth() + 1, 0))).then(setTasks).catch((e) => setError(e.message))
  }, [month])
  useEffect(() => { fetchAllItems().then(setItems).catch((e) => setError(e.message)) }, [])

  const revOn = (d: string) => items.filter((i) => i.needs_revision && i.next_revision === d)
  const daysIn = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const selTasks = tasks.filter((t) => t.task_date === sel && !t.archived)

  async function toggle(t: Task) {
    setTasks((p) => p.map((x) => (x.id === t.id ? { ...x, completed: !t.completed } : x)))
    try { await updateTask(t.id, { completed: !t.completed }) }
    catch (e) { setTasks((p) => p.map((x) => (x.id === t.id ? t : x))); setError((e as Error).message) }
  }
  async function add(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    try { const t = await addTask(title.trim(), sel); if (t.task_date >= toYMD(month)) setTasks((p) => [...p, t]); setTitle('') }
    catch (err) { setError((err as Error).message) }
  }

  return (
    <section className="space-y-5">
      {error && <ErrorNote message={error} />}
      <div className="rounded-2xl bg-abyss border border-reef p-4">
        <div className="mb-3 flex items-center justify-between">
          <button className="px-3 py-1 text-mist hover:text-teal" aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>‹</button>
          <h3 className="font-semibold">{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h3>
          <button className="px-3 py-1 text-mist hover:text-teal" aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>›</button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <div key={i} className="text-mist">{d}</div>)}
          {Array.from({ length: month.getDay() }, (_, i) => <div key={`b${i}`} />)}
          {Array.from({ length: daysIn }, (_, i) => {
            const date = toYMD(new Date(month.getFullYear(), month.getMonth(), i + 1))
            const dt = tasks.filter((t) => t.task_date === date && !t.archived)
            const pending = dt.filter((t) => !t.completed).length
            return (
              <button key={date} onClick={() => setSel(date)} aria-label={date}
                className={`flex aspect-square flex-col items-center justify-center rounded-md ${sel === date ? 'bg-teal text-deep' : 'bg-tide'} ${date === today ? 'ring-2 ring-foam' : ''}`}>
                <span>{i + 1}</span>
                <span className="flex gap-0.5 text-[8px] leading-none">
                  {pending > 0 && <span>●{pending}</span>}
                  {dt.length > 0 && pending === 0 && <span>✓</span>}
                  {revOn(date).length > 0 && <span>◆</span>}
                </span>
              </button>
            )
          })}
        </div>
        <p className="mt-3 text-xs text-mist">● pending tasks · ✓ all done · ◆ revision due</p>
      </div>

      <div className="rounded-2xl bg-abyss border border-reef p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">{prettyDate(sel)}</h3>
          <button onClick={() => onOpenDay(sel)} className="text-sm text-teal underline">Open day</button>
        </div>
        {selTasks.length === 0 && revOn(sel).length === 0 && <p className="text-sm text-mist">Nothing planned.</p>}
        <ul className="space-y-1.5">
          {selTasks.map((t) => (
            <li key={t.id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={t.completed} onChange={() => toggle(t)} className="h-4 w-4 accent-teal" aria-label={t.title} />
              <span className={t.completed ? 'line-through text-mist' : ''}>{t.title}</span>
            </li>
          ))}
        </ul>
        {revOn(sel).length > 0 && (
          <div>
            <div className="text-sm font-medium text-warn">Revision due</div>
            <ul className="text-sm">{revOn(sel).map((i) => <li key={i.id}>◆ {i.title} <span className="text-xs text-mist">{i.track}</span></li>)}</ul>
          </div>
        )}
        <form onSubmit={add} className="flex gap-2">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a task for this day" maxLength={200} className="field" />
          <button className="rounded-lg bg-teal px-4 text-sm font-semibold text-deep">Add</button>
        </form>
      </div>
    </section>
  )
}
