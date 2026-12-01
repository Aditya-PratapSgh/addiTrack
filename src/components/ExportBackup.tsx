import { useState } from 'react'
import { download, fetchAll, toCSV } from '../lib/export'
import { todayYMD } from '../lib/dates'

export default function ExportBackup() {
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  async function run(kind: 'json' | 'tasks' | 'roadmap') {
    setBusy(true); setMsg('')
    try {
      const day = todayYMD()
      const tasks = await fetchAll<object>('tasks', 'task_date')
      const roadmap = await fetchAll<object>('roadmap_items', 'created_at')
      if (kind === 'tasks') {
        download(`additrack-tasks-${day}.csv`, toCSV(tasks, ['task_date', 'title', 'completed', 'created_at']), 'text/csv')
      } else if (kind === 'roadmap') {
        download(`additrack-roadmap-${day}.csv`, toCSV(roadmap, ['track', 'day_no', 'title', 'description', 'difficulty', 'resource_url',
          'completed', 'needs_revision', 'revision_count', 'next_revision', 'notes', 'important_points']), 'text/csv')
      } else {
        const focus_sessions = await fetchAll<object>('focus_sessions', 'completed_at').catch(() => [] as object[])
        download(`additrack-backup-${day}.json`,
          JSON.stringify({ exported_at: new Date().toISOString(), tasks, roadmap_items: roadmap, focus_sessions }, null, 2), 'application/json')
      }
      setMsg('Download started ✓')
    } catch (e) { setMsg((e as Error).message) }
    setBusy(false)
  }

  const btn = 'rounded-lg border border-reef px-3 py-2 text-sm hover:border-teal disabled:opacity-50'
  return (
    <div className="rounded-2xl bg-abyss border border-reef p-4 space-y-3">
      <h3 className="font-semibold">Export &amp; backup</h3>
      <div className="flex flex-wrap gap-2">
        <button disabled={busy} onClick={() => run('json')} className={btn}>Everything (JSON)</button>
        <button disabled={busy} onClick={() => run('tasks')} className={btn}>Tasks (CSV)</button>
        <button disabled={busy} onClick={() => run('roadmap')} className={btn}>Roadmap &amp; notes (CSV)</button>
      </div>
      {msg && <p className="text-sm text-teal" role="status">{msg}</p>}
    </div>
  )
}
