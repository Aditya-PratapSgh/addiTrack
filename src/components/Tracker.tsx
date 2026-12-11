import { useCallback, useEffect, useState } from 'react'
import type { Profile } from '../types'
import { todayYMD } from '../lib/dates'
import { defaultProfile, getProfile } from '../lib/profile'
import { applyAppearance } from '../lib/theme'
import { useReminders } from '../lib/reminders'
import type { SheetId } from '../lib/sheets'
import ErrorBoundary from './ErrorBoundary'
import { ToastProvider, useToast } from './Toast'
import Dashboard from './Dashboard'
import DayView from './DayView'
import HistoryView from './HistoryView'
import CalendarView from './CalendarView'
import MonthlyTimetable from './MonthlyTimetable'
import Planner from './Planner'
import ArchiveView from './ArchiveView'
import Practice from './Practice'
import Patterns from './Patterns'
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
import SetupCheck from './SetupCheck'
import Wizard from './Wizard'
import QuickAdd from './QuickAdd'
import GlobalSearch, { type Target } from './GlobalSearch'

const SECTIONS = [
  { id: 'today', icon: '🏠', label: 'Today', tabs: [['dashboard', 'Dashboard'], ['day', 'Day'], ['history', 'All days'], ['calendar', 'Calendar'], ['timetable', 'Timetable'], ['planner', 'Planner'], ['archive', 'Archive']] },
  { id: 'learn', icon: '📚', label: 'Learn', tabs: [['patterns', 'Patterns'], ['practice', 'Practice'], ['roadmap', 'Roadmap'], ['revision', 'Revision'], ['focus', 'Focus'], ['mock', 'Mock'], ['skills', 'Skills'], ['projects', 'Projects'], ['journal', 'Journal']] },
  { id: 'insights', icon: '📊', label: 'Insights', tabs: [['analytics', 'Analytics'], ['progress', 'Progress']] },
  { id: 'groups', icon: '👥', label: 'Groups', tabs: [['groups', 'Groups']] },
  { id: 'settings', icon: '⚙️', label: 'Settings', tabs: [['settings', 'Settings']] },
] as const
type Tab = (typeof SECTIONS)[number]['tabs'][number][0]

export default function Tracker({ userId }: { userId: string }) {
  return <ToastProvider><TrackerInner userId={userId} /></ToastProvider>
}

