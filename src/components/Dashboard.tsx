import { useEffect, useState } from 'react'
import type { Profile, SheetProgress, Task } from '../types'
import { fetchTasksRange, updateTask } from '../lib/tasks'
import { prettyDate, shiftDay, todayYMD } from '../lib/dates'
import { byDate, calcStreak } from '../lib/stats'
import { DSA_SHEET } from '../data/dsaSheet'
import { FULLSTACK_SHEET } from '../data/fullStackSheet'
import { fetchProgress, nextUnsolved } from '../lib/sheets'
import Stats from './Stats'
import EmptyState from './EmptyState'
import ErrorNote from './ErrorNote'
import { useToast } from './Toast'

export default function Dashboard({ profile, go }: { profile: Profile; go: (tab: string) => void }) {
  const toast = useToast()
  const today = todayYMD()
  const [tasks, setTasks] = useState<Task[]>([])
  const [progress, setProgress] = useState<SheetProgress[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = () => {
    setLoading(true); setError('')
    fetchTasksRange(shiftDay(today, -89), today).then(setTasks).catch((e) => setError(e.message)).finally(() => setLoading(false))
  }
  useEffect(() => {
    load()
    fetchProgress().then(setProgress).catch(() => {}) // the practice card is optional
  }, [today]) // eslint-disable-line react-hooks/exhaustive-deps

  const live = tasks.filter((t) => !t.archived)
  const todays = live.filter((t) => t.task_date === today)
  const missed = live.filter((t) => t.task_date < today && !t.completed).reverse()
  const done = todays.filter((t) => t.completed).length
  const goalPct = Math.min(100, Math.round((done / profile.daily_goal) * 100))
  const streak = calcStreak(byDate(tasks), profile.daily_goal, today) // archived tasks still count

  const solved = (sheet: string) => new Set(progress.filter((p) => p.sheet === sheet && p.solved).map((p) => p.problem_id))
  const dsaNext = profile.focus_track === 'Full Stack' ? null : nextUnsolved(DSA_SHEET, solved('dsa'))
  const fsNext = profile.focus_track === 'DSA' ? null : nextUnsolved(FULLSTACK_SHEET, solved('fullstack'))

  async function patch(task: Task, p: Partial<Task>, undoMsg?: string) {
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, ...p } : t)))
    try { await updateTask(task.id, p) }
    catch (e) { setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t))); setError((e as Error).message); return }
    if (undoMsg) {
      const back = { completed: task.completed, task_date: task.task_date, postponed_count: task.postponed_count }
      toast(undoMsg, async () => { setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, ...back } : t))); await updateTask(task.id, back) })
    }
  }

  if (loading) return <p className="text-mist text-center">Loading dashboard…</p>

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold">Hi{profile.username ? `, ${profile.username}` : ''} 👋</h2>
        <p className="text-sm text-mist">{prettyDate(today)}</p>
      </div>
      {error && <ErrorNote message={error} onRetry={load} />}

      <div className="rounded-2xl bg-abyss border border-reef p-4">
        <div className="flex justify-between text-sm mb-2">
          <span>Daily progress</span>
          <span className="text-mist">{done} / {profile.daily_goal} goal</span>
        </div>
        <div className="h-3 rounded-full bg-tide overflow-hidden" role="progressbar" aria-valuenow={goalPct} aria-valuemin={0} aria-valuemax={100} aria-label="Daily progress">
          <div className="h-full bg-teal transition-all" style={{ width: `${goalPct}%` }} />
        </div>
        <p className="mt-2 text-sm text-mist">🔥 Streak: <span className="text-teal font-semibold">{streak} day{streak === 1 ? '' : 's'}</span></p>
      </div>

      {(dsaNext || fsNext) && (
        <div className="rounded-2xl border border-teal/60 bg-abyss p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-teal">📌 Today's practice</div>
          <ul className="mt-2 space-y-2">
            {[dsaNext && { label: 'DSA', n: dsaNext }, fsNext && { label: 'Full Stack', n: fsNext }].filter(Boolean).map((x) => {
              const item = x as { label: string; n: NonNullable<typeof dsaNext> }
              const link = item.n.problem.links[0]
              return (
                <li key={item.label} className="flex items-center gap-3">
                  <div className="min-w-0 flex-1"><div className="break-words font-medium">{item.n.problem.title}</div><div className="text-xs text-mist">{item.label} · {item.n.section.name}</div></div>
                  {link && <a href={link.url} target="_blank" rel="noopener noreferrer" className="btn-ghost !py-1">Open ↗</a>}
                </li>
              )
            })}
          </ul>
          <button onClick={() => go('practice')} className="mt-3 text-sm text-teal underline">Open Practice sheets →</button>
        </div>
      )}

      <Stats tasks={todays} />

      <div>
        <h3 className="font-semibold mb-2">Today's tasks</h3>
        {todays.length === 0 ? (
          <EmptyState icon="🌤️" title="No tasks for today" hint="Tap the ＋ button to add one in a second, or let the Planner suggest your week." action={{ label: 'Open Planner', onClick: () => go('planner') }} />
        ) : (
          <ul className="space-y-2">
            {todays.map((t) => (
              <li key={t.id} className="flex items-center gap-3 rounded-xl bg-abyss border border-reef px-3 py-2.5">
                <input type="checkbox" checked={t.completed} aria-label={`${t.completed ? 'Mark as pending' : 'Mark as done'}: ${t.title}`}
                  onChange={() => patch(t, { completed: !t.completed }, t.completed ? 'Marked as pending' : 'Marked as done')}
                  className="h-5 w-5 accent-teal cursor-pointer" />
                <span className={t.completed ? 'line-through text-mist' : ''}>{t.title}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h3 className="font-semibold mb-2">Missed tasks <span className="text-mist text-sm font-normal">(last 90 days)</span></h3>
        {missed.length === 0 ? <p className="text-sm text-mist">Nothing missed 🎉</p> : (
          <ul className="space-y-2">
            {missed.map((t) => (
              <li key={t.id} className="flex items-center gap-3 rounded-xl bg-abyss border border-reef px-3 py-2.5">
                <div className="flex-1 min-w-0">
                  <div className="break-words">{t.title}</div>
                  <div className="text-xs text-mist">{t.task_date}</div>
                </div>
                <button onClick={() => patch(t, { completed: true }, 'Marked as done')} aria-label={`Mark done: ${t.title}`} className="text-sm text-teal">Done</button>
                <button onClick={() => patch(t, { task_date: today, postponed_count: t.postponed_count + 1 }, 'Moved to today')} aria-label={`Move to today: ${t.title}`} className="text-sm text-mist hover:text-teal">Move to today</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
