import { useEffect, useState } from 'react'
import type { FocusSession, RoadmapItem, Task } from '../types'
import { fetchPostponed, fetchTasksRange } from '../lib/tasks'
import { fetchAllItems } from '../lib/roadmap'
import { fetchSessions } from '../lib/focus'
import { shiftDay, toYMD, todayYMD } from '../lib/dates'
import ErrorNote from './ErrorNote'

interface Bar { label: string; value: number }

function Bars({ data, unit = '' }: { data: Bar[]; unit?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <div className="flex h-32 items-end gap-1">
      {data.map((d, i) => (
        <div key={i} title={`${d.label}: ${d.value}${unit}`} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
          <div className="w-full rounded-t bg-teal" style={{ height: `${(d.value / max) * 82}%`, minHeight: d.value ? 3 : 0 }} />
          <span className="text-[9px] text-mist">{d.label}</span>
        </div>
      ))}
    </div>
  )
}

const Card = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="rounded-2xl bg-abyss border border-reef p-4"><h3 className="mb-3 font-semibold">{title}</h3>{children}</div>
)

export default function Analytics() {
  const today = todayYMD()
  const [tasks, setTasks] = useState<Task[]>([])
  const [items, setItems] = useState<RoadmapItem[]>([])
  const [sessions, setSessions] = useState<FocusSession[]>([])
  const [postponed, setPostponed] = useState<Task[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([fetchTasksRange(shiftDay(today, -55), today), fetchAllItems(), fetchSessions(500), fetchPostponed()])
      .then(([t, i, s, p]) => { setTasks(t); setItems(i); setSessions(s); setPostponed(p) })
      .catch((e) => setError(e.message))
  }, [today])

  const doneOn = (d: string) => tasks.filter((t) => t.task_date === d && t.completed).length
  const days14 = Array.from({ length: 14 }, (_, i) => shiftDay(today, i - 13))
  const daily = days14.map((d) => ({ label: d.slice(8), value: doneOn(d) }))
  const focusDaily = days14.map((d) => ({
    label: d.slice(8), value: sessions.filter((s) => toYMD(new Date(s.completed_at)) === d).reduce((a, s) => a + s.minutes, 0),
  }))
  const weekly = Array.from({ length: 8 }, (_, k) => {
    const i = 7 - k, end = shiftDay(today, -7 * i), start = shiftDay(end, -6)
    const inW = tasks.filter((t) => t.task_date >= start && t.task_date <= end)
    return { label: i === 0 ? 'Now' : `-${i}w`, value: inW.length ? Math.round((inW.filter((t) => t.completed).length / inW.length) * 100) : 0 }
  })
  const thisWeek = days14.slice(7).reduce((a, d) => a + doneOn(d), 0)
  const lastWeek = days14.slice(0, 7).reduce((a, d) => a + doneOn(d), 0)
  const diff = thisWeek - lastWeek

  const byTopic = new Map<string, number>()
  for (const s of sessions) byTopic.set(s.label || 'Free focus', (byTopic.get(s.label || 'Free focus') ?? 0) + s.minutes)
  const topTime = [...byTopic.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)

  return (
    <section className="space-y-5">
      {error && <ErrorNote message={error} />}

      <Card title="Tasks completed · last 14 days"><Bars data={daily} /></Card>
      <Card title="Completion rate by week (%)">
        <Bars data={weekly} unit="%" />
        <p className="mt-2 text-sm text-mist">
          Last 7 days: <span className="text-teal font-semibold">{thisWeek}</span> done ({diff === 0 ? 'same as' : diff > 0 ? `+${diff} vs` : `${diff} vs`} the 7 days before).
        </p>
      </Card>

      <Card title="DSA vs Full Stack">
        <div className="space-y-3">
          {(['DSA', 'Full Stack'] as const).map((tr) => {
            const list = items.filter((i) => i.track === tr), done = list.filter((i) => i.completed).length
            const pct = list.length ? Math.round((done / list.length) * 100) : 0
            return (
              <div key={tr}>
                <div className="flex justify-between text-sm"><span>{tr}</span><span className="text-mist">{done}/{list.length} topics · {pct}%</span></div>
                <div className="mt-1 h-2.5 rounded-full bg-tide overflow-hidden"><div className="h-full bg-teal" style={{ width: `${pct}%` }} /></div>
              </div>
            )
          })}
        </div>
      </Card>

      <Card title="Focus minutes · last 14 days"><Bars data={focusDaily} unit=" min" /></Card>

      <Card title="Where your focus time goes">
        {topTime.length === 0 ? <p className="text-sm text-mist">Run a few focus sessions to see this.</p> : (
          <ul className="space-y-1.5 text-sm">
            {topTime.map(([label, min]) => (
              <li key={label} className="flex justify-between gap-3"><span className="truncate">{label}</span><span className="shrink-0 text-mist">{min} min</span></li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Tasks you keep postponing">
        {postponed.length === 0 ? <p className="text-sm text-mist">Nothing postponed yet 👍</p> : (
          <ul className="space-y-1.5 text-sm">
            {postponed.map((t) => (
              <li key={t.id} className="flex justify-between gap-3"><span className="truncate">{t.title}</span><span className="shrink-0 text-warn">moved {t.postponed_count}×</span></li>
            ))}
          </ul>
        )}
      </Card>
    </section>
  )
}
