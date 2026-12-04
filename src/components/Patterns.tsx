import { useEffect, useMemo, useState } from 'react'
import type { DsaProblem, SheetProgress } from '../types'
import { PATTERNS, type PatternId } from '../data/dsaPatterns'
import { emptyProgress, fetchProgress } from '../lib/sheets'
import { addCustom, deleteCustom, fetchCustom, persistItem, restoreCustom } from '../lib/dsaApi'
import {
  PATTERN_BY_ID, buildItems, isDue, mastery, overall, patchCustomRows, patchProgressRows, patternStats, revertPatch, suggestions, weeklyActivity,
  type DiffKey, type DsaItem, type ItemPatch, type MasteryLevel,
} from '../lib/dsa'
import { addTask, deleteTask } from '../lib/tasks'
import { todayYMD } from '../lib/dates'
import { DiffBars, Ring, WeekBars } from './PatternCharts'
import ProblemForm, { type FormValues } from './ProblemForm'
import EmptyState from './EmptyState'
import ErrorNote from './ErrorNote'
import { useToast } from './Toast'

type StatusF = 'all' | 'unsolved' | 'solved' | 'revision' | 'due'
type SortF = 'library' | 'recent' | 'difficulty' | 'title'
const RANK: Record<DiffKey, number> = { Easy: 0, Medium: 1, Hard: 2, Unrated: 3 }
const DIFF_CLASS: Record<DiffKey, string> = { Easy: 'text-ok', Medium: 'text-warn', Hard: 'text-danger', Unrated: 'text-mist' }
const LEVEL_CLASS: Record<MasteryLevel, string> = { 'No problems': 'text-mist', 'Not started': 'text-mist', Beginner: 'text-warn', Developing: 'text-warn', Proficient: 'text-teal', Mastered: 'text-ok' }
const KIND_ICON = { revise: '🔁', stale: '⏳', low: '📉', start: '🚀', add: '➕' }
const PAGE = 60

