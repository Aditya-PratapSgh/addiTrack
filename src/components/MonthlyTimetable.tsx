import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ScheduleItem } from '../types'
import { parseYMD, prettyDate, relativeLabel, shiftDay, toYMD, todayYMD } from '../lib/dates'
import {
  DAY_NAMES, DAY_ORDER, addOnDates, addScheduleItem, catColor, catLabel, deleteScheduleItem, effectiveStart, fetchLog, fetchSchedule, fmtTime, isOneOff, logKey,
  monthGrid, monthStats, repeatLabel, restoreScheduleItem, setOccStatus, updateScheduleItem, visibleOn, type LogMap,
} from '../lib/schedule'
import Modal from './Modal'
import ErrorNote from './ErrorNote'
import EmptyState from './EmptyState'
import TimetableEventForm, { type FormResult } from './TimetableEventForm'
import CopyTimetable from './CopyTimetable'
import TimetableManager from './TimetableManager'
import { useToast } from './Toast'

type Scope = 'this' | 'following' | 'all'

export default function MonthlyTimetable() {
  const toast = useToast()
  const today = todayYMD()
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const [sel, setSel] = useState(today)
  const [items, setItems] = useState<ScheduleItem[]>([])
  const [log, setLog] = useState<LogMap>(new Map())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [form, setForm] = useState<{ item?: ScheduleItem; lockRepeat?: boolean } | null>(null)
  const [ask, setAsk] = useState<{ item: ScheduleItem; action: 'edit' | 'delete' } | null>(null)
  const [copy, setCopy] = useState(false)
  const [weekly, setWeekly] = useState(false)

  const grid = useMemo(() => monthGrid(month.getFullYear(), month.getMonth()), [month])
  const inMonthDates = useMemo(() => grid.filter((d) => parseYMD(d).getMonth() === month.getMonth()), [grid, month])

  useEffect(() => { fetchSchedule().then(setItems).catch((e) => setError(e.message)).finally(() => setLoading(false)) }, [])
  const loadLog = useCallback(() => fetchLog(grid[0], grid[grid.length - 1]).then(setLog).catch((e) => setError(e.message)), [grid])
  useEffect(() => { loadLog() }, [loadLog])

  const stats = monthStats(items, inMonthDates, log)
  const pct = stats.total ? Math.round((stats.done / stats.total) * 100) : 0
  const dayItems = visibleOn(items, sel, log)
  const status = (i: ScheduleItem, d = sel) => log.get(logKey(i.id, d))

  const fail = (e: unknown) => setError((e as Error).message)
  const setLocal = (id: string, d: string, st: 'done' | 'skipped' | 'removed' | null) =>
    setLog((p) => { const m = new Map(p); if (st) m.set(logKey(id, d), st); else m.delete(logKey(id, d)); return m })

  function pickDate(d: string) {
    setSel(d)
    const dt = parseYMD(d)
    if (dt.getMonth() !== month.getMonth()) setMonth(new Date(dt.getFullYear(), dt.getMonth(), 1))
  }
  const goMonth = (n: number) => { const m = new Date(month.getFullYear(), month.getMonth() + n, 1); setMonth(m); setSel(toYMD(m)) }
  const goToday = () => { setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1)); setSel(today) }

  // ----- per-date actions -----
  async function mark(i: ScheduleItem, next: 'done' | 'skipped' | null, msg: string) {
    const d = sel, prev = status(i, d) ?? null
    setLocal(i.id, d, next)
    try { await setOccStatus(i.id, d, next) } catch (e) { setLocal(i.id, d, prev); return fail(e) }
    toast(msg, async () => { setLocal(i.id, d, prev); try { await setOccStatus(i.id, d, prev) } catch (e) { fail(e) } })
  }

  async function save(r: FormResult) {
    const f = form!
    const { input } = r
    if (!f.item) {
      if (r.mode === 'once' || r.mode === 'dates') {
        const rows = await addOnDates(input, r.dates)
        setItems((p) => [...p, ...rows])
        toast(rows.length > 1 ? `Added to ${rows.length} dates` : 'Activity added')
      } else {
        const row = await addScheduleItem({ ...input })
        setItems((p) => [...p, row])
        toast('Recurring activity added')
      }
    } else if (isOneOff(f.item)) {
      const patch = { title: input.title, category: input.category, kind: input.kind, start_time: input.start_time, end_time: input.end_time }
      await updateScheduleItem(f.item.id, patch)
      setItems((p) => p.map((x) => (x.id === f.item!.id ? { ...x, ...patch } : x)))
      toast('Saved')
    } else if (f.lockRepeat) {
      // edit this date only: make a one-time copy with the changes and hide the original on this date
      const rows = await addOnDates(input, [sel])
      await setOccStatus(f.item.id, sel, 'removed')
      setItems((p) => [...p, ...rows]); setLocal(f.item.id, sel, 'removed')
      toast('Changed for this date only')
    } else {
      await updateScheduleItem(f.item.id, input)
      setItems((p) => p.map((x) => (x.id === f.item!.id ? { ...x, ...input } : x)))
      toast('Saved for all dates')
    }
    setForm(null)
    if (r.mode === 'once' || r.mode === 'dates') { const first = r.dates[0]; if (first && !f.item) pickDate(first) }
  }

  async function remove(i: ScheduleItem, scope: Scope) {
    const d = sel
    try {
      if (scope === 'this') {
        const prev = status(i, d) ?? null
        await setOccStatus(i.id, d, 'removed'); setLocal(i.id, d, 'removed')
        toast(`Removed “${i.title}” from this date`, async () => { setLocal(i.id, d, prev); try { await setOccStatus(i.id, d, prev) } catch (e) { fail(e) } })
      } else if (scope === 'following' && effectiveStart(i) < d) {
        const old = i.end_date ?? null, end = shiftDay(d, -1)
        await updateScheduleItem(i.id, { end_date: end })
        setItems((p) => p.map((x) => (x.id === i.id ? { ...x, end_date: end } : x)))
        toast(`Stopped “${i.title}” from this date on`, async () => { try { await updateScheduleItem(i.id, { end_date: old }); setItems((p) => p.map((x) => (x.id === i.id ? { ...x, end_date: old } : x))) } catch (e) { fail(e) } })
      } else {
        await deleteScheduleItem(i.id)
        setItems((p) => p.filter((x) => x.id !== i.id))
        toast(`Deleted “${i.title}”`, async () => { try { await restoreScheduleItem(i); setItems((p) => [...p, i]) } catch (e) { fail(e) } })
      }
    } catch (e) { fail(e) }
  }

  function onEdit(i: ScheduleItem) { if (isOneOff(i)) setForm({ item: i, lockRepeat: true }); else setAsk({ item: i, action: 'edit' }) }
  function onDelete(i: ScheduleItem) { if (isOneOff(i)) remove(i, 'all'); else setAsk({ item: i, action: 'delete' }) }

  // ----- calendar cell -----
  const renderCell = (d: string) => {
    const list = visibleOn(items, d, log)
    const out = parseYMD(d).getMonth() !== month.getMonth()
    const n = list.filter((i) => log.get(logKey(i.id, d)) !== 'skipped')
    const dn = n.filter((i) => log.get(logKey(i.id, d)) === 'done').length
    const isSel = d === sel, isToday = d === today
    return (
      <button key={d} onClick={() => pickDate(d)} aria-pressed={isSel} aria-label={`${prettyDate(d)}: ${n.length} ${n.length === 1 ? 'activity' : 'activities'}, ${dn} done`}
        className={`tt-cell ${isSel ? 'tt-sel' : ''} ${out ? 'tt-out' : ''}`}>
        <span className={`tt-num ${isToday ? 'tt-today' : ''}`}>{parseYMD(d).getDate()}</span>
        <span className="mt-1 hidden w-full min-w-0 flex-col gap-0.5 sm:flex">
          {list.slice(0, 2).map((i) => (
            <span key={i.id} className={`tt-pill ${log.get(logKey(i.id, d)) === 'done' ? 'line-through opacity-60' : ''} ${log.get(logKey(i.id, d)) === 'skipped' ? 'opacity-40' : ''}`} style={{ borderLeftColor: catColor(i.category) }}>{i.title}</span>
          ))}
          {list.length > 2 && <span className="text-[10px] text-mist">+{list.length - 2} more</span>}
        </span>
        <span className="mt-auto flex flex-wrap justify-center gap-0.5 sm:hidden">
          {list.slice(0, 4).map((i) => <span key={i.id} className="h-1.5 w-1.5 rounded-full" style={{ background: catColor(i.category), opacity: log.get(logKey(i.id, d)) === 'done' ? 0.35 : 1 }} />)}
        </span>
        {n.length > 0 && dn === n.length && <span className="tt-check" aria-hidden>✓</span>}
      </button>
    )
  }

  if (loading) return <p className="text-center text-mist">Loading timetable…</p>

  return (
    <section className="space-y-5">
      {error && <ErrorNote message={error} onRetry={() => { setError(''); loadLog() }} />}

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <button className="btn-ghost !px-3" aria-label="Previous month" onClick={() => goMonth(-1)}>‹</button>
          <h2 className="min-w-[9.5rem] text-center text-lg font-semibold">{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2>
          <button className="btn-ghost !px-3" aria-label="Next month" onClick={() => goMonth(1)}>›</button>
        </div>
        <button className="btn-ghost" onClick={goToday}>Today</button>
        <div className="ml-auto flex flex-wrap gap-2">
          <button className="btn-ghost" onClick={() => setCopy(true)}>Copy</button>
          <button className="btn-ghost" onClick={() => setWeekly(true)}>Weekly routine</button>
          <button className="btn-primary !py-2" onClick={() => setForm({})}>＋ Add</button>
        </div>
      </div>

      <section className="card" aria-label="Monthly overview">
        <div className="grid grid-cols-3 gap-3">
          {[['📋', 'Total', stats.total], ['✅', 'Completed', stats.done], ['⏳', 'Pending', stats.pending]].map(([ic, l, v]) => (
            <div key={l as string} className="tile"><div aria-hidden>{ic}</div><div className="text-2xl font-bold tabular-nums text-teal">{v}</div><div className="text-xs text-mist">{l}</div></div>
          ))}
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-tide" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Month completion"><div className="bar-fill h-full rounded-full bg-teal" style={{ width: `${pct}%` }} /></div>
        <p className="mt-1.5 text-xs text-mist">{stats.total ? `${pct}% done this month` : 'Nothing planned this month yet'}{stats.skipped > 0 ? ` · ${stats.skipped} skipped` : ''}</p>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-[3fr_2fr]">
        <section className="card !p-3 sm:!p-4" aria-label="Calendar">
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {DAY_ORDER.map((wd) => <div key={wd} className="pb-1 text-center text-xs font-medium text-mist">{DAY_NAMES[wd]}</div>)}
            {grid.map((d) => renderCell(d))}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-mist">
            {[...new Set(items.map((i) => i.category).filter(Boolean))].map((c) => <span key={c as string} className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: catColor(c) }} />{catLabel(c)}</span>)}
          </div>
        </section>

        <section className="card" aria-labelledby="tt-day-h">
          <div className="mb-3 flex items-start justify-between gap-2">
            <div>
              <h3 id="tt-day-h" className="font-semibold">{prettyDate(sel)}</h3>
              {relativeLabel(sel) && <div className="text-xs text-teal">{relativeLabel(sel)}</div>}
            </div>
            <button className="btn-primary !px-3 !py-1.5 !text-sm" onClick={() => setForm({})}>＋ Add</button>
          </div>
          {dayItems.length === 0 ? (
            <EmptyState icon="🗓️" title="Nothing planned" hint="Add an activity for this date, or copy another day here." action={{ label: 'Add activity', onClick: () => setForm({}) }} />
          ) : (
            <ul className="space-y-2">
              {dayItems.map((i) => {
                const st = status(i)
                return (
                  <li key={i.id} className={`slot !items-start ${st === 'done' ? 'slot-done' : ''} ${st === 'skipped' ? 'opacity-55' : ''}`}>
                    <input type="checkbox" checked={st === 'done'} disabled={st === 'skipped'} onChange={() => mark(i, st === 'done' ? null : 'done', st === 'done' ? `Marked not done: ${i.title}` : `Done: ${i.title}`)}
                      className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-teal" aria-label={`${st === 'done' ? 'Mark not done' : 'Mark done'}: ${i.title}`} />
                    <div className="min-w-0 flex-1">
                      <div className={`break-words font-medium ${st === 'done' || st === 'skipped' ? 'line-through text-mist' : ''}`}>
                        <span aria-hidden className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: catColor(i.category) }} />{i.title}
                      </div>
                      <div className="text-xs tabular-nums text-mist">
                        {i.start_time ? `${fmtTime(i.start_time)}${i.end_time ? ` – ${fmtTime(i.end_time)}` : ''}` : 'Any time'}
                        {i.category ? ` · ${catLabel(i.category)}` : ''} · {repeatLabel(i)}{st === 'skipped' ? ' · skipped' : ''}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-x-3 text-sm">
                        <button className="text-mist hover:text-teal" onClick={() => onEdit(i)} aria-label={`Edit ${i.title}`}>Edit</button>
                        <button className="text-mist hover:text-teal" onClick={() => mark(i, st === 'skipped' ? null : 'skipped', st === 'skipped' ? `Restored: ${i.title}` : `Skipped: ${i.title}`)}>{st === 'skipped' ? 'Unskip' : 'Skip'}</button>
                        <button className="text-mist hover:text-danger" onClick={() => onDelete(i)} aria-label={`Delete ${i.title}`}>Delete</button>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>

      {form && <TimetableEventForm date={sel} item={form.item} lockRepeat={form.lockRepeat} onSave={save} onClose={() => setForm(null)} />}

      {ask && (
        <Modal title={ask.action === 'edit' ? 'Edit recurring activity' : 'Delete recurring activity'} onClose={() => setAsk(null)}>
          <div className="space-y-2">
            <p className="text-sm text-mist">“{ask.item.title}” repeats. What should change?</p>
            <button className="btn-ghost w-full !justify-start" onClick={() => { const a = ask; setAsk(null); if (a.action === 'edit') setForm({ item: a.item, lockRepeat: true }); else remove(a.item, 'this') }}>Only {prettyDate(sel)}</button>
            {ask.action === 'delete' && effectiveStart(ask.item) < sel && (
              <button className="btn-ghost w-full !justify-start" onClick={() => { const a = ask; setAsk(null); remove(a.item, 'following') }}>This date and all after it</button>
            )}
            <button className="btn-ghost w-full !justify-start" onClick={() => { const a = ask; setAsk(null); if (a.action === 'edit') setForm({ item: a.item }); else remove(a.item, 'all') }}>The whole series (all dates)</button>
            <button className="btn-ghost w-full" onClick={() => setAsk(null)}>Cancel</button>
          </div>
        </Modal>
      )}

      {copy && <CopyTimetable items={items} log={log} date={sel} onClose={() => setCopy(false)}
        onDone={(n) => { setCopy(false); toast(`Copied ${n} ${n === 1 ? 'activity' : 'activities'}`); fetchSchedule().then(setItems).catch(fail) }} />}
      {weekly && <TimetableManager items={items} setItems={setItems} weekday={parseYMD(sel).getDay()} onClose={() => setWeekly(false)} />}
    </section>
  )
}
