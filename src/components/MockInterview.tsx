import { useEffect, useRef, useState } from 'react'
import type { MockRound, RoadmapItem } from '../types'
import { fetchItems } from '../lib/roadmap'
import { insert, list } from '../lib/db'
import ErrorNote from './ErrorNote'

const CHECKS = ['Clarified the problem and constraints', 'Explained a brute-force approach', 'Optimized it and explained why',
  'Stated time and space complexity', 'Tested edge cases', 'Communicated clearly while solving']
interface Q { title: string; description: string; url: string }
type Verdict = 'solved' | 'partial' | 'unsolved'
interface Result { q: Q; verdict: Verdict; checks: boolean[]; seconds: number }
const fmt = (s: number) => `${String(Math.floor(Math.abs(s) / 60)).padStart(2, '0')}:${String(Math.abs(s) % 60).padStart(2, '0')}`

export default function MockInterview() {
  const [phase, setPhase] = useState<'setup' | 'run' | 'review'>('setup')
  const [source, setSource] = useState<'roadmap' | 'custom'>('roadmap')
  const [dsa, setDsa] = useState<RoadmapItem[]>([])
  const [custom, setCustom] = useState('')
  const [count, setCount] = useState(5)
  const [limit, setLimit] = useState(20)
  const [qs, setQs] = useState<Q[]>([])
  const [idx, setIdx] = useState(0)
  const [now, setNow] = useState(Date.now())
  const [results, setResults] = useState<Result[]>([])
  const [history, setHistory] = useState<MockRound[]>([])
  const [error, setError] = useState('')
  const qStart = useRef(0)
  const spent = useRef<number[]>([])

  useEffect(() => {
    fetchItems('DSA').then(setDsa).catch((e) => setError(e.message))
    list<MockRound>('mock_rounds', 'created_at', false).then(setHistory).catch((e) => setError(e.message))
  }, [])
  useEffect(() => {
    if (phase !== 'run') return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [phase])

  function start() {
    setError('')
    const pool: Q[] = source === 'roadmap'
      ? [...dsa].sort(() => Math.random() - 0.5).map((i) => ({ title: i.title, description: i.description, url: /^https?:\/\//i.test(i.resource_url) ? i.resource_url : '' }))
      : custom.split('\n').map((l) => l.trim()).filter(Boolean).map((title) => ({ title: title.slice(0, 200), description: '', url: '' }))
    const chosen = pool.slice(0, count)
    if (chosen.length === 0) return setError(source === 'roadmap' ? 'Add some DSA topics in the Roadmap tab first, or use your own list.' : 'Type at least one question.')
    spent.current = []; setQs(chosen); setIdx(0); qStart.current = Date.now(); setNow(Date.now()); setPhase('run')
  }

  function next() {
    spent.current.push(Math.round((Date.now() - qStart.current) / 1000))
    if (idx + 1 >= qs.length) {
      setResults(qs.map((q, i) => ({ q, verdict: 'unsolved', checks: CHECKS.map(() => false), seconds: spent.current[i] })))
      setPhase('review')
    } else { setIdx(idx + 1); qStart.current = Date.now(); setNow(Date.now()) }
  }

  const setR = (i: number, p: Partial<Result>) => setResults((r) => r.map((x, k) => (k === i ? { ...x, ...p } : x)))

  async function save() {
    try {
      const row = await insert<MockRound>('mock_rounds', {
        total: results.length, solved: results.filter((r) => r.verdict === 'solved').length,
        minutes: Math.max(1, Math.round(results.reduce((a, r) => a + r.seconds, 0) / 60)),
        details: results.map((r) => ({ title: r.q.title, verdict: r.verdict, seconds: r.seconds, checks: r.checks.filter(Boolean).length })),
      })
      setHistory((h) => [row, ...h]); setPhase('setup')
    } catch (e) { setError((e as Error).message) }
  }

  const remaining = limit * 60 - Math.round((now - qStart.current) / 1000)

  if (phase === 'run') {
    const q = qs[idx]
    return (
      <section className="space-y-5 text-center">
        <p className="text-sm text-mist">Question {idx + 1} of {qs.length}</p>
        <div className={`text-6xl font-bold tabular-nums ${remaining < 0 ? 'text-danger' : 'text-teal'}`}>{remaining < 0 ? '+' : ''}{fmt(remaining)}</div>
        <div className="rounded-2xl bg-abyss border border-reef p-5 space-y-2">
          <p className="text-xs uppercase tracking-widest text-mist">Interview question</p>
          <h2 className="text-xl font-semibold break-words">Explain your approach, then solve: {q.title}</h2>
          {q.description && <p className="text-sm text-mist whitespace-pre-wrap">{q.description}</p>}
          {q.url && <a href={q.url} target="_blank" rel="noopener noreferrer" className="text-sm text-teal underline">Open resource ↗</a>}
        </div>
        <button onClick={next} className="rounded-xl bg-teal px-8 py-3 font-semibold text-deep">{idx + 1 >= qs.length ? 'Finish round' : 'Next question'}</button>
      </section>
    )
  }

  if (phase === 'review') {
    return (
      <section className="space-y-4">
        <h3 className="font-semibold">Self-review</h3>
        {results.map((r, i) => (
          <div key={i} className="rounded-xl bg-abyss border border-reef p-3 space-y-2">
            <div className="flex justify-between gap-2"><span className="break-words">{r.q.title}</span><span className="shrink-0 text-xs text-mist">{fmt(r.seconds)}</span></div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['solved', 'partial', 'unsolved'] as Verdict[]).map((v) => (
                <button key={v} onClick={() => setR(i, { verdict: v })} aria-pressed={r.verdict === v}
                  className={`rounded-lg py-1.5 text-xs capitalize ${r.verdict === v ? 'bg-teal text-deep font-semibold' : 'bg-tide text-mist'}`}>{v}</button>
              ))}
            </div>
            {CHECKS.map((c, k) => (
              <label key={c} className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={r.checks[k]} onChange={() => setR(i, { checks: r.checks.map((x, j) => (j === k ? !x : x)) })} className="accent-teal" /> {c}
              </label>
            ))}
          </div>
        ))}
        {error && <ErrorNote message={error} />}
        <button onClick={save} className="w-full rounded-lg bg-teal py-2.5 font-semibold text-deep">Save round</button>
      </section>
    )
  }

  return (
    <section className="space-y-5">
      <div className="rounded-2xl bg-abyss border border-reef p-4 space-y-3 text-sm">
        <h3 className="font-semibold">New mock round</h3>
        <div className="flex gap-2">
          {(['roadmap', 'custom'] as const).map((s) => (
            <button key={s} onClick={() => setSource(s)} className={`rounded-lg border px-3 py-1.5 ${source === s ? 'border-teal text-teal' : 'border-reef text-mist'}`}>
              {s === 'roadmap' ? `My DSA roadmap (${dsa.length})` : 'My own list'}
            </button>
          ))}
        </div>
        {source === 'custom' && <textarea value={custom} onChange={(e) => setCustom(e.target.value)} rows={4} placeholder="One question per line" className="field" />}
        <div className="grid grid-cols-2 gap-3">
          <label className="text-mist">Questions
            <select value={count} onChange={(e) => setCount(+e.target.value)} className="field mt-1">{[3, 5, 8].map((n) => <option key={n}>{n}</option>)}</select></label>
          <label className="text-mist">Minutes per question
            <select value={limit} onChange={(e) => setLimit(+e.target.value)} className="field mt-1">{[15, 20, 30, 45].map((n) => <option key={n}>{n}</option>)}</select></label>
        </div>
        {error && <p className="text-danger" role="alert">{error}</p>}
        <button onClick={start} className="w-full rounded-lg bg-teal py-2.5 font-semibold text-deep">Start round</button>
      </div>
      <div>
        <h3 className="mb-2 font-semibold">Past rounds</h3>
        {history.length === 0 ? <p className="text-sm text-mist">No rounds yet.</p> : (
          <ul className="space-y-1.5 text-sm">
            {history.slice(0, 8).map((h) => (
              <li key={h.id} className="flex justify-between rounded-lg bg-abyss border border-reef px-3 py-2">
                <span>{new Date(h.created_at).toLocaleDateString()}</span>
                <span className="text-mist">{h.solved}/{h.total} solved · {h.minutes} min</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
