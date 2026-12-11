import { useMemo, useState } from 'react'
import Modal from './Modal'
import ErrorNote from './ErrorNote'
import MiniDatePicker from './MiniDatePicker'
import type { ScheduleItem } from '../types'
import { mondayOf, prettyDate, shiftDay } from '../lib/dates'
import { copyToDates, visibleOn, weekDates, type LogMap } from '../lib/schedule'

interface Props { items: ScheduleItem[]; log: LogMap; date: string; onClose: () => void; onDone: (count: number) => void }

// Copy one day (or a whole week) onto other dates. Copies are one-time items, so the originals stay untouched.
export default function CopyTimetable({ items, log, date, onClose, onDone }: Props) {
  const [scope, setScope] = useState<'day' | 'week'>('day')
  const [targets, setTargets] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const plan = useMemo(() => {
    const out: { date: string; from: ScheduleItem[] }[] = []
    const sig = (i: ScheduleItem) => `${i.title.trim().toLowerCase()}|${i.start_time ?? ''}|${i.end_time ?? ''}`
    const add = (srcDate: string, dstDate: string) => {
      if (srcDate === dstDate) return
      const have = new Set(visibleOn(items, dstDate, log).map(sig))
      const from = visibleOn(items, srcDate, log).filter((i) => !have.has(sig(i)))
      if (from.length) out.push({ date: dstDate, from })
    }
    if (scope === 'day') targets.forEach((t) => add(date, t))
    else {
      const src = weekDates(date)
      ;[...new Set(targets.map(mondayOf))].forEach((mon) => src.forEach((s, k) => add(s, shiftDay(mon, k))))
    }
    return out
  }, [items, log, date, scope, targets])

  const count = plan.reduce((n, p) => n + p.from.length, 0)
  const srcCount = scope === 'day' ? visibleOn(items, date, log).length : weekDates(date).reduce((n, d) => n + visibleOn(items, d, log).length, 0)

  async function run() {
    setBusy(true); setError('')
    try { const n = await copyToDates(items, plan); onDone(n) } catch (e) { setError((e as Error).message); setBusy(false) }
  }

  return (
    <Modal title="Copy timetable" onClose={onClose}>
      <div className="space-y-4">
        <div className="flex gap-2" role="group" aria-label="What to copy">
          <button className={`chip ${scope === 'day' ? 'active' : ''}`} aria-pressed={scope === 'day'} onClick={() => setScope('day')}>This day</button>
          <button className={`chip ${scope === 'week' ? 'active' : ''}`} aria-pressed={scope === 'week'} onClick={() => setScope('week')}>This whole week</button>
        </div>
        <p className="text-sm text-mist">
          {scope === 'day' ? <>Copy <b className="text-foam">{prettyDate(date)}</b></> : <>Copy the week of <b className="text-foam">{prettyDate(weekDates(date)[0])}</b></>} ({srcCount} {srcCount === 1 ? 'activity' : 'activities'}) to:
        </p>
        <p className="text-xs text-mist">{scope === 'day' ? 'Tap the dates to copy onto.' : 'Tap any date inside each week to copy onto (Mon–Sun of that week).'}</p>
        <MiniDatePicker selected={targets} onChange={setTargets} initialMonth={date} />
        {srcCount === 0 && <ErrorNote message="There is nothing to copy here yet." />}
        {error && <ErrorNote message={error} />}
        <p className="text-sm text-mist">{count > 0 ? `${count} activit${count === 1 ? 'y' : 'ies'} will be added. Ones already there are skipped.` : targets.length ? 'Nothing new to copy to those dates.' : ''}</p>
        <div className="flex gap-2">
          <button className="btn-primary" disabled={busy || count === 0} onClick={run}>{busy ? 'Copying…' : 'Copy'}</button>
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </Modal>
  )
}