function TrackerInner({ userId }: { userId: string }) {
  const toast = useToast()
  const [tab, setTab] = useState<Tab>('dashboard')
  const [date, setDate] = useState(todayYMD())
  const [profile, setProfile] = useState<Profile | null>(null)
  const [refresh, setRefresh] = useState(0)
  const [quickAdd, setQuickAdd] = useState(false)
  const [search, setSearch] = useState(false)
  const [practiceInit, setPracticeInit] = useState<{ n: number; sheet?: SheetId; query?: string }>({ n: 0 })
  const [patternsInit, setPatternsInit] = useState<{ n: number; query?: string }>({ n: 0 })

  useEffect(() => {
    getProfile(userId).then(setProfile).catch(() => setProfile(defaultProfile(userId)))
  }, [userId])

  useEffect(() => {
    if (profile) applyAppearance(profile.theme, profile.accent)
  }, [profile])

  // The dashboard uses a wider layout on desktop; every other page keeps the narrow one.
  useEffect(() => {
    document.body.classList.toggle('wide', tab === 'dashboard' || tab === 'timetable')
    return () => document.body.classList.remove('wide')
  }, [tab])

  const notify = useCallback((msg: string) => toast(msg), [toast])
  useReminders(profile !== null && profile.onboarded, notify)

  // Keyboard shortcuts: "/" or Ctrl+K = search, "n" = quick add (never while typing in a field)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      const typing = !!el && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearch(true); return }
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === '/') { e.preventDefault(); setSearch(true) }
      else if (e.key === 'n') { e.preventDefault(); setQuickAdd(true) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (!profile) return <p className="text-mist text-center">Loading…</p>
  if (!profile.onboarded) return <Wizard profile={profile} onDone={setProfile} />

  const openDay = (d: string) => { setDate(d); setTab('day') }
  const goTo = (t: Target) => {
    if (t.date) setDate(t.date)
    if (t.tab === 'practice') setPracticeInit((p) => ({ n: p.n + 1, sheet: t.sheet, query: t.query }))
    if (t.tab === 'patterns') setPatternsInit((p) => ({ n: p.n + 1, query: t.query }))
    setTab(t.tab as Tab)
  }
  const section = SECTIONS.find((s) => s.tabs.some((t) => t[0] === tab))!
  const goSection = (s: (typeof SECTIONS)[number]) => setTab(s.tabs[0][0])

  return (
    <>
      <SetupCheck />

      <button className="search-bar" onClick={() => setSearch(true)} aria-label="Search tasks, topics, notes and problems (shortcut: slash)">
        <span aria-hidden>🔍</span>
        <span className="min-w-0 flex-1 truncate">Search tasks, topics, notes, problems…</span>
        <kbd className="kbd" aria-hidden>/</kbd>
      </button>

      <nav className="mb-3 hidden gap-2 overflow-x-auto sm:flex" aria-label="Sections">
        {SECTIONS.map((s) => (
          <button key={s.id} onClick={() => goSection(s)} aria-current={s.id === section.id ? 'page' : undefined} className={`cat-pill ${s.id === section.id ? 'active' : ''}`}>
            <span className="ico" aria-hidden>{s.icon}</span>{s.label}
          </button>
        ))}
      </nav>

      {section.tabs.length > 1 && (
        <nav className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1" aria-label={`${section.label} pages`}>
          {section.tabs.map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined} className={`chip ${tab === id ? 'active' : ''}`}>{label}</button>
          ))}
        </nav>
      )}

      <main id="main" tabIndex={-1} className="outline-none">
        <ErrorBoundary resetKey={`${tab}:${refresh}`}>
          <div key={`${tab}:${refresh}`} className={tab === 'focus' ? 'hidden' : 'fade-up'}>
            {tab === 'dashboard' && <Dashboard profile={profile} go={(t) => setTab(t as Tab)} onQuickAdd={() => setQuickAdd(true)} />}
            {tab === 'day' && <DayView date={date} setDate={setDate} />}
            {tab === 'history' && <HistoryView onOpenDay={openDay} />}
            {tab === 'calendar' && <CalendarView onOpenDay={openDay} />}
            {tab === 'timetable' && <MonthlyTimetable />}
            {tab === 'planner' && <Planner profile={profile} onProfile={setProfile} />}
            {tab === 'archive' && <ArchiveView />}
            {tab === 'patterns' && <Patterns key={patternsInit.n} userId={userId} go={(t) => setTab(t as Tab)} initial={patternsInit} />}
            {tab === 'practice' && <Practice key={practiceInit.n} profile={profile} userId={userId} initial={practiceInit} />}
            {tab === 'roadmap' && <Roadmap />}
            {tab === 'revision' && <Revision userId={userId} />}
            {tab === 'mock' && <MockInterview />}
            {tab === 'skills' && <Skills userId={userId} />}
            {tab === 'projects' && <Projects />}
            {tab === 'journal' && <Journal />}
            {tab === 'analytics' && <Analytics />}
            {tab === 'progress' && <Progress profile={profile} onOpenDay={openDay} />}
            {tab === 'groups' && <Groups profile={profile} userId={userId} />}
            {tab === 'settings' && <Settings profile={profile} onChange={setProfile} />}
          </div>
        </ErrorBoundary>
        {/* Focus stays mounted so the timer keeps running while you switch tabs */}
        <div className={tab === 'focus' ? '' : 'hidden'}><Focus /></div>
      </main>

      <button className="fab" onClick={() => setQuickAdd(true)} aria-label="Quick add a task (shortcut: n)" title="Quick add (n)"><span aria-hidden>＋</span></button>

      <nav className="bottom-nav" aria-label="Main">
        {SECTIONS.map((s) => (
          <button key={s.id} onClick={() => goSection(s)} aria-current={s.id === section.id ? 'page' : undefined} className={`cat-pill ${s.id === section.id ? 'active' : ''}`}>
            <span className="ico" aria-hidden>{s.icon}</span>{s.label}
          </button>
        ))}
      </nav>

      {quickAdd && <QuickAdd onClose={() => setQuickAdd(false)} onAdded={() => setRefresh((r) => r + 1)} />}
      {search && <GlobalSearch onClose={() => setSearch(false)} onGo={goTo} />}
    </>
  )
}
