import { useEffect, useMemo, useState } from 'react'
import type { RoadmapItem } from '../types'
import { addItem, deleteItem, fetchItems, updateItem, type ItemPatch } from '../lib/roadmap'
import { addTask } from '../lib/tasks'
import { todayYMD } from '../lib/dates'

type Track = RoadmapItem['track']
const TRACKS: Track[] = ['DSA', 'Full Stack']
const LEVELS: RoadmapItem['difficulty'][] = ['Easy', 'Medium', 'Hard']
const badge = { Easy: 'text-emerald-400', Medium: 'text-amber-400', Hard: 'text-rose-400' }

export default function Roadmap() {
  const [track, setTrack] = useState<Track>('DSA')
  const [items, setItems] = useState<RoadmapItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [revOnly, setRevOnly] = useState(false)
  const [f, setF] = useState({ day: '1', title: '', description: '', difficulty: 'Easy' as RoadmapItem['difficulty'], url: '' })

  useEffect(() => {
    setLoading(true); setError('')
    fetchItems(track).then(setItems).catch((e) => setError(e.message)).finally(() => setLoading(false))
  }, [track])

  async function add(e: React.FormEvent) {
    e.preventDefault()
    if (!f.title.trim()) return
    try {
      const it = await addItem({
        track, day_no: Math.max(1, parseInt(f.day) || 1), title: f.title.trim(),
        description: f.description.trim(), difficulty: f.difficulty, resource_url: f.url.trim(),
      })
      setItems((p) => [...p, it].sort((a, b) => a.day_no - b.day_no || a.created_at.localeCompare(b.created_at)))
      setF({ ...f, title: '', description: '', url: '' })
    } catch (err) { setError((err as Error).message) }
  }

  async function patch(it: RoadmapItem, p: ItemPatch) {
    setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, ...p } : x)))
    try { await updateItem(it.id, p) }
    catch (err) { setItems((prev) => prev.map((x) => (x.id === it.id ? it : x))); setError((err as Error).message) }
  }

  async function remove(it: RoadmapItem) {
    if (!confirm('Delete this topic permanently?')) return
    try { await deleteItem(it.id); setItems((p) => p.filter((x) => x.id !== it.id)) }
    catch (err) { setError((err as Error).message) }
  }

  const groups = useMemo(() => {
    const m = new Map<number, RoadmapItem[]>()
    for (const it of items.filter((i) => !revOnly || i.needs_revision)) m.set(it.day_no, [...(m.get(it.day_no) ?? []), it])
    return [...m.entries()]
  }, [items, revOnly])
  const done = items.filter((i) => i.completed).length

  return (
    <section className="space-y-5">
      <div className="flex gap-1 rounded-xl bg-abyss border border-reef p-1">
        {TRACKS.map((t) => (
          <button key={t} onClick={() => setTrack(t)}
            className={`flex-1 rounded-lg py-2 text-sm font-medium ${track === t ? 'bg-teal text-deep' : 'text-mist'}`}>{t}</button>
        ))}
      </div>

      <form onSubmit={add} className="rounded-2xl bg-abyss border border-reef p-4 space-y-3">
        <h3 className="font-semibold">Add topic to {track} roadmap</h3>
        <div className="flex gap-2">
          <input type="number" min={1} value={f.day} onChange={(e) => setF({ ...f, day: e.target.value })}
            aria-label="Day number" className="field !w-20" />
          <input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Topic title" className="field" />
        </div>
        <textarea value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })}
          placeholder="Description (optional)" rows={2} className="field" />
        <div className="flex gap-2">
          <select value={f.difficulty} onChange={(e) => setF({ ...f, difficulty: e.target.value as RoadmapItem['difficulty'] })}
            className="field !w-28" aria-label="Difficulty">
            {LEVELS.map((l) => <option key={l}>{l}</option>)}
          </select>
          <input type="url" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })}
            placeholder="Resource link (https://…)" className="field" />
        </div>
        <button disabled={!f.title.trim()} className="w-full rounded-lg bg-teal py-2 font-semibold text-deep disabled:opacity-50">Add topic</button>
      </form>

      {error && <p className="text-sm text-red-300" role="alert">{error}</p>}

      <div className="flex items-center justify-between text-sm text-mist">
        <span>{done}/{items.length} completed</span>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={revOnly} onChange={(e) => setRevOnly(e.target.checked)} className="accent-teal" /> Needs revision only
        </label>
      </div>

      {loading ? <p className="text-mist text-center">Loading…</p> : groups.length === 0 ? (
        <p className="text-mist text-center py-4">No topics yet.</p>
      ) : groups.map(([day, list]) => (
        <div key={day}>
          <h3 className="font-semibold text-teal mb-2">Day {day}</h3>
          <ul className="space-y-2">{list.map((it) => <Item key={it.id} it={it} onPatch={patch} onDelete={remove} />)}</ul>
        </div>
      ))}
    </section>
  )
}

function Item({ it, onPatch, onDelete }: { it: RoadmapItem; onPatch: (i: RoadmapItem, p: ItemPatch) => void; onDelete: (i: RoadmapItem) => void }) {
  const [open, setOpen] = useState(false)
  const [msg, setMsg] = useState('')
  const link = /^https?:\/\//i.test(it.resource_url) ? it.resource_url : ''

  async function toToday() {
    try { await addTask(it.title, todayYMD()); setMsg('Added to today ✓') } catch (e) { setMsg((e as Error).message) }
  }

  return (
    <li className="rounded-xl bg-abyss border border-reef p-3">
      <div className="flex items-start gap-3">
        <input type="checkbox" checked={it.completed} onChange={() => onPatch(it, { completed: !it.completed })}
          aria-label="Completed" className="mt-1 h-5 w-5 accent-teal cursor-pointer" />
        <div className="flex-1 min-w-0">
          <div className={`break-words ${it.completed ? 'line-through text-mist' : ''}`}>
            {it.title} <span className={`text-xs ${badge[it.difficulty]}`}>{it.difficulty}</span>
          </div>
          {it.description && <p className="text-sm text-mist mt-0.5 whitespace-pre-wrap">{it.description}</p>}
          {link && <a href={link} target="_blank" rel="noopener noreferrer" className="text-sm text-teal underline">Resource ↗</a>}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
        <button onClick={() => setOpen(!open)} className="text-mist hover:text-teal">{open ? 'Hide notes' : 'Notes'}</button>
        <label className="flex items-center gap-1.5 text-mist cursor-pointer">
          <input type="checkbox" checked={it.needs_revision} onChange={() => onPatch(it, { needs_revision: !it.needs_revision })} className="accent-teal" /> Revise
        </label>
        <button onClick={toToday} className="text-mist hover:text-teal">+ Today</button>
        <button onClick={() => onDelete(it)} className="text-mist hover:text-red-300 ml-auto">Delete</button>
        {msg && <span className="text-xs text-teal w-full">{msg}</span>}
      </div>
      {open && (
        <div className="mt-3 space-y-2">
          <textarea defaultValue={it.notes} rows={3} placeholder="Notes" className="field"
            onBlur={(e) => e.target.value !== it.notes && onPatch(it, { notes: e.target.value })} />
          <textarea defaultValue={it.important_points} rows={2} placeholder="Important points" className="field"
            onBlur={(e) => e.target.value !== it.important_points && onPatch(it, { important_points: e.target.value })} />
        </div>
      )}
    </li>
  )
}
