import { useState } from 'react'
import { todayYMD } from '../lib/dates'
import DayView from './DayView'
import HistoryView from './HistoryView'

export default function Tracker() {
  const [tab, setTab] = useState<'day' | 'history'>('day')
  const [date, setDate] = useState(todayYMD())

  const tabClass = (active: boolean) =>
    `flex-1 rounded-lg py-2 text-sm font-medium ${active ? 'bg-teal text-deep' : 'text-mist hover:text-foam'}`

  return (
    <>
      <nav className="mb-5 flex gap-1 rounded-xl bg-abyss border border-reef p-1">
        <button className={tabClass(tab === 'day')} onClick={() => setTab('day')}>Day</button>
        <button className={tabClass(tab === 'history')} onClick={() => setTab('history')}>All days</button>
      </nav>
      {tab === 'day' ? (
        <DayView date={date} setDate={setDate} />
      ) : (
        <HistoryView onOpenDay={(d) => { setDate(d); setTab('day') }} />
      )}
    </>
  )
}
