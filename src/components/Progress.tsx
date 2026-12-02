import { useEffect, useState } from 'react'
import type { Profile, Task } from '../types'
import { fetchTasksRange } from '../lib/tasks'
import { shiftDay, toYMD, todayYMD } from '../lib/dates'
import { byDate } from '../lib/stats'
import Milestones from './Milestones'
import ErrorNote from './ErrorNote'

export default function Progress({ profile, onOpenDay }: { profile: Profile; onOpenDay: (d: string) => void }) {
  const today = todayYMD()
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const [monthTasks, setMonthTasks] = useState<Task[]>([])
  const [weekTasks, setWeekTasks] = useState<Task[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      fetchTasksRange(toYMD(month), toYMD(new Date(month.getFullYear(), month.getMonth() + 1, 0))),
      fetchTasksRange(shiftDay(today, -6), today),
    ]).then(([m, w]) => { setMonthTasks(m); setWeekTasks(w) }).catch((e) => setError(e.message))
  }, [month, today])

  const mCounts = byDate(monthTasks)
  const wCounts = byDate(weekTasks)
  const goal = profile.daily_goal
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const goalDays = [...mCounts.values()].filter((c) => c.done >= goal).length
  const mDone = monthTasks.filter((t) => t.completed).length
  const week = Array.from({ length: 7 }, (_, i) => shiftDay(today, i - 6))
  const wDone = weekTasks.filter((t) => t.completed).length

  const cell = (done: number) =>
    done >= goal ? 'bg-teal text-deep' : done > 0 ? 'bg-teal/40' : 'bg-tide text-mist'

  return (
    <section className="space-y-5">
      {error && <ErrorNote message={error} />}

      <div className="rounded-2xl bg-abyss border border-reef p-4">
        <div className="flex items-center justify-between mb-3">
          <button className="px-3 py-1 text-mist hover:text-teal" aria-label="Previous month"
            onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>‹</button>
          <h3 className="font-semibold">{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h3>
          <button className="px-3 py-1 text-mist hover:text-teal" aria-label="Next month"
            onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>›</button>
        </div>
        <div className="grid grid-cols-7 gap-1.5 text-center text-xs">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <div key={i} className="text-mist">{d}</div>)}
          {Array.from({ length: month.getDay() }, (_, i) => <div key={`b${i}`} />)}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const date = toYMD(new Date(month.getFullYear(), month.getMonth(), i + 1))
            const c = mCounts.get(date)
            return (
              <button key={date} onClick={() => onOpenDay(date)}
                title={`${date}: ${c?.done ?? 0}/${c?.total ?? 0} done`}
                className={`aspect-square rounded-md ${cell(c?.done ?? 0)} ${date === today ? 'ring-2 ring-foam' : ''}`}>
                {i + 1}
              </button>
            )
          })}
        </div>
        <p className="mt-3 text-xs text-mist">Bright = goal met ({goal}+ done) · light = some done · dark = none</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-tide p-3 text-center">
          <div className="text-2xl font-bold text-teal">{goalDays}<span className="text-sm text-mist"> / {daysInMonth}</span></div>
          <div className="text-xs text-mist">Goal days this month</div>
        </div>
        <div className="rounded-xl bg-tide p-3 text-center">
          <div className="text-2xl font-bold text-teal">{mDone}<span className="text-sm text-mist"> / {monthTasks.length}</span></div>
          <div className="text-xs text-mist">Tasks done this month</div>
        </div>
      </div>

      <div className="rounded-2xl bg-abyss border border-reef p-4">
        <h3 className="font-semibold mb-3">Last 7 days <span className="text-sm text-mist font-normal">({wDone}/{weekTasks.length} done)</span></h3>
        <div className="space-y-2">
          {week.map((d) => {
            const c = wCounts.get(d) ?? { total: 0, done: 0 }
            const pct = c.total ? Math.round((c.done / c.total) * 100) : 0
            return (
              <div key={d} className="flex items-center gap-3 text-xs">
                <span className="w-16 text-mist">{new Date(d + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' })}</span>
                <div className="flex-1 h-2.5 rounded-full bg-tide overflow-hidden"><div className="h-full bg-teal" style={{ width: `${pct}%` }} /></div>
                <span className="w-10 text-right text-mist">{c.done}/{c.total}</span>
              </div>
            )
          })}
        </div>
      </div>
      <Milestones profile={profile} />
    </section>
  )
}
