import type { ScheduleItem } from '../types'
import { fmtTime, slotStates, type SlotState } from '../lib/schedule'
import EmptyState from './EmptyState'

const LABEL: Record<SlotState, string> = { done: 'Done', now: 'Now', next: 'Up next', later: 'Later', missed: 'Missed', anytime: 'Anytime' }
const LABEL_CLASS: Record<SlotState, string> = { done: 'text-ok', now: 'text-teal', next: 'text-foam', later: 'text-mist', missed: 'text-danger', anytime: 'text-mist' }

interface Props {
  items: ScheduleItem[]           // today's items, already sorted
  done: Set<string>
  nowMin: number
  onToggle: (i: ScheduleItem) => void
  onManage: () => void
}

export default function TodaySchedule({ items, done, nowMin, onToggle, onManage }: Props) {
  const states = slotStates(items, done, nowMin)
  return (
    <section className="card fade-up" aria-labelledby="schedule-h">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 id="schedule-h" className="font-semibold">Today's schedule</h3>
        <button className="text-sm text-teal underline" onClick={onManage}>Manage timetable</button>
      </div>
      {items.length === 0 ? (
        <EmptyState icon="🗓️" title="Nothing scheduled for today" hint="Build your weekly timetable once and it shows up here every day, in order." action={{ label: 'Create timetable', onClick: onManage }} />
      ) : (
        <ol className="space-y-2">
          {items.map((i) => {
            const st = states[i.id]
            const timed = !!i.start_time
            return (
              <li key={i.id} className={`slot ${st === 'now' ? 'slot-now' : ''} ${st === 'done' ? 'slot-done' : ''}`} aria-current={st === 'now' ? 'time' : undefined}>
                <div className="w-[5.6rem] shrink-0 text-xs tabular-nums text-mist sm:w-28">
                  {timed ? <><div className="font-medium text-foam">{fmtTime(i.start_time)}</div>{i.end_time && <div>to {fmtTime(i.end_time)}</div>}</> : <div>Any time</div>}
                </div>
                <div className="min-w-0 flex-1">
                  <div className={`break-words font-medium ${st === 'done' ? 'line-through text-mist' : ''}`}>
                    <span aria-hidden>{i.kind === 'habit' ? '🌱' : '🗓️'}</span> {i.title}
                  </div>
                  <div className={`flex items-center gap-1.5 text-xs font-medium ${LABEL_CLASS[st]}`}>
                    {st === 'now' && <span className="pulse-dot" aria-hidden />}{LABEL[st]}{i.kind === 'habit' && <span className="font-normal text-mist">· habit</span>}
                  </div>
                </div>
                <input type="checkbox" checked={st === 'done'} onChange={() => onToggle(i)} className="h-5 w-5 shrink-0 cursor-pointer accent-teal"
                  aria-label={`${st === 'done' ? 'Mark not done' : 'Mark done'}: ${i.title}`} />
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
