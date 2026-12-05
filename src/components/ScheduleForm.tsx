import { useState } from 'react'
import Modal from './Modal'
import ErrorNote from './ErrorNote'
import type { ScheduleItem } from '../types'
import { DAY_FULL, DAY_NAMES, DAY_ORDER, EVERY_DAY, WEEKDAYS, WEEKEND, hhmm, toMin, type ScheduleInput } from '../lib/schedule'

interface Props {
  kind: 'activity' | 'habit'
  item?: ScheduleItem
  defaultDays?: number[]
  onSave: (v: ScheduleInput) => Promise<void>
  onClose: () => void
}

// Add or edit a timetable activity, or a habit (a repeating item whose time is optional).
export default function ScheduleForm({ kind, item, defaultDays, onSave, onClose }: Props) {
  const [title, setTitle] = useState(item?.title ?? '')
  const [days, setDays] = useState<number[]>(item?.days ?? defaultDays ?? (kind === 'habit' ? EVERY_DAY : WEEKDAYS))
  const [start, setStart] = useState(hhmm(item?.start_time))
  const [end, setEnd] = useState(hhmm(item?.end_time))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const isHabit = kind === 'habit'
  const toggle = (d: number) => setDays((p) => (p.includes(d) ? p.filter((x) => x !== d) : [...p, d]))
  const same = (a: number[]) => a.length === days.length && a.every((x) => days.includes(x))

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return setError('Please enter a name.')
    if (days.length === 0) return setError('Pick at least one day.')
    if (!isHabit && (!start || !end)) return setError('Please set a start and an end time.')
    if (end && !start) return setError('Add a start time too.')
    if (start && end && (toMin(end) ?? 0) <= (toMin(start) ?? 0)) return setError('The end time must be after the start time.')
    setBusy(true); setError('')
    try { await onSave({ kind, title: title.trim(), start_time: start || null, end_time: end || null, days: [...days].sort() }) }
    catch (err) { setError((err as Error).message); setBusy(false) }
  }

  return (
    <Modal title={`${item ? 'Edit' : 'Add'} ${isHabit ? 'habit' : 'activity'}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm text-mist">{isHabit ? 'Habit' : 'Activity'}
          <input data-autofocus value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className="field mt-1"
            placeholder={isHabit ? 'e.g. Read 20 pages' : 'e.g. Maths class'} />
        </label>

        <div>
          <p className="mb-1.5 text-sm text-mist">Repeats on</p>
          <div className="mb-2 flex flex-wrap gap-2">
            {([['Every day', EVERY_DAY], ['Weekdays', WEEKDAYS], ['Weekends', WEEKEND]] as [string, number[]][]).map(([l, d]) => (
              <button type="button" key={l} onClick={() => setDays(d)} aria-pressed={same(d)} className={`chip ${same(d) ? 'active' : ''}`}>{l}</button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Days of the week">
            {DAY_ORDER.map((d) => (
              <button type="button" key={d} onClick={() => toggle(d)} aria-pressed={days.includes(d)} aria-label={DAY_FULL[d]}
                className={`chip !min-w-[3rem] justify-center ${days.includes(d) ? 'active' : ''}`}>{DAY_NAMES[d]}</button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm text-mist">{isHabit ? 'Start (optional)' : 'Start time'}
            <input type="time" value={start} onChange={(e) => setStart(e.target.value)} className="field mt-1" />
          </label>
          <label className="block text-sm text-mist">{isHabit ? 'End (optional)' : 'End time'}
            <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} className="field mt-1" />
          </label>
        </div>

        {error && <ErrorNote message={error} />}
        <div className="flex gap-2">
          <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : item ? 'Save changes' : `Add ${isHabit ? 'habit' : 'activity'}`}</button>
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </Modal>
  )
}
