import { useEffect, useState } from 'react'
import type { Profile, RoadmapItem, Task } from '../types'
import { addTask, fetchTasksRange, updateTask } from '../lib/tasks'
import { fetchAllItems } from '../lib/roadmap'
import { saveProfile } from '../lib/profile'
import { mondayOf, prettyDate, shiftDay, todayYMD } from '../lib/dates'
import ErrorNote from './ErrorNote'

interface PlanItem { title: string; task?: Task }

export default function Planner({ profile, onProfile }: { profile: Profile; onProfile: (p: Profile) => void }) {
  const today = todayYMD()
  const [tasks, setTasks] = useState<Task[]>([])
  const [items, setItems] = useState<RoadmapItem[]>([])
  const [weekly, setWeekly] = useState(String(profile.weekly_goal))
  const [minutes, setMinutes] = useState(String(profile.daily_minutes))
  const [perTask, setPerTask] = useState('30')
  const [useRev, setUseRev] = useState(true)
  const [useTopics, setUseTopics] = useState(true)
  const [plan, setPlan] = useState<{ date: string; list: PlanItem[] }[] | null>(null)
  const [rest, setRest] = useState<PlanItem[]>([])
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')

  const load = () => Promise.all([fetchTasksRange(shiftDay(today, -89), shiftDay(today, 13)), fetchAllItems()])
    .then(([t, i]) => { setTasks(t); setItems(i) }).catch((e) => setError(e.message))
  useEffect(() => { load() }, [])

  const weekDays = Array.from({ length: 7 }, (_, i) => shiftDay(mondayOf(today), i))
  const weekDone = tasks.filter((t) => weekDays.includes(t.task_date) && t.completed).length
  const goal = profile.weekly_goal
  const missed = tasks.filter((t) => t.task_date < today && !t.completed && !t.archived)

  async function saveGoals() {
    const p = { ...profile, weekly_goal: Math.min(300, Math.max(1, parseInt(weekly) || 15)), daily_minutes: Math.min(960, Math.max(15, parseInt(minutes) || 120)) }
    try { await saveProfile(p); onProfile(p); setMsg('Goals saved ✓') } catch (e) { setError((e as Error).message) }
  }

  function makePlan() {
    setMsg('')
    const cap = Math.max(1, Math.floor((parseInt(minutes) || 120) / Math.max(5, parseInt(perTask) || 30)))
    const days = Array.from({ length: 7 }, (_, i) => shiftDay(today, i))
    const inWindow = tasks.filter((t) => days.includes(t.task_date))
    const load: Record<string, number> = {}
    days.forEach((d) => { load[d] = tasks.filter((t) => t.task_date === d && !t.archived).length })
    let newBudget = Math.max(0, (parseInt(weekly) || 15) - inWindow.length)
    const existing = new Set(inWindow.map((t) => t.title.toLowerCase()))

    const pool: PlanItem[] = missed.map((t) => ({ task: t, title: t.title }))
    const fresh: string[] = []
    if (useRev) items.filter((i) => i.needs_revision && (!i.next_revision || i.next_revision <= today)).forEach((i) => fresh.push(`Revise: ${i.title}`))
    if (useTopics) (['DSA', 'Full Stack'] as const).forEach((tr) => items.filter((i) => i.track === tr && !i.completed)
      .sort((a, b) => a.day_no - b.day_no || a.position - b.position).slice(0, 2).forEach((i) => fresh.push(`Study: ${i.title}`)))
    fresh.filter((t) => !existing.has(t.toLowerCase())).forEach((title) => pool.push({ title }))

    const out = days.map((date) => ({ date, list: [] as PlanItem[] }))
    const left: PlanItem[] = []
    for (const it of pool) {
      const isNew = !it.task
      const slot = out.find((o) => load[o.date] < cap)
      if (!slot || (isNew && newBudget <= 0)) { left.push(it); continue }
      slot.list.push(it); load[slot.date]++
      if (isNew) newBudget--
    }
    setPlan(out); setRest(left)
  }

  async function apply() {
    if (!plan) return
    setBusy(true); setError('')
    try {
      for (const day of plan) for (const it of day.list) {
        if (it.task) await updateTask(it.task.id, { task_date: day.date, postponed_count: it.task.postponed_count + 1 })
        else await addTask(it.title, day.date)
      }
      setPlan(null); setRest([]); setMsg('Plan applied ✓ Check the Day and Calendar tabs.'); await load()
    } catch (e) { setError((e as Error).message) }
    setBusy(false)
  }

  const count = plan?.reduce((a, d) => a + d.list.length, 0) ?? 0

  return (
    <section className="space-y-5">
      {error && <ErrorNote message={error} />}

      <div className="rounded-2xl bg-abyss border border-reef p-4">
        <div className="flex justify-between text-sm mb-2"><span>This week (Mon–Sun)</span><span className="text-mist">{weekDone} / {goal} tasks</span></div>
        <div className="h-3 rounded-full bg-tide overflow-hidden"><div className="h-full bg-teal" style={{ width: `${Math.min(100, Math.round((weekDone / goal) * 100))}%` }} /></div>
        <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[11px]">
          {weekDays.map((d) => {
            const n = tasks.filter((t) => t.task_date === d && t.completed).length
            return <div key={d} className={`rounded-md py-1.5 ${n >= profile.daily_goal ? 'bg-teal text-deep' : 'bg-tide text-mist'}`}>
              {new Date(d + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'narrow' })}<br />{n}</div>
          })}
        </div>
      </div>

      <div className="rounded-2xl bg-abyss border border-reef p-4 space-y-3 text-sm">
        <h3 className="font-semibold">Targets &amp; availability</h3>
        <div className="grid grid-cols-3 gap-2">
          <label className="text-mist">Weekly tasks<input type="number" min={1} value={weekly} onChange={(e) => setWeekly(e.target.value)} className="field mt-1" /></label>
          <label className="text-mist">Study min/day<input type="number" min={15} step={15} value={minutes} onChange={(e) => setMinutes(e.target.value)} className="field mt-1" /></label>
          <label className="text-mist">Min per task<input type="number" min={5} step={5} value={perTask} onChange={(e) => setPerTask(e.target.value)} className="field mt-1" /></label>
        </div>
        <button onClick={saveGoals} className="rounded-lg border border-reef px-3 py-1.5 hover:border-teal">Save targets</button>
      </div>

      <div className="rounded-2xl bg-abyss border border-reef p-4 space-y-3 text-sm">
        <h3 className="font-semibold">Suggest my week</h3>
        <p className="text-mist">Fits your {missed.length} missed task{missed.length === 1 ? '' : 's'} into the next 7 days, based on your time and weekly target.</p>
        <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={useRev} onChange={(e) => setUseRev(e.target.checked)} className="accent-teal" /> Add due revisions</label>
        <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={useTopics} onChange={(e) => setUseTopics(e.target.checked)} className="accent-teal" /> Add next roadmap topics (2 per track)</label>
        <button onClick={makePlan} className="rounded-lg bg-teal px-4 py-2 font-semibold text-deep">Suggest plan</button>
      </div>

      {plan && (
        <div className="space-y-3">
          {plan.map((d) => (
            <div key={d.date} className="rounded-xl bg-abyss border border-reef p-3">
              <div className="text-sm font-medium text-teal">{prettyDate(d.date)}</div>
              {d.list.length === 0 ? <p className="text-xs text-mist">Nothing new (already full or no items)</p> : (
                <ul className="mt-1 space-y-1 text-sm">
                  {d.list.map((it, i) => <li key={i}>{it.title} <span className="text-xs text-mist">{it.task ? `· moved from ${it.task.task_date}` : '· new'}</span></li>)}
                </ul>
              )}
            </div>
          ))}
          {rest.length > 0 && <p className="text-sm text-mist">{rest.length} item(s) didn't fit this week and stay as they are.</p>}
          <button disabled={busy || count === 0} onClick={apply} className="w-full rounded-lg bg-teal py-2.5 font-semibold text-deep disabled:opacity-50">
            {busy ? 'Applying…' : `Apply plan (${count} change${count === 1 ? '' : 's'})`}
          </button>
        </div>
      )}
      {msg && <p className="text-sm text-teal" role="status">{msg}</p>}
    </section>
  )
}
