import { useEffect, useMemo, useState } from 'react'
import type { Profile, SheetProgress } from '../types'
import { DSA_SHEET } from '../data/dsaSheet'
import { FULLSTACK_SHEET } from '../data/fullStackSheet'
import type { SheetProblem, SheetSection } from '../data/sheetTypes'
import { emptyProgress, fetchProgress, nextUnsolved, saveProgress, type SheetId } from '../lib/sheets'
import { addTask, deleteTask } from '../lib/tasks'
import { todayYMD } from '../lib/dates'
import { useToast } from './Toast'
import ErrorNote from './ErrorNote'
import EmptyState from './EmptyState'

const SHEETS: Record<SheetId, { label: string; short: string; data: SheetSection[] }> = {
  dsa: { label: 'DSA Sheet', short: 'DSA', data: DSA_SHEET },
  fullstack: { label: 'Full Stack Sheet', short: 'Full Stack', data: FULLSTACK_SHEET },
}
type Status = 'all' | 'todo' | 'solved' | 'revise'
type Diff = 'all' | 'Easy' | 'Medium' | 'Hard'
const diffClass = { Easy: 'text-ok', Medium: 'text-warn', Hard: 'text-danger' }
const ICON = { practice: '💻', video: '▶️', article: '📄', link: '🔗' }
const keyOf = (sh: SheetId, id: string) => `${sh}:${id}`

