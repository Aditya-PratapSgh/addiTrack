import { useEffect, useState } from 'react'
import type { Skill } from '../types'
import { supabase } from '../lib/supabase'
import { list, removeRow } from '../lib/db'
import ErrorNote from './ErrorNote'

type Track = Skill['track']
const LEVELS: Skill['level'][] = ['Beginner', 'Intermediate', 'Advanced']
const DEFAULTS: Record<Track, string[]> = {
  DSA: ['Arrays & Strings', 'Two Pointers', 'Sliding Window', 'Hashing', 'Binary Search', 'Stack & Queue', 'Linked List',
    'Recursion & Backtracking', 'Trees', 'Graphs', 'Heap / Priority Queue', 'Greedy', 'Dynamic Programming'],
  'Full Stack': ['HTML & CSS', 'JavaScript', 'TypeScript', 'React', 'Node & Express', 'REST APIs', 'SQL & PostgreSQL',
    'Authentication', 'Git & GitHub', 'Testing', 'Deployment'],
}

export default function Skills({ userId }: { userId: string }) {
  const [track, setTrack] = useState<Track>('DSA')
  const [rows, setRows] = useState<Skill[]>([])
  const [custom, setCustom] = useState('')
  const [error, setError] = useState('')

  useEffect(() => { list<Skill>('skills').then(setRows).catch((e) => setError(e.message)) }, [])

  const mine = rows.filter((r) => r.track === track)
  const levelOf = (name: string) => mine.find((r) => r.name === name)?.level
  const names = [...DEFAULTS[track], ...mine.map((r) => r.name).filter((n) => !DEFAULTS[track].includes(n))]

  async function setLevel(name: string, level: Skill['level']) {
    setError('')
    const { data, error } = await supabase.from('skills')
      .upsert({ user_id: userId, track, name, level }, { onConflict: 'user_id,track,name' }).select().single()
    if (error) return setError(error.message)
    setRows((prev) => [...prev.filter((r) => !(r.track === track && r.name === name)), data as Skill])
  }

  async function clear(name: string) {
    const row = mine.find((r) => r.name === name)
    if (!row) return
    try { await removeRow('skills', row.id); setRows((p) => p.filter((r) => r.id !== row.id)) }
    catch (e) { setError((e as Error).message) }
  }

  const count = (l: Skill['level']) => mine.filter((r) => r.level === l).length

  return (
    <section className="space-y-5">
      <div className="flex gap-1 rounded-xl bg-abyss border border-reef p-1">
        {(['DSA', 'Full Stack'] as Track[]).map((t) => (
          <button key={t} onClick={() => setTrack(t)}
            className={`flex-1 rounded-lg py-2 text-sm font-medium ${track === t ? 'bg-teal text-deep' : 'text-mist'}`}>{t}</button>
        ))}
      </div>

      <div className="grid grid-cols-4 gap-2 text-center">
        {LEVELS.map((l) => (
          <div key={l} className="rounded-xl bg-tide p-2"><div className="text-xl font-bold text-teal">{count(l)}</div><div className="text-[11px] text-mist">{l}</div></div>
        ))}
        <div className="rounded-xl bg-tide p-2"><div className="text-xl font-bold">{names.length - mine.length}</div><div className="text-[11px] text-mist">Not rated</div></div>
      </div>

      {error && <ErrorNote message={error} />}

      <ul className="space-y-2">
        {names.map((n) => {
          const lv = levelOf(n)
          return (
            <li key={n} className="rounded-xl bg-abyss border border-reef p-3">
              <div className="flex items-center justify-between">
                <span>{n}</span>
                {lv && <button onClick={() => clear(n)} className="text-xs text-mist hover:text-danger" aria-label={`Clear ${n}`}>clear</button>}
              </div>
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {LEVELS.map((l) => (
                  <button key={l} onClick={() => setLevel(n, l)} aria-pressed={lv === l}
                    className={`rounded-lg py-1.5 text-xs ${lv === l ? 'bg-teal text-deep font-semibold' : 'bg-tide text-mist'}`}>{l}</button>
                ))}
              </div>
            </li>
          )
        })}
      </ul>

      <form onSubmit={(e) => { e.preventDefault(); const n = custom.trim(); if (n) { setLevel(n, 'Beginner'); setCustom('') } }} className="flex gap-2">
        <input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder={`Add your own ${track} skill`} maxLength={60} className="field" />
        <button className="rounded-lg bg-teal px-4 font-semibold text-deep">Add</button>
      </form>
    </section>
  )
}
