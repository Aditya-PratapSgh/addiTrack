import { useEffect, useMemo, useState } from 'react'
import type { Resource, RoadmapItem } from '../types'
import { addItem, deleteItem, fetchItems, updateItem, type ItemPatch } from '../lib/roadmap'
import { insert, list, removeRow } from '../lib/db'
import { addTask } from '../lib/tasks'
import { todayYMD } from '../lib/dates'
import ImportCsv from './ImportCsv'
import ErrorNote from './ErrorNote'

type Track = RoadmapItem['track']
type Level = RoadmapItem['difficulty']
const TRACKS: Track[] = ['DSA', 'Full Stack']
const LEVELS: Level[] = ['Easy', 'Medium', 'Hard']
const badge = { Easy: 'text-ok', Medium: 'text-warn', Hard: 'text-danger' }
const ICON = { link: '🔗', video: '▶️', practice: '💻' }
const safeUrl = (u: string) => (/^https?:\/\//i.test(u) ? u : '')
const cmp = (a: RoadmapItem, b: RoadmapItem) => a.day_no - b.day_no || a.position - b.position || a.created_at.localeCompare(b.created_at)

export default function Roadmap() {
  const [track, setTrack] = useState<Track>('DSA')
  const [items, setItems] = useState<RoadmapItem[]>([])
  const [resources, setResources] = useState<Resource[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [revOnly, setRevOnly] = useState(false)
  const [reload, setReload] = useState(0)
  const [f, setF] = useState({ day: '1', title: '', description: '', difficulty: 'Easy' as Level, url: '' })

  useEffect(() => {
    setLoading(true); setError('')
    fetchItems(track).then(setItems).catch((e) => setError(e.message)).finally(() => setLoading(false))
  }, [track, reload])
  useEffect(() => { list<Resource>('resources').then(setResources).catch((e) => setError(e.message)) }, [])

  async function add(e: React.FormEvent) {
    e.preventDefault()
    if (!f.title.trim()) return
    const day = Math.max(1, parseInt(f.day) || 1)
    const position = Math.max(0, ...items.filter((i) => i.day_no === day).map((i) => i.position)) + 1
    try {
      const it = await addItem({ track, day_no: day, title: f.title.trim(), description: f.description.trim(), difficulty: f.difficulty, resource_url: f.url.trim(), position })
      setItems((p) => [...p, it].sort(cmp))
      setF({ ...f, title: '', description: '', url: '' })
    } catch (err) { setError((err as Error).message) }
  }

  async function patch(it: RoadmapItem, p: ItemPatch) {
    setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, ...p } : x)).sort(cmp))
    try { await updateItem(it.id, p) }
    catch (err) { setItems((prev) => prev.map((x) => (x.id === it.id ? it : x)).sort(cmp)); setError((err as Error).message) }
  }

  async function move(it: RoadmapItem, dir: -1 | 1) {
    const day = items.filter((i) => i.day_no === it.day_no)
    const a = day.findIndex((i) => i.id === it.id), b = a + dir
    if (b < 0 || b >= day.length) return
    const order = [...day];[order[a], order[b]] = [order[b], order[a]]
    const next = order.map((x, k) => ({ ...x, position: k }))
    setItems((prev) => prev.map((x) => next.find((n) => n.id === x.id) ?? x).sort(cmp))
    try { await Promise.all(next.filter((n) => n.position !== day.find((d) => d.id === n.id)!.position).map((n) => updateItem(n.id, { position: n.position }))) }
    catch (err) { setError((err as Error).message); setReload((k) => k + 1) }
  }

  async function remove(it: RoadmapItem) {
    if (!confirm('Delete this topic (and its resources) permanently?')) return
    try { await deleteItem(it.id); setItems((p) => p.filter((x) => x.id !== it.id)) }
    catch (err) { setError((err as Error).message) }
  }

  async function addRes(it: RoadmapItem, r: { kind: Resource['kind']; title: string; url: string }) {
    const row = await insert<Resource>('resources', { item_id: it.id, ...r })
    setResources((p) => [...p, row])
  }
  async function delRes(r: Resource) {
    try { await removeRow('resources', r.id); setResources((p) => p.filter((x) => x.id !== r.id)) }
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
          <input type="number" min={1} value={f.day} onChange={(e) => setF({ ...f, day: e.target.value })} aria-label="Day number" className="field !w-20" />
          <input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Topic title" className="field" />
        </div>
        <textarea value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} placeholder="Description (optional)" rows={2} className="field" />
        <div className="flex gap-2">
          <select value={f.difficulty} onChange={(e) => setF({ ...f, difficulty: e.target.value as Level })} className="field !w-28" aria-label="Difficulty">
            {LEVELS.map((l) => <option key={l}>{l}</option>)}
          </select>
          <input type="url" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} placeholder="Resource link (https://…)" className="field" />
        </div>
        <button disabled={!f.title.trim()} className="w-full rounded-lg bg-teal py-2 font-semibold text-deep disabled:opacity-50">Add topic</button>
      </form>

      <details className="rounded-2xl bg-abyss border border-reef p-4">
        <summary className="cursor-pointer font-semibold">Import from CSV</summary>
        <div className="mt-3"><ImportCsv onDone={() => setReload((k) => k + 1)} /></div>
      </details>

      {error && <ErrorNote message={error} />}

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
          <ul className="space-y-2">
            {list.map((it, i) => (
              <Item key={it.id} it={it} res={resources.filter((r) => r.item_id === it.id)}
                canUp={!revOnly && i > 0} canDown={!revOnly && i < list.length - 1}
                onPatch={patch} onDelete={remove} onMove={move} onAddRes={addRes} onDelRes={delRes} />
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}

interface ItemProps {
  it: RoadmapItem; res: Resource[]; canUp: boolean; canDown: boolean
  onPatch: (i: RoadmapItem, p: ItemPatch) => void; onDelete: (i: RoadmapItem) => void; onMove: (i: RoadmapItem, d: -1 | 1) => void
  onAddRes: (i: RoadmapItem, r: { kind: Resource['kind']; title: string; url: string }) => Promise<void>; onDelRes: (r: Resource) => void
}

function Item({ it, res, canUp, canDown, onPatch, onDelete, onMove, onAddRes, onDelRes }: ItemProps) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [msg, setMsg] = useState('')
  const [d, setD] = useState({ day: String(it.day_no), title: it.title, description: it.description, difficulty: it.difficulty, url: it.resource_url })
  const [r, setR] = useState({ kind: 'link' as Resource['kind'], title: '', url: '' })
  const link = safeUrl(it.resource_url)

  function saveEdit() {
    if (d.url.trim() && !safeUrl(d.url.trim())) return setMsg('Link must start with http:// or https://')
    onPatch(it, { day_no: Math.max(1, parseInt(d.day) || it.day_no), title: d.title.trim() || it.title, description: d.description.trim(), difficulty: d.difficulty, resource_url: d.url.trim() })
    setEditing(false); setMsg('')
  }
  async function toToday() {
    try { await addTask(it.title, todayYMD()); setMsg('Added to today ✓') } catch (e) { setMsg((e as Error).message) }
  }
  async function submitRes(e: React.FormEvent) {
    e.preventDefault()
    if (!r.title.trim() || !safeUrl(r.url.trim())) return setMsg('Give a title and a link starting with http(s)://')
    try { await onAddRes(it, { kind: r.kind, title: r.title.trim(), url: r.url.trim() }); setR({ ...r, title: '', url: '' }); setMsg('') }
    catch (err) { setMsg((err as Error).message) }
  }

  return (
    <li className="rounded-xl bg-abyss border border-reef p-3">
      <div className="flex items-start gap-3">
        <input type="checkbox" checked={it.completed} onChange={() => onPatch(it, { completed: !it.completed })} aria-label="Completed" className="mt-1 h-5 w-5 accent-teal cursor-pointer" />
        {editing ? (
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex gap-2">
              <input type="number" min={1} value={d.day} onChange={(e) => setD({ ...d, day: e.target.value })} aria-label="Day" className="field !w-16" />
              <input value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} className="field" />
            </div>
            <textarea value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} rows={2} className="field" />
            <div className="flex gap-2">
              <select value={d.difficulty} onChange={(e) => setD({ ...d, difficulty: e.target.value as Level })} className="field !w-28">{LEVELS.map((l) => <option key={l}>{l}</option>)}</select>
              <input value={d.url} onChange={(e) => setD({ ...d, url: e.target.value })} placeholder="https://…" className="field" />
            </div>
            <div className="flex gap-3 text-sm"><button onClick={saveEdit} className="text-teal">Save</button><button onClick={() => { setEditing(false); setMsg('') }} className="text-mist">Cancel</button></div>
          </div>
        ) : (
          <div className="flex-1 min-w-0">
            <div className={`break-words ${it.completed ? 'line-through text-mist' : ''}`}>{it.title} <span className={`text-xs ${badge[it.difficulty]}`}>{it.difficulty}</span></div>
            {it.description && <p className="text-sm text-mist mt-0.5 whitespace-pre-wrap">{it.description}</p>}
            {link && <a href={link} target="_blank" rel="noopener noreferrer" className="text-sm text-teal underline">Resource ↗</a>}
          </div>
        )}
        {!editing && (
          <div className="flex flex-col text-mist">
            <button disabled={!canUp} onClick={() => onMove(it, -1)} aria-label="Move up" className="px-1 disabled:opacity-20 hover:text-teal">▲</button>
            <button disabled={!canDown} onClick={() => onMove(it, 1)} aria-label="Move down" className="px-1 disabled:opacity-20 hover:text-teal">▼</button>
          </div>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
        <button onClick={() => setOpen(!open)} className="text-mist hover:text-teal">{open ? 'Hide' : 'Notes & resources'}{res.length ? ` (${res.length})` : ''}</button>
        <button onClick={() => setEditing(true)} className="text-mist hover:text-teal">Edit</button>
        <label className="flex items-center gap-1.5 text-mist cursor-pointer">
          <input type="checkbox" checked={it.needs_revision} onChange={() => onPatch(it, { needs_revision: !it.needs_revision })} className="accent-teal" /> Revise
        </label>
        <button onClick={toToday} className="text-mist hover:text-teal">+ Today</button>
        <button onClick={() => onDelete(it)} className="text-mist hover:text-danger ml-auto">Delete</button>
        {msg && <span className="text-xs text-teal w-full">{msg}</span>}
      </div>
      {open && (
        <div className="mt-3 space-y-3">
          <textarea defaultValue={it.notes} rows={3} placeholder="Notes" className="field" onBlur={(e) => e.target.value !== it.notes && onPatch(it, { notes: e.target.value })} />
          <textarea defaultValue={it.important_points} rows={2} placeholder="Important points" className="field" onBlur={(e) => e.target.value !== it.important_points && onPatch(it, { important_points: e.target.value })} />
          <div>
            <div className="text-sm font-medium mb-1">Resources</div>
            <ul className="space-y-1 text-sm">
              {res.map((x) => (
                <li key={x.id} className="flex items-center gap-2">
                  <span>{ICON[x.kind]}</span>
                  <a href={safeUrl(x.url)} target="_blank" rel="noopener noreferrer" className="flex-1 min-w-0 truncate text-teal underline">{x.title}</a>
                  <button onClick={() => onDelRes(x)} className="text-xs text-mist hover:text-danger" aria-label="Remove resource">✕</button>
                </li>
              ))}
            </ul>
            <form onSubmit={submitRes} className="mt-2 space-y-2">
              <div className="flex gap-2">
                <select value={r.kind} onChange={(e) => setR({ ...r, kind: e.target.value as Resource['kind'] })} className="field !w-28" aria-label="Resource type">
                  <option value="link">Link</option><option value="video">Video</option><option value="practice">Practice</option>
                </select>
                <input value={r.title} onChange={(e) => setR({ ...r, title: e.target.value })} placeholder="Title" className="field" />
              </div>
              <div className="flex gap-2">
                <input value={r.url} onChange={(e) => setR({ ...r, url: e.target.value })} placeholder="https://…" className="field" />
                <button className="rounded-lg bg-teal px-4 text-sm font-semibold text-deep">Add</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </li>
  )
}