export default function Patterns({ userId, go, initial }: { userId: string; go: (tab: string) => void; initial?: { query?: string } }) {
  const toast = useToast()
  const today = todayYMD()
  const [progress, setProgress] = useState<SheetProgress[]>([])
  const [custom, setCustom] = useState<DsaProblem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [sel, setSel] = useState<PatternId | null>(null)
  const [q, setQ] = useState(initial?.query ?? '')
  const [diff, setDiff] = useState<'all' | DiffKey>('all')
  const [status, setStatus] = useState<StatusF>('all')
  const [sort, setSort] = useState<SortF>('library')
  const [mine, setMine] = useState(false)
  const [limit, setLimit] = useState(PAGE)
  const [form, setForm] = useState<{ item?: DsaItem; pattern?: PatternId } | null>(null)

  const load = () => {
    setLoading(true); setError('')
    Promise.allSettled([fetchProgress(), fetchCustom()]).then(([p, c]) => {
      if (p.status === 'fulfilled') setProgress(p.value)
      if (c.status === 'fulfilled') setCustom(c.value)
      const bad = [p, c].find((x) => x.status === 'rejected') as PromiseRejectedResult | undefined
      if (bad) setError((bad.reason as Error).message)
    }).finally(() => setLoading(false))
  }
  useEffect(load, [])

  const items = useMemo(() => buildItems(progress, custom), [progress, custom])
  const stats = useMemo(() => patternStats(items, today), [items, today])
  const masteryOf = useMemo(() => Object.fromEntries(stats.map((s) => [s.id, mastery(s, today)])), [stats, today])
  const tips = useMemo(() => suggestions(stats, items, today), [stats, items, today])
  const total = useMemo(() => overall(items, today), [items, today])
  const weekly = useMemo(() => weeklyActivity(items, today), [items, today])

  // ---- saving: update the screen first, then the database; undo puts the old values back ----
  const applyLocal = (item: DsaItem, patch: ItemPatch) => {
    if (item.source === 'custom') setCustom((r) => patchCustomRows(r, item, patch))
    else setProgress((r) => patchProgressRows(r, item, patch, (id) => emptyProgress('dsa', id)))
  }
  async function commit(item: DsaItem, patch: ItemPatch) {
    const back = revertPatch(item, patch)
    applyLocal(item, patch)
    try { await persistItem(userId, item, patch) }
    catch (e) { applyLocal(item, back); throw e }
    return back
  }
  async function patchItem(item: DsaItem, patch: ItemPatch, undoMsg?: string) {
    try {
      const back = await commit(item, patch)
      if (undoMsg) toast(undoMsg, async () => { try { await commit({ ...item, ...patch } as DsaItem, back) } catch (e) { setError((e as Error).message) } })
    } catch (e) { setError((e as Error).message) }
  }
  const toggleSolved = (i: DsaItem) => patchItem(i, { solved: !i.solved, solvedOn: i.solved ? null : today }, i.solved ? 'Marked as not solved' : 'Marked as solved 🎉')
  const toggleQueue = (i: DsaItem) => i.revise
    ? patchItem(i, { revise: false }, 'Removed from revision queue')
    : patchItem(i, { revise: true, nextRevision: i.nextRevision ?? today }, 'Added to revision queue')
  async function addToToday(i: DsaItem) {
    try { const t = await addTask(`DSA: ${i.title}`, today); toast('Added to today’s tasks', () => deleteTask(t.id)) } catch (e) { setError((e as Error).message) }
  }

  async function saveForm(v: FormValues) {
    const item = form?.item
    const solvedOn = v.solved ? (v.solvedOn ?? today) : null
    if (!item) {
      const p = await addCustom({ title: v.title, pattern: v.pattern, difficulty: v.difficulty as 'Easy' | 'Medium' | 'Hard', url: v.url, platform: v.platform,
        note: v.note, solved: v.solved, solved_on: solvedOn, revise: v.revise, next_revision: v.revise ? today : null })
      setCustom((r) => [...r, p]); setForm(null); toast('Problem added')
      return
    }
    const patch: ItemPatch = { solved: v.solved, solvedOn, revise: v.revise, note: v.note,
      ...(v.revise && !item.revise ? { nextRevision: item.nextRevision ?? today } : {}),
      ...(v.difficulty ? { difficulty: v.difficulty } : {}),
      ...(item.source === 'custom' ? { title: v.title, url: v.url, platform: v.platform, pattern: v.pattern } : {}) }
    await commit(item, patch)
    setForm(null); toast('Saved')
  }
  async function removeCustom() {
    const item = form?.item
    const row = item && custom.find((c) => c.id === item.id)
    if (!item || !row) return
    try {
      await deleteCustom(item.id); setCustom((r) => r.filter((c) => c.id !== item.id)); setForm(null)
      toast('Problem deleted', async () => { try { await restoreCustom(row); setCustom((r) => [...r, row]) } catch (e) { setError((e as Error).message) } })
    } catch (e) { setError((e as Error).message) }
  }

  // ---- filters ----
  const qn = q.trim().toLowerCase()
  const filtered = useMemo(() => {
    const list = items.filter((i) => {
      if (sel && i.pattern !== sel) return false
      if (mine && i.source !== 'custom') return false
      if (diff !== 'all' && (i.difficulty ?? 'Unrated') !== diff) return false
      if (status === 'unsolved' && i.solved) return false
      if (status === 'solved' && !i.solved) return false
      if (status === 'revision' && !i.revise) return false
      if (status === 'due' && !isDue(i, today)) return false
      return !qn || i.title.toLowerCase().includes(qn) || PATTERN_BY_ID[i.pattern].name.toLowerCase().includes(qn) || i.note.toLowerCase().includes(qn)
    })
    if (sort === 'recent') list.sort((a, b) => (b.solvedOn ?? '').localeCompare(a.solvedOn ?? ''))
    else if (sort === 'difficulty') list.sort((a, b) => RANK[a.difficulty ?? 'Unrated'] - RANK[b.difficulty ?? 'Unrated'])
    else if (sort === 'title') list.sort((a, b) => a.title.localeCompare(b.title))
    return list
  }, [items, sel, mine, diff, status, sort, qn, today])
  const filtersOn = !!sel || mine || diff !== 'all' || status !== 'all' || qn !== ''
  const clearFilters = () => { setSel(null); setMine(false); setDiff('all'); setStatus('all'); setQ('') }

  const choose = (id: PatternId) => {
    setSel(sel === id ? null : id); setLimit(PAGE)
    setTimeout(() => document.getElementById('problem-list')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }), 50)
  }
  const selStat = sel ? stats.find((s) => s.id === sel)! : null
  const selMastery = sel ? masteryOf[sel] : null

  if (loading) return <p className="text-center text-mist">Loading your patterns…</p>

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">DSA Pattern Mastery</h2>
          <p className="text-sm text-mist">16 patterns, tracked from your real practice.</p>
        </div>
        <button className="btn-primary" onClick={() => setForm({})}>＋ Add problem</button>
      </div>

      {error && <ErrorNote message={error} onRetry={load} />}

      {/* ---------- overview ---------- */}
      <div className="card fade-up space-y-4">
        <div className="flex items-center gap-4">
          <Ring value={total.completion} size={92} stroke={9} label={`${total.completion}% of all problems solved`} />
          <div className="grid flex-1 grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
            {[['Total', total.total], ['Solved', total.solved], ['Unsolved', total.unsolved], ['Revision queue', total.revise]].map(([l, n]) => (
              <div key={l as string}><div className="text-2xl font-bold tabular-nums text-teal">{n}</div><div className="text-xs text-mist">{l}</div></div>
            ))}
          </div>
        </div>
        <p className="text-xs text-mist">{total.last7} solved in the last 7 days · {total.due} revision{total.due === 1 ? '' : 's'} due</p>
        <div><h3 className="mb-1 text-sm font-medium">Problems solved per week</h3><WeekBars data={weekly} /></div>
      </div>

      {/* ---------- what next ---------- */}
      <div className="card space-y-3">
        <h3 className="font-semibold">🧭 Practice next</h3>
        {tips.length === 0 ? (
          <p className="text-sm text-mist">You are on track: every pattern with problems has recent activity and nothing is due. Keep solving to raise your mastery.</p>
        ) : (
          <ul className="space-y-3">
            {tips.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-reef pb-3 last:border-0 last:pb-0">
                <span className="text-xl" aria-hidden>{KIND_ICON[t.kind]}</span>
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{t.title}</div>
                  <div className="text-xs text-mist">{t.reason}</div>
                  {t.problem && <div className="mt-0.5 text-sm">Try: <b>{t.problem.title}</b>{t.problem.difficulty && <span className={`ml-1 text-xs ${DIFF_CLASS[t.problem.difficulty]}`}>{t.problem.difficulty}</span>}</div>}
                </div>
                <div className="flex flex-wrap gap-2">
                  {t.problem?.links[0] && <a href={t.problem.links[0].url} target="_blank" rel="noopener noreferrer" className="btn-ghost !py-1">Open ↗</a>}
                  {t.problem && <button className="btn-ghost !py-1" onClick={() => addToToday(t.problem!)}>＋ Today</button>}
                  {t.kind === 'revise' && <button className="btn-ghost !py-1" onClick={() => go('revision')}>Open Revision</button>}
                  {t.kind === 'add' ? <button className="btn-ghost !py-1" onClick={() => setForm({ pattern: t.patternId })}>Add problem</button>
                    : <button className="btn-ghost !py-1" onClick={() => choose(t.patternId)}>View pattern</button>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* ---------- pattern dashboard ---------- */}
      <div>
        <h3 className="mb-2 font-semibold">Pattern dashboard</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {PATTERNS.map((p) => {
            const s = stats.find((x) => x.id === p.id)!
            const m = masteryOf[p.id]
            return (
              <button key={p.id} onClick={() => choose(p.id)} aria-pressed={sel === p.id} className={`pattern-card ${sel === p.id ? 'active' : ''}`}
                aria-label={`${p.name}: ${s.solved} of ${s.total} solved, ${m.level}`}>
                <span className="flex items-center gap-3">
                  <Ring value={s.completion} size={56} stroke={6} label={`${s.completion}% complete`} />
                  <span className="block min-w-0 flex-1">
                    <span className="block truncate font-semibold"><span aria-hidden>{p.icon}</span> {p.name}</span>
                    <span className={`block text-xs ${LEVEL_CLASS[m.level]}`}>{m.level}</span>
                    <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-tide" aria-hidden>
                      <span className="bar-fill block h-full rounded-full bg-teal" style={{ width: `${m.score ?? 0}%` }} />
                    </span>
                  </span>
                </span>
                <span className="mt-3 grid grid-cols-4 gap-1 text-center text-xs">
                  {[['Total', s.total], ['Solved', s.solved], ['Unsolved', s.unsolved], ['Revision', s.revise]].map(([l, n]) => (
                    <span key={l as string} className="block"><span className="block text-base font-bold tabular-nums">{n}</span><span className="block text-[10px] text-mist">{l}</span></span>
                  ))}
                </span>
                <span className="mt-3 block"><DiffBars byDiff={s.byDiff} /></span>
                {s.due > 0 && <span className="mt-2 block text-xs text-warn">{s.due} due for revision</span>}
              </button>
            )
          })}
        </div>
      </div>

      {/* ---------- guide for the chosen pattern ---------- */}
      {sel && selStat && selMastery && (
        <div className="card fade-up space-y-3">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-lg font-semibold"><span aria-hidden>{PATTERN_BY_ID[sel].icon}</span> {PATTERN_BY_ID[sel].name}</h3>
            <button className="text-sm text-teal underline" onClick={() => setSel(null)}>Show all patterns</button>
          </div>
          <p className="text-sm">{PATTERN_BY_ID[sel].summary}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><div className="mb-1 text-xs font-semibold uppercase tracking-wide text-mist">Use it when</div>
              <ul className="list-disc space-y-1 pl-5 text-sm">{PATTERN_BY_ID[sel].useWhen.map((x) => <li key={x}>{x}</li>)}</ul></div>
            <div><div className="mb-1 text-xs font-semibold uppercase tracking-wide text-mist">Key ideas</div>
              <ul className="list-disc space-y-1 pl-5 text-sm">{PATTERN_BY_ID[sel].ideas.map((x) => <li key={x}>{x}</li>)}</ul></div>
          </div>
          <p className="text-xs text-mist">Typical cost: {PATTERN_BY_ID[sel].complexity}</p>
          <div className="rounded-xl bg-tide p-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-medium">Mastery: <span className={LEVEL_CLASS[selMastery.level]}>{selMastery.level}</span></span>
              {selMastery.score !== null && <span className="tabular-nums text-mist">{selMastery.score}/100</span>}
            </div>
            <ul className="mt-1 text-xs text-mist">{selMastery.reasons.map((r) => <li key={r}>• {r}</li>)}</ul>
            {selMastery.parts && (
              <div className="mt-2 grid grid-cols-3 gap-2 text-center text-[11px] text-mist">
                {[['Difficulty-weighted completion', selMastery.parts.completion], ['Recent activity', selMastery.parts.recency], ['Revision health', selMastery.parts.revisionHealth]].map(([l, v]) => (
                  <div key={l as string}><div className="text-base font-bold text-foam tabular-nums">{Math.round((v as number) * 100)}%</div>{l}</div>
                ))}
              </div>
            )}
            <p className="mt-2 text-[11px] text-mist">Score = completion (Easy 1, Medium 2, Hard 3) × a freshness factor (50% base + 30% recent activity + 20% revision health). It only uses what you have actually solved and revised.</p>
          </div>
        </div>
      )}

      {/* ---------- problems ---------- */}
      <div id="problem-list" className="space-y-3 scroll-mt-20">
        <h3 className="font-semibold">Problems {sel ? `· ${PATTERN_BY_ID[sel].name}` : ''} <span className="text-sm font-normal text-mist">({filtered.length})</span></h3>
        <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setLimit(PAGE) }} placeholder="Search title, pattern or notes" aria-label="Search problems" className="field" />
        <div className="flex flex-wrap items-center gap-2">
          {([['all', 'All'], ['unsolved', 'Unsolved'], ['solved', 'Solved'], ['revision', '★ Revision'], ['due', 'Due']] as [StatusF, string][]).map(([id, label]) => (
            <button key={id} onClick={() => { setStatus(id); setLimit(PAGE) }} aria-pressed={status === id} className={`chip ${status === id ? 'active' : ''}`}>{label}</button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select value={diff} onChange={(e) => setDiff(e.target.value as 'all' | DiffKey)} aria-label="Difficulty" className="field !w-auto !py-1.5 text-sm">
            <option value="all">Any difficulty</option><option>Easy</option><option>Medium</option><option>Hard</option><option>Unrated</option>
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value as SortF)} aria-label="Sort" className="field !w-auto !py-1.5 text-sm">
            <option value="library">Sheet order</option><option value="recent">Recently solved</option><option value="difficulty">Easy → Hard</option><option value="title">A–Z</option>
          </select>
          <label className="flex items-center gap-1.5 text-sm text-mist"><input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} className="accent-teal" /> My problems only</label>
          {filtersOn && <button className="text-sm text-teal underline" onClick={clearFilters}>Clear filters</button>}
        </div>

        {filtered.length === 0 ? (
          <EmptyState icon="🔎" title={sel && !filtersOn ? 'No problems yet' : 'No problems match'}
            hint={sel && selStat?.total === 0 ? 'This pattern has no problems yet. Add one with its link and notes.' : 'Change or clear the filters to see more.'}
            action={sel && selStat?.total === 0 ? { label: 'Add a problem', onClick: () => setForm({ pattern: sel }) } : { label: 'Clear filters', onClick: clearFilters }} />
        ) : (
          <ul className="space-y-2">
            {filtered.slice(0, limit).map((i) => (
              <li key={i.key} className="card-sm !p-3">
                <div className="flex items-start gap-3">
                  <input type="checkbox" checked={i.solved} onChange={() => toggleSolved(i)} aria-label={`Mark ${i.title} as solved`} className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-teal" />
                  <div className="min-w-0 flex-1">
                    <div className={`break-words ${i.solved ? 'text-mist line-through' : ''}`}>{i.title}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                      <button className="text-teal hover:underline" onClick={() => choose(i.pattern)}>{PATTERN_BY_ID[i.pattern].name}</button>
                      <span className={DIFF_CLASS[i.difficulty ?? 'Unrated']}>{i.difficulty ?? 'Unrated'}</span>
                      {i.source === 'custom' && <span className="rounded-full bg-tide px-2 py-0.5 text-mist">My problem</span>}
                      {i.tag && <span className="rounded-full bg-tide px-2 py-0.5 text-mist">{i.tag}</span>}
                      {i.solved && i.solvedOn && <span className="text-mist">solved {i.solvedOn}</span>}
                      {i.revise && <span className="text-warn">in revision · {i.revisionCount}× · {i.nextRevision && i.nextRevision > today ? `next ${i.nextRevision}` : 'due now'}</span>}
                    </div>
                    {i.note && <p className="mt-1 line-clamp-2 whitespace-pre-wrap text-sm text-mist">{i.note}</p>}
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {i.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="chip !py-1 !text-xs"><span aria-hidden>{l.kind === 'video' ? '▶️' : l.kind === 'article' ? '📄' : '💻'}</span> {l.label} ↗</a>)}
                      {i.links.length === 0 && <span className="text-xs text-mist">No link saved</span>}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1 text-lg">
                    <button onClick={() => toggleQueue(i)} aria-pressed={i.revise} aria-label={`${i.revise ? 'Remove from' : 'Add to'} revision queue: ${i.title}`} className="px-1.5">{i.revise ? '★' : '☆'}</button>
                    <button onClick={() => addToToday(i)} aria-label={`Add ${i.title} to today's tasks`} className="px-1.5">＋</button>
                    <button onClick={() => setForm({ item: i })} aria-label={`Edit ${i.title}`} className="px-1.5">✎</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        {filtered.length > limit && <button className="btn-ghost w-full" onClick={() => setLimit(limit + PAGE)}>Show more ({filtered.length - limit} left)</button>}
      </div>

      {form && <ProblemForm item={form.item} defaultPattern={form.pattern ?? sel ?? undefined} onSave={saveForm} onDelete={form.item?.source === 'custom' ? removeCustom : undefined} onClose={() => setForm(null)} />}
    </section>
  )
}
