import { useEffect, useState } from 'react'
import type { Profile, Task } from '../types'
import { fetchTasksRange, updateTask } from '../lib/tasks'
import { prettyDate, shiftDay, todayYMD } from '../lib/dates'
import { byDate, calcStreak } from '../lib/stats'
import Stats from './Stats'

export default function Dashboard({ profile }: { profile: Profile }) {
  const today = todayYMD()
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchTasksRange(shiftDay(today, -89), today)
      .then(setTasks).catch((e) => setError(e.message)).finally(() => setLoading(false))
  }, [today])

  const todays = tasks.filter((t) => t.task_date === today)
  const missed = tasks.filter((t) => t.task_date < today && !t.completed).reverse()
  const done = todays.filter((t) => t.completed).length
  const goalPct = Math.min(100, Math.round((done / profile.daily_goal) * 100))
  const streak = calcStreak(byDate(tasks), profile.daily_goal, today)

  async function patch(task: Task, p: Partial<Task>) {
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, ...p } : t)))
    try { await updateTask(task.id, p) }
    catch (e) { setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t))); setError((e as Error).message) }
  }

  if (loading) return <p className="text-mist text-center">Loading dashboard…</p>

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold">Hi{profile.username ? `, ${profile.username}` : ''} 👋</h2>
        <p className="text-sm text-mist">{prettyDate(today)}</p>
      </div>
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}

      <div className="rounded-2xl bg-abyss border border-reef p-4">
        <div className="flex justify-between text-sm mb-2">
          <span>Daily progress</span>
          <span className="text-mist">{done} / {profile.daily_goal} goal</span>
        </div>
        <div className="h-3 rounded-full bg-tide overflow-hidden">
          <div className="h-full bg-teal transition-all" style={{ width: `${goalPct}%` }} />
        </div>
        <p className="mt-2 text-sm text-mist">🔥 Streak: <span className="text-teal font-semibold">{streak} day{streak === 1 ? '' : 's'}</span></p>
      </div>

      <Stats tasks={todays} />

      <div>
        <h3 className="font-semibold mb-2">Today's tasks</h3>
        {todays.length === 0 ? <p className="text-sm text-mist">No tasks today. Add some from the Day tab.</p> : (
          <ul className="space-y-2">
            {todays.map((t) => (
              <li key={t.id} className="flex items-center gap-3 rounded-xl bg-abyss border border-reef px-3 py-2.5">
                <input type="checkbox" checked={t.completed} onChange={() => patch(t, { completed: !t.completed })}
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
                <button onClick={() => patch(t, { completed: true })} className="text-sm text-teal">Done</button>
                <button onClick={() => patch(t, { task_date: today, postponed_count: t.postponed_count + 1 })} className="text-sm text-mist hover:text-teal">Move to today</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
