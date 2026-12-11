import { useState, type Dispatch, type SetStateAction } from 'react'
import Modal from './Modal'
import ScheduleForm from './ScheduleForm'
import EmptyState from './EmptyState'
import ErrorNote from './ErrorNote'
import { useToast } from './Toast'
import type { ScheduleItem } from '../types'
import { isOneOff, DAY_FULL, DAY_NAMES, DAY_ORDER, addScheduleItem, daysLabel, deleteScheduleItem, forWeekday, fmtTime, restoreScheduleItem, sortDay, updateScheduleItem } from '../lib/schedule'

interface Props { items: ScheduleItem[]; setItems: Dispatch<SetStateAction<ScheduleItem[]>>; weekday: number; onClose: () => void }

// Build the weekly timetable: pick a day, add activities and habits, edit or delete them.
export default function TimetableManager({ items, setItems, weekday, onClose }: Props) {
  const toast = useToast()
  const [day, setDay] = useState(weekday)
  const [form, setForm] = useState<{ kind: 'activity' | 'habit'; item?: ScheduleItem } | null>(null)
  const [error, setError] = useState('')
  const weeklyOf = (d: number) => forWeekday(items, d).filter((i) => !isOneOff(i))
  const list = sortDay(weeklyOf(day))

  if (form) {
    return (
      <ScheduleForm kind={form.kind} item={form.item} defaultDays={[day]} onClose={() => setForm(null)}
        onSave={async (v) => {
          if (form.item) {
            await updateScheduleItem(form.item.id, v)
            setItems((p) => p.map((i) => (i.id === form.item!.id ? { ...i, ...v } : i)))
          } else {
            const row = await addScheduleItem(v)
            setItems((p) => [...p, row])
          }
          setForm(null)
        }} />
    )
  }

  async function remove(i: ScheduleItem) {
    try {
      await deleteScheduleItem(i.id)
      setItems((p) => p.filter((x) => x.id !== i.id))
      toast(`Deleted “${i.title}”`, async () => { try { await restoreScheduleItem(i); setItems((p) => [...p, i]) } catch (e) { setError((e as Error).message) } })
    } catch (e) { setError((e as Error).message) }
  }

  return (
    <Modal title="Weekly timetable" onClose={onClose}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Day of the week">
          {DAY_ORDER.map((d) => (
            <button key={d} onClick={() => setDay(d)} aria-pressed={day === d} aria-label={DAY_FULL[d]} className={`chip !min-w-[3rem] justify-center ${day === d ? 'active' : ''}`}>
              {DAY_NAMES[d]}{weeklyOf(d).length > 0 && <span className="ml-1 text-[10px] opacity-70">{weeklyOf(d).length}</span>}
            </button>
          ))}
        </div>

        {error && <ErrorNote message={error} />}

        {list.length === 0 ? (
          <EmptyState icon="🗓️" title={`Nothing planned for ${DAY_FULL[day]}`} hint="Add classes, work blocks, workouts or study sessions. Habits can repeat without a fixed time." />
        ) : (
          <ul className="space-y-2">
            {list.map((i) => (
              <li key={i.id} className="flex items-center gap-3 rounded-xl border border-reef bg-deep/40 px-3 py-2.5">
                <div className="w-24 shrink-0 text-xs tabular-nums text-mist">{i.start_time ? <>{fmtTime(i.start_time)}{i.end_time && <><br />to {fmtTime(i.end_time)}</>}</> : 'Any time'}</div>
                <div className="min-w-0 flex-1">
                  <div className="break-words font-medium"><span aria-hidden>{i.kind === 'habit' ? '🌱' : '🗓️'}</span> {i.title}</div>
                  <div className="text-xs text-mist">{daysLabel(i.days)}{i.kind === 'habit' ? ' · habit' : ''}</div>
                </div>
                <button onClick={() => setForm({ kind: i.kind, item: i })} aria-label={`Edit ${i.title}`} className="px-2 text-sm text-mist hover:text-teal">Edit</button>
                <button onClick={() => remove(i)} aria-label={`Delete ${i.title}`} className="px-2 text-sm text-mist hover:text-danger">Delete</button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" onClick={() => setForm({ kind: 'activity' })}>＋ Add activity</button>
          <button className="btn-ghost" onClick={() => setForm({ kind: 'habit' })}>＋ Add habit</button>
          <button className="btn-ghost ml-auto" onClick={onClose}>Done</button>
        </div>
      </div>
    </Modal>
  )
}
