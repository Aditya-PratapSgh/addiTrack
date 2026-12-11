import { useState } from 'react'
import { parseYMD, todayYMD } from '../lib/dates'
import { DAY_NAMES, DAY_ORDER, monthGrid } from '../lib/schedule'

interface Props { selected: string[]; onChange: (dates: string[]) => void; initialMonth?: string }

// Small multi-select month grid. Tap a date to toggle it; tap a weekday letter to toggle every such weekday in the month.
export default function MiniDatePicker({ selected, onChange, initialMonth }: Props) {
  const base = parseYMD(initialMonth ?? selected[0] ?? todayYMD())
  const [m, setM] = useState(() => new Date(base.getFullYear(), base.getMonth(), 1))
  const grid = monthGrid(m.getFullYear(), m.getMonth())
  const inMonth = (d: string) => parseYMD(d).getMonth() === m.getMonth()
  const set = new Set(selected)
  const today = todayYMD()

  const toggle = (d: string) => { const s = new Set(set); if (s.has(d)) s.delete(d); else s.add(d); onChange([...s].sort()) }
  const toggleWeekday = (wd: number) => {
    const ds = grid.filter((d) => inMonth(d) && parseYMD(d).getDay() === wd)
    const all = ds.every((d) => set.has(d))
    const s = new Set(set); ds.forEach((d) => (all ? s.delete(d) : s.add(d)))
    onChange([...s].sort())
  }
  const go = (n: number) => setM(new Date(m.getFullYear(), m.getMonth() + n, 1))

  return (
    <div className="rounded-xl border border-reef bg-deep/40 p-2">
      <div className="mb-1 flex items-center justify-between">
        <button type="button" className="px-3 py-1 text-mist hover:text-teal" aria-label="Previous month" onClick={() => go(-1)}>‹</button>
        <span className="text-sm font-semibold">{m.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</span>
        <button type="button" className="px-3 py-1 text-mist hover:text-teal" aria-label="Next month" onClick={() => go(1)}>›</button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs">
        {DAY_ORDER.map((wd) => (
          <button type="button" key={wd} onClick={() => toggleWeekday(wd)} title={`Select every ${DAY_NAMES[wd]} this month`} aria-label={`Toggle every ${DAY_NAMES[wd]} this month`}
            className="rounded py-1 font-medium text-mist hover:text-teal">{DAY_NAMES[wd].slice(0, 2)}</button>
        ))}
        {grid.map((d) => {
          const on = set.has(d), out = !inMonth(d)
          return (
            <button type="button" key={d} onClick={() => toggle(d)} aria-pressed={on} aria-label={d}
              className={`aspect-square rounded-lg text-sm tabular-nums ${on ? 'bg-teal font-semibold text-deep' : out ? 'text-mist/40 hover:bg-tide' : 'bg-tide hover:border-teal'} ${d === today && !on ? 'ring-1 ring-teal' : ''}`}>
              {parseYMD(d).getDate()}
            </button>
          )
        })}
      </div>
      <div className="mt-2 flex items-center justify-between text-xs text-mist">
        <span>{selected.length} date{selected.length === 1 ? '' : 's'} selected</span>
        {selected.length > 0 && <button type="button" className="text-teal underline" onClick={() => onChange([])}>Clear</button>}
      </div>
    </div>
  )
}
