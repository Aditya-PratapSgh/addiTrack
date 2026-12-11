import { useEffect, useState } from 'react'
import type { Profile, ScheduleItem, SheetProgress, Task } from '../types'
import { fetchTasksRange, updateTask } from '../lib/tasks'
import { parseYMD, shiftDay, todayYMD } from '../lib/dates'
import { byDate, calcStreak } from '../lib/stats'
import { DSA_SHEET } from '../data/dsaSheet'
import { FULLSTACK_SHEET } from '../data/fullStackSheet'
import { fetchProgress, nextUnsolved } from '../lib/sheets'
import { addScheduleItem, fetchDone, fetchSchedule, forWeekday, setItemDone, sortDay } from '../lib/schedule'
import Welcome from './Welcome'
import QuickActions from './QuickActions'
import TodaySchedule from './TodaySchedule'
import UpcomingTasks, { sortUpcoming } from './UpcomingTasks'
import ProductivitySummary from './ProductivitySummary'
import ScheduleForm from './ScheduleForm'
import TimetableManager from './TimetableManager'
import EmptyState from './EmptyState'
import ErrorNote from './ErrorNote'
import { useToast } from './Toast'

export default function Dashboard({ profile, go, onQuickAdd }: { profile: Profile; go: (tab: string) => void; onQuickAdd: () => void }) {
  const toast = useToast()
  const [now, setNow] = useState(() => new Date())
  const today = todayYMD()
  const [tasks, setTasks] = useState<Task[]>([])
  const [progress, setProgress] = useState<SheetProgress[]>([])
  const [items, setItems] = useState<ScheduleItem[]>([])
  const [done, setDone] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [schedErr, setSchedErr] = useState('')
  const [timetable, setTimetable] = useState(false)
  const [habitForm, setHabitForm] = useState(false)

  // Keeps the greeting and the highlighted time slot current while the page stays open.
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(id) }, [])

  const load = () => {
    setLoading(true); setError(''); setSchedErr('')
    fetchTasksRange(shiftDay(today, -89), shiftDay(today, 30)).then(setTasks).catch((e) => setError(e.message)).finally(() => setLoading(false))
    Promise.allSettled([fetchSchedule(), fetchDone(today)]).then(([s, d]) => {
      if (s.status === 'fulfilled') setItems(s.value)
      if (d.status === 'fulfilled') setDone(d.value)
      const bad = [s, d].find((x) => x.status === 'rejected') as PromiseRejectedResult | undefined
      if (bad) setSchedErr((bad.reason as Error).message)
    })
  }
  useEffect(() => {
    load()
    fetchProgress().then(setProgress).catch(() => {}) // the practice card is optional
  }, [today]) // eslint-disable-line react-hooks/exhaustive-deps

  // ----- tasks -----
  const live = tasks.filter((t) => !t.archived)
  const todays = live.filter((t) => t.task_date === today)
  const missed = live.filter((t) => t.task_date < today && !t.completed).reverse()
  const upcoming = sortUpcoming(live.filter((t) => !t.completed && t.task_date >= today))
  const doneCount = todays.filter((t) => t.completed).length
  const pending = todays.length - doneCount
  const pct = todays.length ? Math.round((doneCount / todays.length) * 100) : 0
  const counts = byDate(tasks) // archived tasks still count toward streaks and charts
  const streak = calcStreak(counts, profile.daily_goal, today)
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = shiftDay(today, i - 6)
    return { label: parseYMD(d).toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 3), value: counts.get(d)?.done ?? 0 }
  })

  // ----- today's timetable -----
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const schedule = sortDay(forWeekday(items, parseYMD(today).getDay()))
  const scheduleDone = schedule.filter((i) => done.has(i.id)).length

  // ----- DSA practice card -----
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

  async function toggleItem(item: ScheduleItem) {
    const next = !done.has(item.id)
    const mark = (v: boolean) => setDone((prev) => { const s = new Set(prev); if (v) s.add(item.id); else s.delete(item.id); return s })
    mark(next)
    try { await setItemDone(item.id, today, next) } catch (e) { mark(!next); setSchedErr((e as Error).message); return }
    toast(next ? `Done: ${item.title}` : `Marked not done: ${item.title}`, async () => { mark(!next); try { await setItemDone(item.id, today, !next) } catch (e) { setSchedErr((e as Error).message) } })
  }

  if (loading) return <p className="text-center text-mist">Loading dashboard…</p>

  const Tile = ({ icon, label, value }: { icon: string; label: string; value: string | number }) => (
    <div className="tile"><div className="text-lg" aria-hidden>{icon}</div><div className="text-2xl font-bold tabular-nums text-teal">{value}</div><div className="text-xs text-mist">{label}</div></div>
  )

  return (
    <section className="space-y-5">
      <Welcome name={profile.username} now={now} streak={streak} onSettings={() => go('settings')} />
      {error && <ErrorNote message={error} onRetry={load} />}

      <QuickActions onTask={onQuickAdd} onTimetable={() => setTimetable(true)} onHabit={() => setHabitForm(true)} onPlanner={() => go('planner')} />

      <section className="card fade-up" aria-labelledby="overview-h">
        <h3 id="overview-h" className="mb-3 font-semibold">Today's overview</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <Tile icon="📋" label="Total tasks" value={todays.length} />
          <Tile icon="✅" label="Completed" value={doneCount} />
          <Tile icon="⏳" label="Pending" value={pending} />
          <Tile icon="📈" label="Completion" value={todays.length ? `${pct}%` : '—'} />
          <Tile icon="🗓️" label="Scheduled activities" value={schedule.length ? `${scheduleDone}/${schedule.length}` : '—'} />
        </div>
        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-tide" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Today's completion">
          <div className="bar-fill h-full rounded-full bg-teal" style={{ width: `${pct}%` }} />
        </div>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="space-y-3">
          {schedErr && <ErrorNote message={schedErr} onRetry={load} />}
          <TodaySchedule items={schedule} done={done} nowMin={nowMin} onToggle={toggleItem} onManage={() => setTimetable(true)} />
        </div>
        <UpcomingTasks tasks={upcoming} today={today} nowMin={nowMin} onAdd={onQuickAdd} onOpenDay={() => go('day')}
          onComplete={(t) => patch(t, { completed: true }, `Completed: ${t.title}`)} />
      </div>

      <ProductivitySummary done={doneCount} total={todays.length} goal={profile.daily_goal} streak={streak} week={week} />

      {(dsaNext || fsNext) && (
        <div className="card fade-up">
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

      <div>
        <h3 className="mb-2 font-semibold">Today's tasks</h3>
        {todays.length === 0 ? (
          <EmptyState icon="🌤️" title="No tasks for today" hint="Add one in a second, or let the Planner suggest your week." action={{ label: 'Add a task', onClick: onQuickAdd }} />
        ) : (
          <ul className="space-y-2">
            {todays.map((t) => (
              <li key={t.id} className="card-sm flex items-center gap-3 !px-3 !py-2.5">
                <input type="checkbox" checked={t.completed} aria-label={`${t.completed ? 'Mark as pending' : 'Mark as done'}: ${t.title}`}
                  onChange={() => patch(t, { completed: !t.completed }, t.completed ? 'Marked as pending' : 'Marked as done')} className="h-5 w-5 cursor-pointer accent-teal" />
                <span className={t.completed ? 'text-mist line-through' : ''}>{t.title}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h3 className="mb-2 font-semibold">Missed tasks <span className="text-sm font-normal text-mist">(last 90 days)</span></h3>
        {missed.length === 0 ? <p className="text-sm text-mist">Nothing missed 🎉</p> : (
          <ul className="space-y-2">
            {missed.map((t) => (
              <li key={t.id} className="card-sm flex items-center gap-3 !px-3 !py-2.5">
                <div className="min-w-0 flex-1"><div className="break-words">{t.title}</div><div className="text-xs text-mist">{t.task_date}</div></div>
                <button onClick={() => patch(t, { completed: true }, 'Marked as done')} aria-label={`Mark done: ${t.title}`} className="text-sm text-teal">Done</button>
                <button onClick={() => patch(t, { task_date: today, postponed_count: t.postponed_count + 1 }, 'Moved to today')} aria-label={`Move to today: ${t.title}`} className="text-sm text-mist hover:text-teal">Move to today</button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {timetable && <TimetableManager items={items} setItems={setItems} weekday={parseYMD(today).getDay()} onClose={() => setTimetable(false)} />}
      {habitForm && (
        <ScheduleForm kind="habit" onClose={() => setHabitForm(false)}
          onSave={async (v) => { const row = await addScheduleItem(v); setItems((p) => [...p, row]); setHabitForm(false); toast('Habit added') }} />
      )}
    </section>
  )
}
