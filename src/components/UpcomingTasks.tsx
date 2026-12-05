import { useState } from 'react'
import type { Priority, Task } from '../types'
import { relativeLabel } from '../lib/dates'
import { fmtTime, toMin } from '../lib/schedule'
import EmptyState from './EmptyState'

const PRI_CLASS: Record<Priority, string> = { high: 'text-danger border-danger/40', medium: 'text-warn border-warn/40', low: 'text-ok border-ok/40' }
const RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 }

/** Pending tasks from today onwards: by date, then due time (no time last), then priority. */
export function sortUpcoming(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) =>
    a.task_date.localeCompare(b.task_date)
    || (a.due_time ?? '99:99').localeCompare(b.due_time ?? '99:99')
    || RANK[a.priority ?? 'medium'] - RANK[b.priority ?? 'medium']
    || a.created_at.localeCompare(b.created_at))
}

interface Props { tasks: Task[]; today: string; nowMin: number; onComplete: (t: Task) => void; onAdd: () => void; onOpenDay: () => void }

export default function UpcomingTasks({ tasks, today, nowMin, onComplete, onAdd, onOpenDay }: Props) {
  const [all, setAll] = useState(false)
  const shown = all ? tasks : tasks.slice(0, 6)
  return (
    <section className="card fade-up" aria-labelledby="upcoming-h">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 id="upcoming-h" className="font-semibold">Upcoming tasks</h3>
        <button className="text-sm text-teal underline" onClick={onOpenDay}>Open day view</button>
      </div>
      {tasks.length === 0 ? (
        <EmptyState icon="🎯" title="No upcoming tasks" hint="Add a task with a priority and a due time and it will appear here." action={{ label: 'Add a task', onClick: onAdd }} />
      ) : (
        <>
          <ul className="space-y-2">
            {shown.map((t) => {
              const pri = t.priority ?? 'medium'
              const overdue = t.task_date === today && !!t.due_time && (toMin(t.due_time) ?? 0) < nowMin
              const when = relativeLabel(t.task_date) || new Date(t.task_date + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
              return (
                <li key={t.id} className="flex items-center gap-3 rounded-xl border border-reef bg-deep/40 px-3 py-2.5">
                  <input type="checkbox" checked={false} onChange={() => onComplete(t)} className="h-5 w-5 shrink-0 cursor-pointer accent-teal" aria-label={`Mark completed: ${t.title}`} />
                  <div className="min-w-0 flex-1">
                    <div className="break-words font-medium">{t.title}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-mist">
                      <span>{when}{t.due_time ? ` · ${fmtTime(t.due_time)}` : ''}</span>
                      {overdue && <span className="font-medium text-danger">Overdue</span>}
                    </div>
                  </div>
                  <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${PRI_CLASS[pri]}`}>{pri}</span>
                </li>
              )
            })}
          </ul>
          {tasks.length > 6 && <button className="mt-3 text-sm text-teal underline" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${tasks.length}`}</button>}
        </>
      )}
    </section>
  )
}
