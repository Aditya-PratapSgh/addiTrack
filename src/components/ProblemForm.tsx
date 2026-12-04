import { useState } from 'react'
import Modal from './Modal'
import ErrorNote from './ErrorNote'
import { PATTERNS, type PatternId } from '../data/dsaPatterns'
import { PATTERN_BY_ID, detectPlatform, safeHttpUrl, type Difficulty, type DsaItem, type Platform } from '../lib/dsa'
import { todayYMD } from '../lib/dates'

export interface FormValues {
  title: string; url: string; platform: Platform; pattern: PatternId; difficulty: Difficulty | ''
  note: string; solved: boolean; solvedOn: string | null; revise: boolean
}

interface Props {
  item?: DsaItem; defaultPattern?: PatternId
  onSave: (v: FormValues) => Promise<void>; onDelete?: () => void; onClose: () => void
}

// Add your own problem, or edit the notes/difficulty/status of any problem.
export default function ProblemForm({ item, defaultPattern, onSave, onDelete, onClose }: Props) {
  const locked = !!item && item.source !== 'custom' // library problems: title, link and pattern stay fixed
  const [v, setV] = useState<FormValues>({
    title: item?.title ?? '', url: item?.links[0]?.url ?? '', platform: item?.platform ?? 'LeetCode',
    pattern: item?.pattern ?? defaultPattern ?? 'arrays', difficulty: item ? (item.difficulty ?? '') : 'Medium',
    note: item?.note ?? '', solved: item?.solved ?? false, solvedOn: item?.solvedOn ?? null, revise: item?.revise ?? false,
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = <K extends keyof FormValues>(k: K, val: FormValues[K]) => setV((p) => ({ ...p, [k]: val }))

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!v.title.trim()) return setError('Please enter a title.')
    if (v.url.trim() && !safeHttpUrl(v.url)) return setError('The link must start with http:// or https://')
    if (!item && !v.difficulty) return setError('Please choose a difficulty.')
    setBusy(true); setError('')
    try { await onSave({ ...v, title: v.title.trim(), url: v.url.trim(), solvedOn: v.solved ? (v.solvedOn ?? todayYMD()) : null }) }
    catch (err) { setError((err as Error).message); setBusy(false) }
  }

  return (
    <Modal title={item ? (locked ? 'Problem details' : 'Edit problem') : 'Add a problem'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        {locked ? (
          <div>
            <div className="font-medium break-words">{item!.title}</div>
            <div className="text-xs text-mist">{PATTERN_BY_ID[item!.pattern].name} · from the {item!.source === 'sheet' ? 'DSA sheet' : 'starter list'}</div>
          </div>
        ) : (
          <>
            <label className="block text-sm text-mist">Title
              <input data-autofocus value={v.title} onChange={(e) => set('title', e.target.value)} maxLength={200} className="field mt-1" placeholder="e.g. Two Sum" />
            </label>
            <label className="block text-sm text-mist">Link (LeetCode, GeeksforGeeks, Codeforces…)
              <input type="url" value={v.url} onChange={(e) => setV((p) => ({ ...p, url: e.target.value, platform: e.target.value ? detectPlatform(e.target.value) : p.platform }))}
                className="field mt-1" placeholder="https://leetcode.com/problems/two-sum/" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm text-mist">Platform
                <select value={v.platform} onChange={(e) => set('platform', e.target.value as Platform)} className="field mt-1">
                  {['LeetCode', 'GeeksforGeeks', 'Codeforces', 'Other'].map((p) => <option key={p}>{p}</option>)}
                </select>
              </label>
              <label className="block text-sm text-mist">Pattern
                <select value={v.pattern} onChange={(e) => set('pattern', e.target.value as PatternId)} className="field mt-1">
                  {PATTERNS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
            </div>
          </>
        )}

        <label className="block text-sm text-mist">Difficulty{locked && !item!.difficulty ? ' (not rated in the sheet, you can rate it)' : ''}
          <select value={v.difficulty} onChange={(e) => set('difficulty', e.target.value as Difficulty | '')} className="field mt-1">
            {!item && null}{item && !item.difficulty && <option value="">Unrated</option>}
            <option>Easy</option><option>Medium</option><option>Hard</option>
          </select>
        </label>

        <label className="block text-sm text-mist">Approach &amp; notes
          <textarea value={v.note} onChange={(e) => set('note', e.target.value)} rows={5} maxLength={5000} className="field mt-1"
            placeholder="Idea, pattern used, time and space complexity, what went wrong…" />
        </label>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={v.solved} onChange={(e) => setV((p) => ({ ...p, solved: e.target.checked, solvedOn: e.target.checked ? (p.solvedOn ?? todayYMD()) : null }))} className="accent-teal" /> Solved</label>
          {v.solved && (
            <label className="flex items-center gap-2 text-mist">Date solved
              <input type="date" value={v.solvedOn ?? todayYMD()} max={todayYMD()} onChange={(e) => e.target.value && set('solvedOn', e.target.value)} className="field !w-auto !py-1" />
            </label>
          )}
          <label className="flex items-center gap-2"><input type="checkbox" checked={v.revise} onChange={(e) => set('revise', e.target.checked)} className="accent-teal" /> Add to revision queue</label>
        </div>

        {error && <ErrorNote message={error} />}
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : item ? 'Save changes' : 'Add problem'}</button>
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          {onDelete && <button type="button" className="ml-auto text-sm text-mist hover:text-danger" onClick={onDelete}>Delete problem</button>}
        </div>
      </form>
    </Modal>
  )
}
