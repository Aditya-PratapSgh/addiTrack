import { useEffect, useRef, useState } from 'react'
import type { FocusSession, Task } from '../types'
import { fetchTasksByDate, updateTask } from '../lib/tasks'
import { addSession, fetchSessions } from '../lib/focus'
import { toYMD, todayYMD } from '../lib/dates'
import ErrorNote from './ErrorNote'

const BREAK_MIN = 5
const fmt = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export default function Focus() {
  const today = todayYMD()
  const [tasks, setTasks] = useState<Task[]>([])
  const [sessions, setSessions] = useState<FocusSession[]>([])
  const [taskId, setTaskId] = useState('')
  const [mins, setMins] = useState(25)
  const [mode, setMode] = useState<'focus' | 'break'>('focus')
  const [left, setLeft] = useState(25 * 60000)
  const [running, setRunning] = useState(false)
  const [full, setFull] = useState(false)
  const [error, setError] = useState('')
  const endAt = useRef(0)
  const task = tasks.find((t) => t.id === taskId)

  useEffect(() => {
    fetchTasksByDate(today).then((ts) => setTasks(ts.filter((t) => !t.completed))).catch((e) => setError(e.message))
    fetchSessions(30).then(setSessions).catch((e) => setError(e.message))
  }, [today])

  function finish() {
    setRunning(false)
    if (mode === 'focus') {
      addSession(task?.title ?? 'Free focus', mins).then((s) => setSessions((p) => [s, ...p])).catch((e) => setError(e.message))
      if ('Notification' in window && Notification.permission === 'granted') new Notification('Focus session done 🎉', { body: 'Take a short break.' })
      setMode('break'); setLeft(BREAK_MIN * 60000)
    } else { setMode('focus'); setLeft(mins * 60000) }
  }

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => {
      const r = endAt.current - Date.now()
      if (r <= 0) finish(); else setLeft(r)
    }, 250)
    return () => clearInterval(id)
  }) // re-created every render so finish() always sees fresh state; the end time lives in a ref

  const start = () => { endAt.current = Date.now() + left; setRunning(true) }
  const reset = () => { setRunning(false); setLeft((mode === 'focus' ? mins : BREAK_MIN) * 60000) }
  const pickMins = (m: number) => { setMins(m); if (!running && mode === 'focus') setLeft(m * 60000) }

  async function markDone() {
    if (!task) return
    try { await updateTask(task.id, { completed: true }); setTasks((p) => p.filter((t) => t.id !== task.id)); setTaskId('') }
    catch (e) { setError((e as Error).message) }
  }

  const todaySessions = sessions.filter((s) => toYMD(new Date(s.completed_at)) === today)
  const todayMin = todaySessions.reduce((a, s) => a + s.minutes, 0)

  const controls = (
    <div className="flex justify-center gap-3">
      <button onClick={running ? () => setRunning(false) : start} className="rounded-xl bg-teal px-8 py-3 font-semibold text-deep">
        {running ? 'Pause' : 'Start'}
      </button>
      <button onClick={reset} className="rounded-xl border border-reef px-5 py-3 text-mist">Reset</button>
    </div>
  )

  if (full) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-8 bg-deep p-6 text-center">
        <p className="text-sm uppercase tracking-widest text-mist">{mode === 'focus' ? 'Focus' : 'Break'}</p>
        <h2 className="max-w-md break-words text-2xl font-semibold">{mode === 'focus' ? (task?.title ?? 'Free focus session') : 'Rest your eyes'}</h2>
        <div className="text-7xl font-bold tabular-nums text-teal">{fmt(left)}</div>
        {controls}
        {task && mode === 'focus' && <button onClick={markDone} className="text-sm text-teal underline">Mark task done</button>}
        <button onClick={() => setFull(false)} className="text-sm text-mist underline">Exit focus view</button>
      </div>
    )
  }

  return (
    <section className="space-y-5">
      {error && <ErrorNote message={error} />}
      <div className="rounded-2xl bg-abyss border border-reef p-5 space-y-4 text-center">
        <p className="text-sm uppercase tracking-widest text-mist">{mode === 'focus' ? 'Focus' : 'Break'}</p>
        <div className="text-6xl font-bold tabular-nums text-teal">{fmt(left)}</div>
        {controls}
        <div className="flex justify-center gap-2 text-sm">
          {[15, 25, 50].map((m) => (
            <button key={m} disabled={running} onClick={() => pickMins(m)}
              className={`rounded-lg px-3 py-1.5 border ${mins === m ? 'border-teal text-teal' : 'border-reef text-mist'} disabled:opacity-50`}>{m} min</button>
          ))}
        </div>
        <select value={taskId} onChange={(e) => setTaskId(e.target.value)} className="field" aria-label="Task to focus on">
          <option value="">Free focus (no task)</option>
          {tasks.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
        </select>
        <button onClick={() => setFull(true)} className="text-sm text-teal underline">Distraction-free view</button>
      </div>

      <div>
        <h3 className="font-semibold mb-2">Session log <span className="text-sm text-mist font-normal">· today {todaySessions.length} sessions, {todayMin} min</span></h3>
        {sessions.length === 0 ? <p className="text-sm text-mist">No sessions yet.</p> : (
          <ul className="space-y-1.5 text-sm">
            {sessions.slice(0, 10).map((s) => (
              <li key={s.id} className="flex justify-between gap-3 rounded-lg bg-abyss border border-reef px-3 py-2">
                <span className="truncate">{s.label || 'Focus'}</span>
                <span className="shrink-0 text-mist">{s.minutes} min · {new Date(s.completed_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
