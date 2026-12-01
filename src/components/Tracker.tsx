import { useEffect, useState } from 'react'
import type { Profile } from '../types'
import { todayYMD } from '../lib/dates'
import { defaultProfile, getProfile } from '../lib/profile'
import { fetchTasksByDate } from '../lib/tasks'
import { applyAppearance } from '../lib/theme'
import Dashboard from './Dashboard'
import DayView from './DayView'
import HistoryView from './HistoryView'
import CalendarView from './CalendarView'
import Planner from './Planner'
import Roadmap from './Roadmap'
import Revision from './Revision'
import Focus from './Focus'
import MockInterview from './MockInterview'
import Skills from './Skills'
import Projects from './Projects'
import Journal from './Journal'
import Analytics from './Analytics'
import Progress from './Progress'
import Groups from './Groups'
import Settings from './Settings'
import ErrorBoundary from './ErrorBoundary'
import SetupCheck from './SetupCheck'

const SECTIONS = [
  { id: 'today', label: 'Today', icon: '🏠', tabs: [['dashboard', 'Dashboard'], ['day', 'Day'], ['history', 'All days'], ['calendar', 'Calendar'], ['planner', 'Planner']] },
  { id: 'learn', label: 'Learn', icon: '📚', tabs: [['roadmap', 'Roadmap'], ['revision', 'Revision'], ['focus', 'Focus'], ['mock', 'Mock'], ['skills', 'Skills'], ['projects', 'Projects'], ['journal', 'Journal']] },
  { id: 'insights', label: 'Insights', icon: '📊', tabs: [['analytics', 'Analytics'], ['progress', 'Progress']] },
  { id: 'groups', label: 'Groups', icon: '👥', tabs: [['groups', 'Groups']] },
  { id: 'settings', label: 'Settings', icon: '⚙️', tabs: [['settings', 'Settings']] },
] as const
type Tab = (typeof SECTIONS)[number]['tabs'][number][0]

export default function Tracker({ userId }: { userId: string }) {
  const [tab, setTab] = useState<Tab>('dashboard')
  const [date, setDate] = useState(todayYMD())
  const [profile, setProfile] = useState<Profile | null>(null)

  useEffect(() => {
    getProfile(userId).then(setProfile).catch(() => setProfile(defaultProfile(userId)))
  }, [userId])

  useEffect(() => {
    if (profile) applyAppearance(profile.theme, profile.accent)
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

  if (!profile) return <p className="text-mist text-center mt-24 animate-pulse">Loading…</p>

  const openDay = (d: string) => { setDate(d); setTab('day'); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const section = SECTIONS.find((s) => s.tabs.some((t) => t[0] === tab))!
  const goSection = (first: Tab) => { setTab(first); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const pills = SECTIONS.map((s) => (
    <button key={s.id} onClick={() => goSection(s.tabs[0][0])} aria-current={s.id === section.id ? 'page' : undefined}
      className={`cat-pill ${s.id === section.id ? 'active' : ''}`}>
      <span className="ico" aria-hidden>{s.icon}</span>{s.label}
    </button>
  ))

  return (
    <>
      <SetupCheck />
      <nav className="mb-3 hidden justify-between gap-2 sm:flex" aria-label="Sections">{pills}</nav>
      <nav className="bottom-nav sm:hidden" aria-label="Sections">{pills}</nav>

      {section.tabs.length > 1 && (
        <nav className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1" aria-label={`${section.label} pages`}>
          {section.tabs.map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)} className={`chip ${tab === id ? 'active' : ''}`}>{label}</button>
          ))}
        </nav>
      )}
      {section.tabs.length === 1 && <div className="mb-3" />}

      <div key={tab === 'focus' ? 'focus' : tab} className="fade-up">
        <ErrorBoundary resetKey={tab}>
          {tab === 'dashboard' && <Dashboard profile={profile} />}
          {tab === 'day' && <DayView date={date} setDate={setDate} />}
          {tab === 'history' && <HistoryView onOpenDay={openDay} />}
          {tab === 'calendar' && <CalendarView onOpenDay={openDay} />}
          {tab === 'planner' && <Planner profile={profile} onProfile={setProfile} />}
          {tab === 'roadmap' && <Roadmap />}
          {tab === 'revision' && <Revision />}
          {tab === 'mock' && <MockInterview />}
          {tab === 'skills' && <Skills userId={userId} />}
          {tab === 'projects' && <Projects />}
          {tab === 'journal' && <Journal />}
          {tab === 'analytics' && <Analytics />}
          {tab === 'progress' && <Progress profile={profile} onOpenDay={openDay} />}
          {tab === 'groups' && <Groups profile={profile} userId={userId} />}
          {tab === 'settings' && <Settings profile={profile} onChange={setProfile} />}
        </ErrorBoundary>
      </div>
      {/* Focus stays mounted (outside the keyed wrapper) so the timer keeps running while you switch tabs */}
      <div className={tab === 'focus' ? 'fade-up' : 'hidden'}><ErrorBoundary><Focus /></ErrorBoundary></div>
    </>
  )
}
