import { useCallback, useEffect, useState } from 'react'
import { supabase, supabaseUrl } from '../lib/supabase'
import setupSql from '../../supabase/ALL_IN_ONE.sql?raw'

// [table, column] pairs the app needs. A missing one means a schema file was not run.
const NEEDED: [string, string][] = [
  ['tasks', 'postponed_count'], ['profiles', 'accent'], ['roadmap_items', 'position'], ['focus_sessions', 'id'],
  ['mistakes', 'id'], ['skills', 'id'], ['projects', 'id'], ['project_steps', 'id'],
  ['resources', 'id'], ['mock_rounds', 'id'], ['study_groups', 'id'],
  ['tasks', 'archived'], ['profiles', 'onboarded'], ['task_templates', 'id'], ['sheet_progress', 'problem_id'],
  ['schedule_items', 'id'], ['schedule_log', 'item_id'], ['schedule_items', 'category,start_date,end_date'], ['schedule_log', 'status'], ['tasks', 'priority,due_time'],
  ['dsa_problems', 'id'], ['revision_log', 'id'], ['sheet_progress', 'difficulty,revision_count,next_revision,last_revised'],
]

const projectRef = (() => { try { return new URL(supabaseUrl).hostname.split('.')[0] } catch { return '' } })()
const editorUrl = projectRef ? `https://supabase.com/dashboard/project/${projectRef}/sql/new` : 'https://supabase.com/dashboard'

export default function SetupCheck() {
  const [missing, setMissing] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState<'' | 'ok' | 'fail'>('')

  const check = useCallback(async () => {
    setBusy(true)
    const res = await Promise.all(NEEDED.map(async ([t, c]) => {
      const { error } = await supabase.from(t).select(c).limit(1)
      return error ? `${t}.${c}` : ''
    }))
    setMissing(res.filter(Boolean)); setBusy(false)
  }, [])

  useEffect(() => {
    check()
    window.addEventListener('focus', check) // re-check automatically when you come back from Supabase
    return () => window.removeEventListener('focus', check)
  }, [check])

  async function copy() {
    try { await navigator.clipboard.writeText(setupSql); setCopied('ok') } catch { setCopied('fail') }
  }

  if (missing.length === 0) return null
  return (
    <div className="mb-5 rounded-2xl border border-warn/50 bg-warn/10 p-4 text-sm" role="alert">
      <div className="font-semibold text-warn">⚠️ One-time database setup needed</div>
      <p className="mt-1 text-mist">Some features need tables that do not exist in your Supabase project yet. This takes about one minute:</p>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-mist">
        <li>Click <b>Copy setup SQL</b>.</li>
        <li>Click <b>Open Supabase SQL Editor</b>, paste the SQL there, then press <b>Run</b>.</li>
        <li>Come back to this tab. It re-checks automatically.</li>
      </ol>
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="btn-primary !py-2 !text-sm" onClick={copy}>{copied === 'ok' ? 'Copied ✓' : 'Copy setup SQL'}</button>
        <a className="btn-ghost" href={editorUrl} target="_blank" rel="noopener noreferrer">Open Supabase SQL Editor ↗</a>
        <button className="btn-ghost" disabled={busy} onClick={check}>{busy ? 'Checking…' : 'Check again'}</button>
      </div>
      {copied === 'fail' && <p className="mt-2 text-xs text-danger">Copy was blocked by the browser. Open the file supabase/ALL_IN_ONE.sql and copy it manually.</p>}
      <p className="mt-2 text-xs text-mist break-words">Missing: {missing.join(', ')}</p>
    </div>
  )
}
