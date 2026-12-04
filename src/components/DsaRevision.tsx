import { useEffect, useMemo, useState } from 'react'
import type { DsaProblem, RevisionLog, SheetProgress } from '../types'
import { emptyProgress, fetchProgress } from '../lib/sheets'
import { deleteLog, fetchCustom, fetchRevisionLog, logRevision, persistItem } from '../lib/dsaApi'
import { PATTERN_BY_ID, buildItems, isDue, nextRevisionDate, patchCustomRows, patchProgressRows, revertPatch, type DsaItem, type ItemPatch } from '../lib/dsa'
import { todayYMD } from '../lib/dates'
import ErrorNote from './ErrorNote'
import { useToast } from './Toast'

const DIFF_CLASS = { Easy: 'text-ok', Medium: 'text-warn', Hard: 'text-danger' } as const

// The DSA part of the Revision page: same spaced-repetition idea as roadmap topics.
export default function DsaRevision({ userId }: { userId: string }) {
  const toast = useToast()
  const today = todayYMD()
  const [progress, setProgress] = useState<SheetProgress[]>([])
  const [custom, setCustom] = useState<DsaProblem[]>([])
  const [log, setLog] = useState<RevisionLog[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [all, setAll] = useState(false)

  useEffect(() => {
    Promise.allSettled([fetchProgress(), fetchCustom(), fetchRevisionLog()]).then(([p, c, l]) => {
      if (p.status === 'fulfilled') setProgress(p.value)
      if (c.status === 'fulfilled') setCustom(c.value)
      if (l.status === 'fulfilled') setLog(l.value)
      const bad = [p, c, l].find((x) => x.status === 'rejected') as PromiseRejectedResult | undefined
      if (bad) setError((bad.reason as Error).message)
    }).finally(() => setLoading(false))
  }, [])

  const items = useMemo(() => buildItems(progress, custom), [progress, custom])
  const queue = items.filter((i) => i.revise)
  const due = queue.filter((i) => isDue(i, today))
  const upcoming = queue.filter((i) => !isDue(i, today)).sort((a, b) => (a.nextRevision ?? '').localeCompare(b.nextRevision ?? ''))
  const candidates = items.filter((i) => i.solved && !i.revise)
  const historyOf = (i: DsaItem) => log.filter((l) => l.source === (i.source === 'custom' ? 'custom' : 'sheet') && l.ref_id === i.id)

  const applyLocal = (item: DsaItem, patch: ItemPatch) => {
    if (item.source === 'custom') setCustom((r) => patchCustomRows(r, item, patch))
    else setProgress((r) => patchProgressRows(r, item, patch, (id) => emptyProgress('dsa', id)))
  }
  async function commit(item: DsaItem, patch: ItemPatch) {
    const back = revertPatch(item, patch)
    applyLocal(item, patch)
    try { await persistItem(userId, item, patch) } catch (e) { applyLocal(item, back); throw e }
    return back
  }
  async function patch(item: DsaItem, p: ItemPatch, undoMsg?: string) {
    try {
      const back = await commit(item, p)
      if (undoMsg) toast(undoMsg, async () => { try { await commit({ ...item, ...p } as DsaItem, back) } catch (e) { setError((e as Error).message) } })
    } catch (e) { setError((e as Error).message) }
  }

  async function revised(item: DsaItem) {
    const n = item.revisionCount + 1
    const p: ItemPatch = { revisionCount: n, lastRevised: today, nextRevision: nextRevisionDate(today, n) }
    let entry: RevisionLog | null = null
    try {
      const back = await commit(item, p)
      try { entry = await logRevision(item.source === 'custom' ? 'custom' : 'sheet', item.id, today); setLog((l) => [entry!, ...l]) }
      catch { /* the revision itself is saved; only the history entry failed */ }
      toast(`Revised ✓ Next: ${p.nextRevision}`, async () => {
        try {
          await commit({ ...item, ...p } as DsaItem, back)
          if (entry) { await deleteLog(entry.id); setLog((l) => l.filter((x) => x.id !== entry!.id)) }
        } catch (e) { setError((e as Error).message) }
      })
    } catch (e) { setError((e as Error).message) }
  }

  const Card = ({ i }: { i: DsaItem }) => {
    const hist = historyOf(i)
    return (
      <li className="card-sm !p-3 space-y-2">
        <div>
          <div className="break-words font-medium">{i.title}</div>
          <div className="flex flex-wrap items-center gap-x-2 text-xs text-mist">
            <span>{PATTERN_BY_ID[i.pattern].name}</span>
            {i.difficulty && <span className={DIFF_CLASS[i.difficulty]}>{i.difficulty}</span>}
            <span>revised {i.revisionCount}×{i.lastRevised ? ` · last ${i.lastRevised}` : ''}</span>
          </div>
          {i.note && <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-sm text-mist">{i.note}</p>}
          {i.links[0] && <a href={i.links[0].url} target="_blank" rel="noopener noreferrer" className="text-sm text-teal underline">Open {i.links[0].label} ↗</a>}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <button onClick={() => revised(i)} className="rounded-lg bg-teal px-3 py-1.5 font-semibold text-deep">Revised ✓</button>
          <label className="flex items-center gap-1.5 text-mist">Next:
            <input type="date" value={i.nextRevision ?? ''} onChange={(e) => e.target.value && patch(i, { nextRevision: e.target.value })} className="field !w-auto !py-1" />
          </label>
          <button onClick={() => patch(i, { revise: false }, 'Removed from revision queue')} className="ml-auto text-mist hover:text-danger">Remove</button>
        </div>
        {hist.length > 0 && (
          <details className="text-xs text-mist">
            <summary className="cursor-pointer">Revision history ({hist.length})</summary>
            <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5">{hist.map((h) => <li key={h.id} className="tabular-nums">{h.revised_on}</li>)}</ul>
          </details>
        )}
      </li>
    )
  }

  return (
    <div className="space-y-5 border-t border-reef pt-6">
      <div>
        <h2 className="text-lg font-semibold">DSA problems</h2>
        <p className="text-sm text-mist">Problems you marked ★ in DSA Patterns. Same schedule: 1, 3, 7, 14, 30, then 60 days.</p>
      </div>
      {error && <ErrorNote message={error} />}
      {loading ? <p className="text-mist">Loading…</p> : (
        <>
          <div>
            <h3 className="mb-2 font-semibold">Due now <span className="text-teal">({due.length})</span></h3>
            {due.length === 0 ? <p className="text-sm text-mist">{queue.length === 0 ? 'No DSA problems in your queue yet. Tap ★ on a problem in DSA Patterns.' : 'Nothing due. 🎉'}</p>
              : <ul className="space-y-2">{due.map((i) => <Card key={i.key} i={i} />)}</ul>}
          </div>
          {upcoming.length > 0 && <div><h3 className="mb-2 font-semibold">Upcoming</h3><ul className="space-y-2">{upcoming.map((i) => <Card key={i.key} i={i} />)}</ul></div>}
          {candidates.length > 0 && (
            <div>
              <h3 className="mb-2 font-semibold">Solved, not in queue</h3>
              <ul className="space-y-2">
                {(all ? candidates : candidates.slice(0, 6)).map((i) => (
                  <li key={i.key} className="card-sm flex items-center gap-3 !px-3 !py-2.5">
                    <span className="min-w-0 flex-1 break-words">{i.title} <span className="text-xs text-mist">{PATTERN_BY_ID[i.pattern].name}</span></span>
                    <button onClick={() => patch(i, { revise: true, nextRevision: today }, 'Added to revision queue')} className="text-sm text-teal">Add to queue</button>
                  </li>
                ))}
              </ul>
              {candidates.length > 6 && <button className="mt-2 text-sm text-teal underline" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${candidates.length}`}</button>}
            </div>
          )}
        </>
      )}
    </div>
  )
}
