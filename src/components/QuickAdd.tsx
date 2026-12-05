import { useEffect, useState } from 'react'
import type { Priority, TaskTemplate } from '../types'
import { addTask, deleteTask } from '../lib/tasks'
import { insert, list, removeRow } from '../lib/db'
import { shiftDay, todayYMD } from '../lib/dates'
import Modal from './Modal'
import ErrorNote from './ErrorNote'
import { useToast } from './Toast'

const BUILTIN = ['Solve 2 DSA problems', 'Solve 1 DSA problem', 'Build one project feature', 'Revise yesterday’s notes',
  'Read docs for 30 minutes', 'Do one mock interview round', 'Review one mistake from the journal', 'Watch one tutorial and take notes']

export default function QuickAdd({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
  const toast = useToast()
  const today = todayYMD()
  const [title, setTitle] = useState('')
  const [when, setWhen] = useState<'today' | 'tomorrow' | 'pick'>('today')
  const [picked, setPicked] = useState(today)
  const [priority, setPriority] = useState<Priority>('medium')
  const [dueTime, setDueTime] = useState('')
  const [mine, setMine] = useState<TaskTemplate[]>([])
  const [tplOk, setTplOk] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { list<TaskTemplate>('task_templates').then(setMine).catch(() => setTplOk(false)) }, [])
  const date = when === 'today' ? today : when === 'tomorrow' ? shiftDay(today, 1) : picked

  async function add(keepOpen: boolean) {
    const t = title.trim()
    if (!t || busy) return
    setBusy(true); setError('')
    try {
      const created = await addTask(t, date, { priority, due_time: dueTime || null })
      onAdded()
      toast(`Added to ${when === 'pick' ? date : when}`, async () => { await deleteTask(created.id); onAdded() })
      setTitle(''); setPriority('medium'); setDueTime('')
      if (!keepOpen) onClose()
    } catch (e) { setError((e as Error).message) }
    setBusy(false)
  }
  async function saveTemplate() {
    const t = title.trim()
    if (!t) return
    try { const row = await insert<TaskTemplate>('task_templates', { title: t }); setMine((p) => [...p, row]) }
    catch (e) { setError((e as Error).message) }
  }
  async function dropTemplate(t: TaskTemplate) {
    try { await removeRow('task_templates', t.id); setMine((p) => p.filter((x) => x.id !== t.id)) } catch (e) { setError((e as Error).message) }
  }

  return (
    <Modal title="Quick add" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); add(false) }} className="space-y-3">
        <input data-autofocus value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} aria-label="Task title"
          placeholder="What do you want to do?" className="field" />
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Date">
          {(['today', 'tomorrow', 'pick'] as const).map((w) => (
            <button type="button" key={w} onClick={() => setWhen(w)} aria-pressed={when === w} className={`chip ${when === w ? 'active' : ''}`}>
              {w === 'pick' ? 'Pick a date' : w[0].toUpperCase() + w.slice(1)}
            </button>
          ))}
          {when === 'pick' && <input type="date" value={picked} onChange={(e) => e.target.value && setPicked(e.target.value)} aria-label="Pick a date" className="field !w-auto" />}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-mist" id="qa-pri">Priority</span>
          <div className="flex gap-2" role="group" aria-labelledby="qa-pri">
            {(['low', 'medium', 'high'] as const).map((p) => (
              <button type="button" key={p} onClick={() => setPriority(p)} aria-pressed={priority === p} className={`chip capitalize ${priority === p ? 'active' : ''}`}>{p}</button>
            ))}
          </div>
          <label className="ml-auto flex items-center gap-2 text-sm text-mist">Due time
            <input type="time" value={dueTime} onChange={(e) => setDueTime(e.target.value)} className="field !w-auto !py-1" />
          </label>
        </div>

        <div>
          <p className="mb-1.5 text-xs text-mist">Templates (tap to fill)</p>
          <div className="flex flex-wrap gap-2">
            {BUILTIN.map((t) => <button type="button" key={t} onClick={() => setTitle(t)} className="chip">{t}</button>)}
            {mine.map((t) => (
              <span key={t.id} className="chip !pr-1.5 inline-flex items-center gap-1">
                <button type="button" onClick={() => setTitle(t.title)}>★ {t.title}</button>
                <button type="button" onClick={() => dropTemplate(t)} aria-label={`Delete template ${t.title}`} className="px-1 text-mist hover:text-danger">✕</button>
              </span>
            ))}
          </div>
          {tplOk && <button type="button" onClick={saveTemplate} disabled={!title.trim()} className="mt-2 text-sm text-teal underline disabled:opacity-40">★ Save this as my template</button>}
        </div>

        {error && <ErrorNote message={error} />}
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" disabled={!title.trim() || busy}>{busy ? 'Adding…' : 'Add task'}</button>
          <button type="button" className="btn-ghost" disabled={!title.trim() || busy} onClick={() => add(true)}>Add &amp; add another</button>
        </div>
        <p className="text-xs text-mist">Shortcuts: <kbd className="kbd">n</kbd> quick add · <kbd className="kbd">/</kbd> search · <kbd className="kbd">Esc</kbd> close</p>
      </form>
    </Modal>
  )
}
