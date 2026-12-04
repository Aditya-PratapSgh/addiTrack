import type { ReactNode } from 'react'
import type { DiffKey } from '../lib/dsa'

const DIFF_COLOR: Record<DiffKey, string> = { Easy: 'var(--color-ok)', Medium: 'var(--color-warn)', Hard: 'var(--color-danger)', Unrated: 'var(--color-mist)' }

/** Circular progress. All colours come from the active theme. */
export function Ring({ value, size = 64, stroke = 7, label, children }: { value: number; size?: number; stroke?: number; label?: string; children?: ReactNode }) {
  const pct = Math.max(0, Math.min(100, value))
  const r = (size - stroke) / 2, c = 2 * Math.PI * r
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }} role="img" aria-label={label ?? `${pct}% complete`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-tide)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-teal)" strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} className="ring-fg" />
      </svg>
      <span className="absolute text-xs font-semibold tabular-nums">{children ?? `${pct}%`}</span>
    </span>
  )
}

/** Easy / Medium / Hard: solved out of total, one mini bar each. */
export function DiffBars({ byDiff }: { byDiff: Record<DiffKey, { total: number; solved: number }> }) {
  return (
    <span className="block">
      <span className="grid grid-cols-3 gap-2">
        {(['Easy', 'Medium', 'Hard'] as const).map((d) => {
          const x = byDiff[d]
          return (
            <span key={d} className="block" title={`${d}: ${x.solved} of ${x.total} solved`}>
              <span className="flex justify-between text-[11px] text-mist"><span>{d}</span><span className="tabular-nums">{x.solved}/{x.total}</span></span>
              <span className="mt-0.5 block h-1.5 overflow-hidden rounded-full bg-tide">
                <span className="bar-fill block h-full rounded-full" style={{ width: `${x.total ? (x.solved / x.total) * 100 : 0}%`, background: DIFF_COLOR[d] }} />
              </span>
            </span>
          )
        })}
      </span>
      {byDiff.Unrated.total > 0 && <span className="mt-1 block text-[11px] text-mist">Unrated: {byDiff.Unrated.solved}/{byDiff.Unrated.total}</span>}
    </span>
  )
}

/** Vertical bars, e.g. problems solved per week. */
export function WeekBars({ data, unit = '' }: { data: { label: string; value: number }[]; unit?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <div className="flex h-28 items-end gap-1.5" role="img" aria-label={data.map((d) => `${d.label}: ${d.value}${unit}`).join(', ')}>
      {data.map((d, i) => (
        <div key={i} title={`${d.label}: ${d.value}${unit}`} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
          <span className="text-[10px] tabular-nums text-mist">{d.value || ''}</span>
          <div className="bar-v w-full rounded-t" style={{ height: `${(d.value / max) * 70}%`, minHeight: d.value ? 4 : 2, background: d.value ? 'var(--color-teal)' : 'var(--color-tide)' }} />
          <span className="text-[10px] text-mist">{d.label}</span>
        </div>
      ))}
    </div>
  )
}
