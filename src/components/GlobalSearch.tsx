import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { DSA_SHEET } from '../data/dsaSheet'
import { FULLSTACK_SHEET } from '../data/fullStackSheet'
import Modal from './Modal'
import EmptyState from './EmptyState'

export interface Target { tab: string; date?: string; sheet?: 'dsa' | 'fullstack'; query?: string }
interface Hit { key: string; icon: string; title: string; sub: string; target: Target }
interface Group { label: string; hits: Hit[] }

export default function GlobalSearch({ onClose, onGo }: { onClose: () => void; onGo: (t: Target) => void }) {
  const [q, setQ] = useState('')
  const [groups, setGroups] = useState<Group[]>([])
  const [busy, setBusy] = useState(false)
  const clean = q.replace(/[%,()*"\\]/g, ' ').replace(/\s+/g, ' ').trim()

  useEffect(() => {
    if (clean.length < 2) { setGroups([]); setBusy(false); return }
    let cancelled = false
    setBusy(true)
    const timer = setTimeout(async () => {
      const like = `%${clean}%`
      const [t, r, m, dp] = await Promise.allSettled([
        supabase.from('tasks').select('id,title,task_date,completed,archived').ilike('title', like).order('task_date', { ascending: false }).limit(8),
        supabase.from('roadmap_items').select('id,title,track,day_no').or(`title.ilike.${like},description.ilike.${like},notes.ilike.${like},important_points.ilike.${like}`).limit(8),
        supabase.from('mistakes').select('id,title,topic').or(`title.ilike.${like},topic.ilike.${like},reason.ilike.${like},correct_approach.ilike.${like}`).limit(8),
        supabase.from('dsa_problems').select('id,title,pattern').or(`title.ilike.${like},note.ilike.${like}`).limit(8),
      ])
      const rows = (x: PromiseSettledResult<{ data: unknown; error: unknown }>) =>
        (x.status === 'fulfilled' && !x.value.error ? (x.value.data as Record<string, string | boolean | number>[]) : []) ?? []
      const out: Group[] = []
      const tasks = rows(t).map((x): Hit => ({
        key: `t${x.id}`, icon: x.completed ? '✅' : '📋', title: String(x.title),
        sub: `${x.task_date}${x.archived ? ' · archived' : ''}`, target: { tab: x.archived ? 'archive' : 'day', date: String(x.task_date) },
      }))
      if (tasks.length) out.push({ label: 'Tasks', hits: tasks })
      const road = rows(r).map((x): Hit => ({ key: `r${x.id}`, icon: '🗺️', title: String(x.title), sub: `${x.track} · Day ${x.day_no}`, target: { tab: 'roadmap' } }))
      if (road.length) out.push({ label: 'Roadmap topics & notes', hits: road })
      const mist = rows(m).map((x): Hit => ({ key: `m${x.id}`, icon: '🐞', title: String(x.title), sub: String(x.topic || 'Mistake'), target: { tab: 'journal' } }))
      if (mist.length) out.push({ label: 'Mistakes', hits: mist })
      const mine = rows(dp).map((x): Hit => ({ key: `d${x.id}`, icon: '🧩', title: String(x.title), sub: `My DSA problem · ${String(x.pattern)}`, target: { tab: 'patterns', query: String(x.title) } }))
      if (mine.length) out.push({ label: 'My DSA problems', hits: mine })
      const lower = clean.toLowerCase()
      const prac: Hit[] = []
      for (const [sheet, data] of [['dsa', DSA_SHEET], ['fullstack', FULLSTACK_SHEET]] as const)
        for (const s of data) for (const p of s.problems)
          if (prac.length < 8 && (p.title.toLowerCase().includes(lower) || s.name.toLowerCase().includes(lower)))
            prac.push({ key: `p${p.id}`, icon: sheet === 'dsa' ? '💻' : '🧱', title: p.title, sub: `${sheet === 'dsa' ? 'DSA' : 'Full Stack'} · ${s.name}`, target: { tab: 'practice', sheet, query: p.title } })
      if (prac.length) out.push({ label: 'Practice problems', hits: prac })
      if (!cancelled) { setGroups(out); setBusy(false) }
    }, 250)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [clean])

  const go = (t: Target) => { onGo(t); onClose() }
  const first = groups[0]?.hits[0]

  return (
    <Modal title="Search" onClose={onClose}>
      <input data-autofocus type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search everything"
        onKeyDown={(e) => { if (e.key === 'Enter' && first) go(first.target) }}
        placeholder="Tasks, roadmap topics, notes, mistakes, problems…" className="field" />
      <div className="mt-3 space-y-4" aria-live="polite">
        {clean.length < 2 && <p className="text-sm text-mist">Type at least 2 letters. Tip: press <kbd className="kbd">/</kbd> anywhere to open search.</p>}
        {busy && <p className="text-sm text-mist">Searching…</p>}
        {!busy && clean.length >= 2 && groups.length === 0 && (
          <EmptyState icon="🔍" title="No matches" hint="Try fewer or different words. Search looks at task titles, roadmap topics and notes, mistakes and the practice sheets." />
        )}
        {groups.map((g) => (
          <div key={g.label}>
            <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-mist">{g.label}</h3>
            <ul className="space-y-1">
              {g.hits.map((h) => (
                <li key={h.key}>
                  <button onClick={() => go(h.target)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-tide">
                    <span aria-hidden>{h.icon}</span>
                    <span className="min-w-0 flex-1"><span className="block break-words">{h.title}</span><span className="block text-xs text-mist">{h.sub}</span></span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Modal>
  )
}
