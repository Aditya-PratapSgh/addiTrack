import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

// [table, column] pairs the app needs. A missing one means a schema file was not run.
const NEEDED: [string, string][] = [
  ['tasks', 'postponed_count'], ['profiles', 'accent'], ['roadmap_items', 'position'], ['focus_sessions', 'id'],
  ['mistakes', 'id'], ['skills', 'id'], ['projects', 'id'], ['project_steps', 'id'],
  ['resources', 'id'], ['mock_rounds', 'id'], ['study_groups', 'id'],
]

export default function SetupCheck() {
  const [missing, setMissing] = useState<string[]>([])
  const [busy, setBusy] = useState(false)

  const check = useCallback(async () => {
    setBusy(true)
    const res = await Promise.all(NEEDED.map(async ([t, c]) => {
      const { error } = await supabase.from(t).select(c).limit(1)
      return error ? `${t}.${c}` : ''
    }))
    setMissing(res.filter(Boolean)); setBusy(false)
  }, [])
  useEffect(() => { check() }, [check])

  if (missing.length === 0) return null
  return (
    <div className="mb-5 rounded-2xl border border-warn/50 bg-warn/10 p-4 text-sm" role="alert">
      <div className="font-semibold text-warn">⚠️ Database setup adhura hai, isiliye kuch features click par kaam nahi karte</div>
      <p className="mt-1 text-mist">Supabase → SQL Editor → New query me <code className="text-teal">supabase/ALL_IN_ONE.sql</code> ka poora code paste karke <b>Run</b> dabao. Phir yaha "Dobara check karo" dabao.</p>
      <p className="mt-1 text-xs text-mist break-words">Missing: {missing.join(', ')}</p>
      <button className="btn-ghost mt-3" disabled={busy} onClick={check}>{busy ? 'Check ho raha hai…' : 'Dobara check karo'}</button>
    </div>
  )
}
