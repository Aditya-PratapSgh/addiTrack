import { useEffect, useState } from 'react'
import type { Profile } from '../types'
import { todayYMD } from '../lib/dates'
import { defaultProfile, getProfile } from '../lib/profile'
import { fetchTasksByDate } from '../lib/tasks'
import Dashboard from './Dashboard'
import DayView from './DayView'
import HistoryView from './HistoryView'
import Roadmap from './Roadmap'
import Progress from './Progress'
import Settings from './Settings'

const TABS = [
  ['dashboard', 'Dashboard'], ['day', 'Day'], ['history', 'All days'],
  ['roadmap', 'Roadmap'], ['progress', 'Progress'], ['settings', 'Settings'],
] as const
type Tab = (typeof TABS)[number][0]

export default function Tracker({ userId }: { userId: string }) {
  const [tab, setTab] = useState<Tab>('dashboard')
  const [date, setDate] = useState(todayYMD())
  const [profile, setProfile] = useState<Profile | null>(null)

  useEffect(() => {
    getProfile(userId).then(setProfile).catch(() => setProfile(defaultProfile(userId)))
  }, [userId])

  useEffect(() => {
    if (profile) document.documentElement.dataset.theme = profile.theme
  }, [profile])

  const ready = profile !== null
  useEffect(() => {
    if (!ready || !('Notification' in window) || Notification.permission !== 'granted') return
    if (localStorage.getItem('additrack_reminders') !== '1') return
    const today = todayYMD()
    if (localStorage.getItem('additrack_notified') === today) return
    fetchTasksByDate(today).then((ts) => {
      const pending = ts.filter((t) => !t.completed).length
      if (pending > 0) {
        new Notification('addiTrack', { body: `You have ${pending} pending task${pending > 1 ? 's' : ''} today.` })
        localStorage.setItem('additrack_notified', today)
      }
    }).catch(() => {})
  }, [ready])

  if (!profile) return <p className="text-mist text-center">Loading…</p>

  const openDay = (d: string) => { setDate(d); setTab('day') }

  return (
    <>
      <nav className="mb-5 flex gap-1 overflow-x-auto rounded-xl bg-abyss border border-reef p-1">
        {TABS.map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`shrink-0 rounded-lg px-3 py-2 text-sm font-medium ${tab === id ? 'bg-teal text-deep' : 'text-mist hover:text-foam'}`}>
            {label}
          </button>
        ))}
      </nav>
      {tab === 'dashboard' && <Dashboard profile={profile} />}
      {tab === 'day' && <DayView date={date} setDate={setDate} />}
      {tab === 'history' && <HistoryView onOpenDay={openDay} />}
      {tab === 'roadmap' && <Roadmap />}
      {tab === 'progress' && <Progress profile={profile} onOpenDay={openDay} />}
      {tab === 'settings' && <Settings profile={profile} onChange={setProfile} />}
    </>
  )
}
