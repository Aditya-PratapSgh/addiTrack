import { useEffect, useState } from 'react'
import type { RoadmapItem } from '../types'
import { fetchAllItems, updateItem, type ItemPatch } from '../lib/roadmap'
import { shiftDay, todayYMD } from '../lib/dates'
import ErrorNote from './ErrorNote'
import DsaRevision from './DsaRevision'
import { logRevision } from '../lib/dsaApi'

const INTERVALS = [1, 3, 7, 14, 30, 60] // days until next revision (spaced repetition)

function Card({ it, onRevised, onPatch }: { it: RoadmapItem; onRevised: (i: RoadmapItem) => void; onPatch: (i: RoadmapItem, p: ItemPatch) => void }) {
  return (
    <li className="rounded-xl bg-abyss border border-reef p-3 space-y-2">
      <div>
        <div className="break-words">{it.title}</div>
        <div className="text-xs text-mist">{it.track} · Day {it.day_no} · revised {it.revision_count}×</div>
        {it.important_points && <p className="mt-1 text-sm text-mist whitespace-pre-wrap">{it.important_points}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <button onClick={() => onRevised(it)} className="rounded-lg bg-teal px-3 py-1.5 font-semibold text-deep">Revised ✓</button>
        <label className="flex items-center gap-1.5 text-mist">Next:
          <input type="date" value={it.next_revision ?? ''} onChange={(e) => e.target.value && onPatch(it, { next_revision: e.target.value })}
            className="field !w-auto !py-1" />
        </label>
        <button onClick={() => onPatch(it, { needs_revision: false })} className="ml-auto text-mist hover:text-danger">Remove</button>
      </div>
    </li>
  )
}

export default function Revision({ userId }: { userId?: string }) {
  const today = todayYMD()
  const [items, setItems] = useState<RoadmapItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchAllItems().then(setItems).catch((e) => setError(e.message)).finally(() => setLoading(false))
  }, [])

  async function patch(it: RoadmapItem, p: ItemPatch) {
    setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, ...p } : x)))
    try { await updateItem(it.id, p) }
    catch (e) { setItems((prev) => prev.map((x) => (x.id === it.id ? it : x))); setError((e as Error).message) }
  }

  const revised = (it: RoadmapItem) => {
    const n = it.revision_count + 1
    patch(it, { revision_count: n, last_revised: today, next_revision: shiftDay(today, INTERVALS[Math.min(n - 1, INTERVALS.length - 1)]) })
    logRevision('roadmap', it.id, today).catch(() => {}) // history is optional: never block the revision itself
  }

  const queue = items.filter((i) => i.needs_revision)
  const due = queue.filter((i) => !i.next_revision || i.next_revision <= today)
  const upcoming = queue.filter((i) => i.next_revision && i.next_revision > today)
    .sort((a, b) => a.next_revision!.localeCompare(b.next_revision!))
  const candidates = items.filter((i) => i.completed && !i.needs_revision)

  if (loading) return <p className="text-mist text-center">Loading…</p>
  return (
    <section className="space-y-5">
      {error && <ErrorNote message={error} />}
      <p className="text-sm text-mist">Mark a topic "Revised" and it comes back after 1, 3, 7, 14, 30, then 60 days. Or pick your own date.</p>

      <div>
        <h3 className="font-semibold mb-2">Due now <span className="text-teal">({due.length})</span></h3>
        {due.length === 0 ? <p className="text-sm text-mist">Nothing due. 🎉</p> : <ul className="space-y-2">{due.map((i) => <Card key={i.id} it={i} onRevised={revised} onPatch={patch} />)}</ul>}
      </div>

      {upcoming.length > 0 && (
        <div>
          <h3 className="font-semibold mb-2">Upcoming</h3>
          <ul className="space-y-2">{upcoming.map((i) => <Card key={i.id} it={i} onRevised={revised} onPatch={patch} />)}</ul>
        </div>
      )}

      {candidates.length > 0 && (
        <div>
          <h3 className="font-semibold mb-2">Solved topics, not in queue</h3>
          <ul className="space-y-2">
            {candidates.map((i) => (
              <li key={i.id} className="flex items-center gap-3 rounded-xl bg-abyss border border-reef px-3 py-2.5">
                <span className="flex-1 min-w-0 break-words">{i.title} <span className="text-xs text-mist">{i.track}</span></span>
                <button onClick={() => patch(i, { needs_revision: true })} className="text-sm text-teal">Add to queue</button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {userId && <DsaRevision userId={userId} />}
    </section>
  )
}
