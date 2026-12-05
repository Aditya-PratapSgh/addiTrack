import { Ring, WeekBars } from './PatternCharts'

interface Props { done: number; total: number; goal: number; streak: number; week: { label: string; value: number }[] }

export default function ProductivitySummary({ done, total, goal, streak, week }: Props) {
  const pct = total ? Math.round((done / total) * 100) : 0
  const goalPct = Math.min(100, Math.round((done / goal) * 100))
  const weekTotal = week.reduce((a, d) => a + d.value, 0)
  return (
    <section className="card fade-up" aria-labelledby="prod-h">
      <h3 id="prod-h" className="mb-4 font-semibold">Productivity summary</h3>
      <div className="grid gap-5 sm:grid-cols-[auto_1fr] sm:items-center">
        <div className="flex items-center gap-4">
          <Ring value={pct} size={104} stroke={10} label={total ? `${pct}% of today's tasks completed` : 'No tasks today'}>
            {total ? <span className="text-xl font-bold">{pct}%</span> : <span className="text-sm text-mist">—</span>}
          </Ring>
          <div>
            <div className="text-2xl font-bold tabular-nums text-teal">{done}<span className="text-base text-mist"> / {total}</span></div>
            <div className="text-xs text-mist">tasks done today</div>
            <div className="mt-1 text-xs text-mist">🔥 {streak}-day streak</div>
          </div>
        </div>
        <div className="space-y-4">
          <div>
            <div className="mb-1 flex justify-between text-sm"><span>Daily goal</span><span className="tabular-nums text-mist">{done} / {goal}</span></div>
            <div className="h-2.5 overflow-hidden rounded-full bg-tide" role="progressbar" aria-valuenow={goalPct} aria-valuemin={0} aria-valuemax={100} aria-label="Daily goal progress">
              <div className="bar-fill h-full rounded-full bg-teal" style={{ width: `${goalPct}%` }} />
            </div>
          </div>
          <div>
            <div className="mb-1 flex justify-between text-sm"><span>Last 7 days</span><span className="text-mist">{weekTotal} task{weekTotal === 1 ? '' : 's'} completed</span></div>
            <WeekBars data={week} />
          </div>
        </div>
      </div>
      {total === 0 && weekTotal === 0 && <p className="mt-3 text-xs text-mist">Complete a few tasks and your progress charts will fill in here.</p>}
    </section>
  )
}
