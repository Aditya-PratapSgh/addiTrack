import { useState } from 'react'
import Modal from './Modal'
import ErrorNote from './ErrorNote'
import MiniDatePicker from './MiniDatePicker'
import type { ScheduleItem } from '../types'
import { parseYMD, prettyDate, toYMD } from '../lib/dates'
import { CATEGORIES, DAY_FULL, DAY_NAMES, DAY_ORDER, EVERY_DAY, WEEKDAYS, WEEKEND, effectiveStart, hhmm, isOneOff, toMin, type ScheduleInput } from '../lib/schedule'

export type RepeatMode = 'once' | 'dates' | 'daily' | 'weekly' | 'custom'
export interface FormResult { mode: RepeatMode; input: ScheduleInput; dates: string[] }

interface Props {
  date: string                       // the date selected in the calendar
  item?: ScheduleItem                // editing
  lockRepeat?: boolean               // edit one date only (or a one-time item): hide the repeat options
  onSave: (r: FormResult) => Promise<void>
  onClose: () => void
}

let lastCategory = 'study' // remembered for the next quick add
const addHour = (t: string) => { const m = Math.min((toMin(t) ?? 0) + 60, 23 * 60 + 59); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` }

export default function TimetableEventForm({ date, item, lockRepeat, onSave, onClose }: Props) {
  const editing = !!item
  const initMode: RepeatMode = !item ? 'once' : isOneOff(item) || lockRepeat ? 'once' : item.days.length === 7 ? 'daily' : item.days.length === 1 ? 'weekly' : 'custom'
  const [title, setTitle] = useState(item?.title ?? '')
  const [category, setCategory] = useState(item?.category ?? lastCategory)
  const [anyTime, setAnyTime] = useState(item ? item.kind === 'habit' : false)
  const [start, setStart] = useState(item ? hhmm(item.start_time) : '09:00')
  const [end, setEnd] = useState(item ? hhmm(item.end_time) : '10:00')
  const [mode, setMode] = useState<RepeatMode>(initMode)
  const [dates, setDates] = useState<string[]>([date])
  const [days, setDays] = useState<number[]>(item && !isOneOff(item) ? item.days : WEEKDAYS)
  const [startDate, setStartDate] = useState(item && !isOneOff(item) ? effectiveStart(item) : date)
  const [endDate, setEndDate] = useState(item?.end_date && !isOneOff(item) ? item.end_date : '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const toggleDay = (d: number) => setDays((p) => (p.includes(d) ? p.filter((x) => x !== d) : [...p, d]))
  const sameDays = (a: number[]) => a.length === days.length && a.every((x) => days.includes(x))
  const endOfMonth = toYMD(new Date(parseYMD(startDate).getFullYear(), parseYMD(startDate).getMonth() + 1, 0))
  const onStart = (v: string) => { setStart(v); if (v && (!end || (toMin(end) ?? 0) <= (toMin(v) ?? 0))) setEnd(addHour(v)) }

  const modes: [RepeatMode, string][] = editing
    ? (isOneOff(item!) || lockRepeat ? [] : [['daily', 'Daily'], ['weekly', 'Weekly'], ['custom', 'Selected days']])
    : [['once', 'One date'], ['dates', 'Multiple dates'], ['daily', 'Daily'], ['weekly', 'Weekly'], ['custom', 'Selected days']]

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const t = title.trim()
    if (!t) return setError('Please enter a title.')
    if (!anyTime) {
      if (!start || !end) return setError('Please set a start and an end time.')
      if ((toMin(end) ?? 0) <= (toMin(start) ?? 0)) return setError('The end time must be after the start time.')
    }
    let chosen: string[] = []
    let d: number[] = []
    let sd: string | null = null, ed: string | null = null
    if (mode === 'dates') { chosen = dates; if (!chosen.length) return setError('Pick at least one date.') }
    else if (mode === 'once') { chosen = [editing ? (item!.start_date ?? date) : date]; if (editing && !isOneOff(item!) && lockRepeat) chosen = [date] }
    else {
      sd = startDate
      d = mode === 'daily' ? EVERY_DAY : mode === 'weekly' ? [parseYMD(startDate).getDay()] : days
      if (!d.length) return setError('Pick at least one weekday.')
      if (endDate && endDate < startDate) return setError('The end date must be on or after the start date.')
      ed = endDate || null
    }
    const input: ScheduleInput = {
      kind: anyTime ? 'habit' : 'activity', title: t, category,
      start_time: anyTime ? null : start, end_time: anyTime ? null : end,
      days: [...d].sort(), start_date: sd, end_date: ed,
    }
    lastCategory = category
    setBusy(true); setError('')
    try { await onSave({ mode, input, dates: chosen }) } catch (err) { setError((err as Error).message); setBusy(false) }
  }

  return (
    <Modal title={editing ? (lockRepeat && !isOneOff(item!) ? 'Edit this date only' : 'Edit activity') : 'Add activity'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm text-mist">Title
          <input data-autofocus value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className="field mt-1" placeholder="e.g. Maths class, Gym, Revise DSA" />
        </label>

        <div>
          <p className="mb-1.5 text-sm text-mist">Category</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Category">
            {CATEGORIES.map((c) => (
              <button type="button" key={c.id} onClick={() => setCategory(c.id)} aria-pressed={category === c.id} className={`chip ${category === c.id ? 'active' : ''}`}>
                <span aria-hidden className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: c.color }} />{c.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm text-mist">Start time
              <input type="time" value={start} disabled={anyTime} onChange={(e) => onStart(e.target.value)} className="field mt-1 disabled:opacity-40" />
            </label>
            <label className="block text-sm text-mist">End time
              <input type="time" value={end} disabled={anyTime} onChange={(e) => setEnd(e.target.value)} className="field mt-1 disabled:opacity-40" />
            </label>
          </div>
          <label className="mt-2 flex items-center gap-2 text-sm text-mist">
            <input type="checkbox" checked={anyTime} onChange={(e) => setAnyTime(e.target.checked)} className="h-4 w-4 accent-teal" /> No fixed time (habit)
          </label>
        </div>

        {modes.length > 0 && (
          <div className="space-y-3">
            <p className="text-sm text-mist">Repeat</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Repeat">
              {modes.map(([m, l]) => <button type="button" key={m} onClick={() => setMode(m)} aria-pressed={mode === m} className={`chip ${mode === m ? 'active' : ''}`}>{l}</button>)}
            </div>

            {mode === 'once' && <p className="text-sm">On <b>{prettyDate(date)}</b></p>}
            {mode === 'dates' && <MiniDatePicker selected={dates} onChange={setDates} initialMonth={date} />}

            {(mode === 'daily' || mode === 'weekly' || mode === 'custom') && (
              <div className="space-y-3">
                {mode === 'custom' && (
                  <div>
                    <div className="mb-2 flex flex-wrap gap-2">
                      {([['Weekdays', WEEKDAYS], ['Weekends', WEEKEND], ['Every day', EVERY_DAY]] as [string, number[]][]).map(([l, v]) => (
                        <button type="button" key={l} onClick={() => setDays(v)} aria-pressed={sameDays(v)} className={`chip ${sameDays(v) ? 'active' : ''}`}>{l}</button>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2" role="group" aria-label="Days of the week">
                      {DAY_ORDER.map((d) => (
                        <button type="button" key={d} onClick={() => toggleDay(d)} aria-pressed={days.includes(d)} aria-label={DAY_FULL[d]}
                          className={`chip !min-w-[3rem] justify-center ${days.includes(d) ? 'active' : ''}`}>{DAY_NAMES[d]}</button>
                      ))}
                    </div>
                  </div>
                )}
                {mode === 'weekly' && <p className="text-sm text-mist">Every <b className="text-foam">{DAY_FULL[parseYMD(startDate).getDay()]}</b></p>}
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-sm text-mist">Starts
                    <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="field mt-1" />
                  </label>
                  <label className="block text-sm text-mist">Ends (optional)
                    <input type="date" value={endDate} min={startDate} onChange={(e) => setEndDate(e.target.value)} className="field mt-1" />
                  </label>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={`chip ${endDate === endOfMonth ? 'active' : ''}`} onClick={() => setEndDate(endOfMonth)}>End of month</button>
                  <button type="button" className={`chip ${endDate === '' ? 'active' : ''}`} onClick={() => setEndDate('')}>Never ends</button>
                </div>
              </div>
            )}
          </div>
        )}

        {error && <ErrorNote message={error} />}
        <div className="flex gap-2">
          <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : mode === 'dates' && dates.length > 1 ? `Add to ${dates.length} dates` : 'Add activity'}</button>
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </Modal>
  )
}
