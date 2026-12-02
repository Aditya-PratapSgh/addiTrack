import { useState } from 'react'
import type { FocusSession, Profile, RoadmapItem, Task } from '../types'
import { fetchAll } from '../lib/export'
import { byDate, longestStreak } from '../lib/stats'
import ErrorNote from './ErrorNote'

interface Data { done: number; streak: number; topics: number; hours: number }

export default function Milestones({ profile }: { profile: Profile }) {
  const [data, setData] = useState<Data | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function load() {
    setBusy(true); setError('')
    try {
      const [tasks, items, sessions] = await Promise.all([
        fetchAll<Task>('tasks', 'task_date'),
        fetchAll<RoadmapItem>('roadmap_items', 'created_at'),
        fetchAll<FocusSession>('focus_sessions', 'completed_at').catch(() => [] as FocusSession[]),
      ])
      setData({
        done: tasks.filter((t) => t.completed).length,
        streak: longestStreak(byDate(tasks), profile.daily_goal),
        topics: items.filter((i) => i.completed).length,
        hours: Math.floor(sessions.reduce((a, s) => a + s.minutes, 0) / 60),
      })
    } catch (e) { setError((e as Error).message) }
    setBusy(false)
  }

  const groups = data && [
    { label: 'Tasks completed', val: data.done, targets: [10, 50, 100, 500] },
    { label: 'Longest streak (days)', val: data.streak, targets: [3, 7, 30, 100] },
    { label: 'Roadmap topics done', val: data.topics, targets: [5, 25, 100] },
    { label: 'Focus hours', val: data.hours, targets: [1, 10, 50] },
  ]

  return (
    <div className="rounded-2xl bg-abyss border border-reef p-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Milestones</h3>
        {!data && <button onClick={load} disabled={busy} className="text-sm text-teal underline">{busy ? 'Loading…' : 'Show'}</button>}
      </div>
      {error && <ErrorNote message={error} />}
      {groups && (
        <div className="mt-3 space-y-3">
          {groups.map((g) => (
            <div key={g.label}>
              <div className="flex justify-between text-sm"><span>{g.label}</span><span className="text-mist">{g.val}</span></div>
              <div className="mt-1 flex gap-2">
                {g.targets.map((t) => (
                  <span key={t} className={`rounded-full px-2.5 py-0.5 text-xs ${g.val >= t ? 'bg-teal text-deep' : 'bg-tide text-mist'}`}>
                    {g.val >= t ? '✓ ' : ''}{t}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
