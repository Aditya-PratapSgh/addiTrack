import { useEffect, useState } from 'react'
import type { Mistake } from '../types'
import { insert, list, patchRow, removeRow } from '../lib/db'
import { todayYMD } from '../lib/dates'
import ErrorNote from './ErrorNote'

export default function Journal() {
  const [items, setItems] = useState<Mistake[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [revOnly, setRevOnly] = useState(false)
  const [f, setF] = useState({ title: '', topic: '', reason: '', fix: '' })

  useEffect(() => {
    list<Mistake>('mistakes', 'created_at', false).then(setItems).catch((e) => setError(e.message)).finally(() => setLoading(false))
  }, [])

  async function add(e: React.FormEvent) {
    e.preventDefault()
    if (!f.title.trim()) return
    try {
      const m = await insert<Mistake>('mistakes', { title: f.title.trim(), topic: f.topic.trim(), reason: f.reason.trim(), correct_approach: f.fix.trim() })
      setItems((p) => [m, ...p]); setF({ title: '', topic: '', reason: '', fix: '' })
    } catch (err) { setError((err as Error).message) }
  }

  async function patch(m: Mistake, p: Partial<Mistake>) {
    setItems((prev) => prev.map((x) => (x.id === m.id ? { ...x, ...p } : x)))
    try { await patchRow('mistakes', m.id, p) }
    catch (err) { setItems((prev) => prev.map((x) => (x.id === m.id ? m : x))); setError((err as Error).message) }
  }

  async function remove(m: Mistake) {
    if (!confirm('Delete this entry permanently?')) return
    try { await removeRow('mistakes', m.id); setItems((p) => p.filter((x) => x.id !== m.id)) }
    catch (err) { setError((err as Error).message) }
  }

  const shown = items.filter((i) => !revOnly || i.needs_revision)

  return (
    <section className="space-y-5">
      <form onSubmit={add} className="rounded-2xl bg-abyss border border-reef p-4 space-y-3">
        <h3 className="font-semibold">Log a mistake</h3>
        <input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="What went wrong?" className="field" />
        <input value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })} placeholder="Topic (e.g. Binary Search, React hooks)" className="field" />
        <textarea value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} rows={2} placeholder="Why did it happen?" className="field" />
        <textarea value={f.fix} onChange={(e) => setF({ ...f, fix: e.target.value })} rows={3} placeholder="Corrected approach" className="field" />
        <button disabled={!f.title.trim()} className="w-full rounded-lg bg-teal py-2 font-semibold text-deep disabled:opacity-50">Save mistake</button>
      </form>

      {error && <ErrorNote message={error} />}
      <label className="flex items-center gap-2 text-sm text-mist cursor-pointer">
        <input type="checkbox" checked={revOnly} onChange={(e) => setRevOnly(e.target.checked)} className="accent-teal" /> Needs revision only
      </label>

      {loading ? <p className="text-mist text-center">Loading…</p> : shown.length === 0 ? (
        <p className="text-mist text-center py-4">No entries yet.</p>
      ) : (
        <ul className="space-y-3">
          {shown.map((m) => (
            <li key={m.id} className="rounded-xl bg-abyss border border-reef p-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="font-medium break-words">{m.title}</div>
                {m.topic && <span className="shrink-0 rounded-full bg-tide px-2 py-0.5 text-xs text-mist">{m.topic}</span>}
              </div>
              {m.reason && <p className="text-sm"><span className="text-mist">Why: </span><span className="whitespace-pre-wrap">{m.reason}</span></p>}
              {m.correct_approach && <p className="text-sm"><span className="text-mist">Fix: </span><span className="whitespace-pre-wrap">{m.correct_approach}</span></p>}
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <button onClick={() => patch(m, { last_revised: todayYMD() })} className="text-teal">Reviewed today ✓</button>
                <button onClick={() => patch(m, { needs_revision: !m.needs_revision })} className="text-mist hover:text-teal">
                  {m.needs_revision ? 'Mark mastered' : 'Needs revision again'}
                </button>
                <button onClick={() => remove(m)} className="ml-auto text-mist hover:text-danger">Delete</button>
                <span className="w-full text-xs text-mist">
                  Logged {new Date(m.created_at).toLocaleDateString()} · {m.last_revised ? `last reviewed ${m.last_revised}` : 'not reviewed yet'}
                  {!m.needs_revision && ' · mastered'}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