export default function Practice({ profile, userId, initial }: { profile: Profile; userId: string; initial?: { sheet?: SheetId; query?: string } }) {
  const toast = useToast()
  const [sheet, setSheet] = useState<SheetId>(initial?.sheet ?? (profile.focus_track === 'Full Stack' ? 'fullstack' : 'dsa'))
  const [rows, setRows] = useState<Record<string, SheetProgress>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [status, setStatus] = useState<Status>('all')
  const [diff, setDiff] = useState<Diff>('all')
  const [query, setQuery] = useState(initial?.query ?? '')
  const [skip, setSkip] = useState(0)
  const [noteOpen, setNoteOpen] = useState<string | null>(null)

  const load = () => {
    setLoading(true); setError('')
    fetchProgress().then((r) => { const m: Record<string, SheetProgress> = {}; r.forEach((x) => { m[keyOf(x.sheet, x.problem_id)] = x }); setRows(m) })
      .catch((e) => setError(e.message)).finally(() => setLoading(false))
  }
  useEffect(load, [])

  const data = SHEETS[sheet].data
  const get = (id: string) => rows[keyOf(sheet, id)] ?? emptyProgress(sheet, id)
  const solvedSet = useMemo(() => new Set(Object.values(rows).filter((r) => r.sheet === sheet && r.solved).map((r) => r.problem_id)), [rows, sheet])
  const total = data.reduce((a, s) => a + s.problems.length, 0)
  const solvedCount = data.reduce((a, s) => a + s.problems.filter((p) => solvedSet.has(p.id)).length, 0)
  const pct = total ? Math.round((solvedCount / total) * 100) : 0
  const daily = nextUnsolved(data, solvedSet, skip)

  async function update(sh: SheetId, p: SheetProblem, patch: Partial<SheetProgress>, undoMsg?: string) {
    const k = keyOf(sh, p.id)
    const before = rows[k] ?? emptyProgress(sh, p.id)
    const next = { ...before, ...patch }
    setRows((r) => ({ ...r, [k]: next }))
    try { await saveProgress(userId, next) }
    catch (e) { setRows((r) => ({ ...r, [k]: before })); setError((e as Error).message); return }
    if (undoMsg) toast(undoMsg, () => update(sh, p, { solved: before.solved, solved_on: before.solved_on, revise: before.revise }))
  }
  const toggleSolved = (p: SheetProblem) => {
    const cur = get(p.id)
    return update(sheet, p, { solved: !cur.solved, solved_on: cur.solved ? null : todayYMD() }, cur.solved ? 'Marked as not solved' : 'Marked as solved 🎉')
  }
  async function addToToday(p: SheetProblem) {
    try {
      const created = await addTask(`${SHEETS[sheet].short}: ${p.title}`, todayYMD())
      toast('Added to today’s tasks', () => deleteTask(created.id))
    } catch (e) { setError((e as Error).message) }
  }

  const q = query.trim().toLowerCase()
  const filtersOn = status !== 'all' || diff !== 'all' || q !== ''
  const show = (p: SheetProblem, s: SheetSection) => {
    const r = get(p.id)
    if (status === 'todo' && r.solved) return false
    if (status === 'solved' && !r.solved) return false
    if (status === 'revise' && !r.revise) return false
    if (diff !== 'all' && p.difficulty !== diff) return false
    return !q || p.title.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)
  }
  const visibleSections = data.map((s) => ({ s, list: s.problems.filter((p) => show(p, s)) })).filter((x) => x.list.length > 0)

  const Links = ({ p }: { p: SheetProblem }) => (
    <div className="mt-1.5 flex flex-wrap gap-1.5">
      {p.links.map((l) => (
        <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="chip !py-1 !text-xs">
          <span aria-hidden>{ICON[l.kind]}</span> {l.label} ↗
        </a>
      ))}
      {p.links.length === 0 && <span className="text-xs text-mist">No link in the sheet</span>}
    </div>
  )

  return (
    <section className="space-y-5">
      <div className="flex gap-1 rounded-xl bg-abyss border border-reef p-1" role="group" aria-label="Choose sheet">
        {(Object.keys(SHEETS) as SheetId[]).map((id) => (
          <button key={id} onClick={() => { setSheet(id); setSkip(0); setNoteOpen(null) }} aria-pressed={sheet === id}
            className={`flex-1 rounded-lg py-2 text-sm font-medium ${sheet === id ? 'bg-teal text-deep' : 'text-mist'}`}>{SHEETS[id].label}</button>
        ))}
      </div>

      {error && <ErrorNote message={error} onRetry={load} />}
      {sheet === 'fullstack' && (
        <p className="rounded-xl bg-tide px-3 py-2 text-sm text-mist">Practice tasks to build yourself, each with links to official docs. Do one a day, then tick it.</p>
      )}

      <div className="rounded-2xl bg-abyss border border-reef p-4">
        <div className="mb-2 flex justify-between text-sm"><span className="font-medium">{SHEETS[sheet].label} progress</span><span className="text-mist">{solvedCount} / {total} · {pct}%</span></div>
        <div className="h-3 overflow-hidden rounded-full bg-tide" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Sheet progress">
          <div className="h-full bg-teal transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="rounded-2xl border border-teal/60 bg-abyss p-4">
        <div className="text-xs font-semibold uppercase tracking-wide text-teal">📌 Today's problem</div>
        {loading ? <p className="mt-2 text-sm text-mist">Loading…</p> : !daily ? (
          <p className="mt-2 text-sm">You solved everything on this sheet. Amazing! 🎉</p>
        ) : (
          <div className="mt-2">
            <div className="text-lg font-semibold break-words">{daily.problem.title}</div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-mist">
              <span>{daily.section.name}</span>
              {daily.problem.difficulty && <span className={diffClass[daily.problem.difficulty]}>{daily.problem.difficulty}</span>}
              {daily.problem.tag && <span className="rounded-full bg-tide px-2 py-0.5">{daily.problem.tag}</span>}
            </div>
            {daily.problem.desc && <p className="mt-1 text-sm text-mist">{daily.problem.desc}</p>}
            <Links p={daily.problem} />
            <div className="mt-3 flex flex-wrap gap-2">
              <button className="btn-primary !py-2 !text-sm" onClick={() => toggleSolved(daily.problem)}>✓ Mark solved</button>
              <button className="btn-ghost" onClick={() => addToToday(daily.problem)}>＋ Add to today's tasks</button>
              <button className="btn-ghost" onClick={() => setSkip(skip + 1)}>Skip →</button>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter by name or pattern" aria-label="Filter problems" className="field" />
        <div className="flex flex-wrap items-center gap-2">
          {([['all', 'All'], ['todo', 'To do'], ['solved', 'Solved'], ['revise', '★ Revise']] as [Status, string][]).map(([id, label]) => (
            <button key={id} onClick={() => setStatus(id)} aria-pressed={status === id} className={`chip ${status === id ? 'active' : ''}`}>{label}</button>
          ))}
          <select value={diff} onChange={(e) => setDiff(e.target.value as Diff)} aria-label="Difficulty" className="field !w-auto !py-1.5 text-sm">
            <option value="all">Any difficulty</option><option>Easy</option><option>Medium</option><option>Hard</option>
          </select>
          {filtersOn && <button className="text-sm text-teal underline" onClick={() => { setStatus('all'); setDiff('all'); setQuery('') }}>Clear filters</button>}
        </div>
      </div>

      {visibleSections.length === 0 ? (
        <EmptyState icon="🔎" title="No problems match" hint="Change or clear the filters to see more." action={{ label: 'Clear filters', onClick: () => { setStatus('all'); setDiff('all'); setQuery('') } }} />
      ) : visibleSections.map(({ s, list }) => {
        const done = s.problems.filter((p) => solvedSet.has(p.id)).length
        return (
          <details key={s.id + (filtersOn ? '-f' : '')} open={filtersOn} className="rounded-2xl bg-abyss border border-reef p-4">
            <summary className="cursor-pointer">
              <span className="font-semibold">{s.name}</span>
              <span className="ml-2 text-sm text-mist">{done}/{s.problems.length}</span>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-tide"><div className="h-full bg-teal" style={{ width: `${(done / s.problems.length) * 100}%` }} /></div>
            </summary>
            <ul className="mt-3 divide-y divide-reef">
              {list.map((p) => {
                const r = get(p.id)
                return (
                  <li key={p.id} className="py-3">
                    <div className="flex items-start gap-3">
                      <input type="checkbox" checked={r.solved} onChange={() => toggleSolved(p)} aria-label={`Mark ${p.title} as solved`} className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-teal" />
                      <div className="min-w-0 flex-1">
                        <div className={`break-words ${r.solved ? 'line-through text-mist' : ''}`}>{p.title}</div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs">
                          {p.difficulty && <span className={diffClass[p.difficulty]}>{p.difficulty}</span>}
                          {p.tag && <span className="rounded-full bg-tide px-2 py-0.5 text-mist">{p.tag}</span>}
                          {r.solved && r.solved_on && <span className="text-mist">solved {r.solved_on}</span>}
                        </div>
                        {p.desc && <p className="mt-1 text-sm text-mist">{p.desc}</p>}
                        <Links p={p} />
                      </div>
                      <div className="flex shrink-0 gap-1 text-lg">
                        <button onClick={() => update(sheet, p, { revise: !r.revise })} aria-pressed={r.revise} aria-label={`${r.revise ? 'Remove from' : 'Add to'} revise list: ${p.title}`} className="px-1.5">{r.revise ? '★' : '☆'}</button>
                        <button onClick={() => addToToday(p)} aria-label={`Add ${p.title} to today's tasks`} className="px-1.5">＋</button>
                        <button onClick={() => setNoteOpen(noteOpen === p.id ? null : p.id)} aria-expanded={noteOpen === p.id} aria-label={`Notes for ${p.title}`} className="px-1.5">📝</button>
                      </div>
                    </div>
                    {noteOpen === p.id && (
                      <textarea defaultValue={r.note} rows={3} maxLength={2000} placeholder="Your approach, mistakes, time complexity…" aria-label={`Notes for ${p.title}`}
                        className="field mt-2" onBlur={(e) => { if (e.target.value !== r.note) update(sheet, p, { note: e.target.value }) }} />
                    )}
                  </li>
                )
              })}
            </ul>
          </details>
        )
      })}
    </section>
  )
}
