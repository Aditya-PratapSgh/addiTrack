interface Props { onTask: () => void; onTimetable: () => void; onHabit: () => void; onPlanner: () => void }

const ACTIONS = (p: Props): [string, string, string, () => void][] => [
  ['➕', 'Add New Task', 'Title, date, priority', p.onTask],
  ['🗓️', 'Create Timetable', 'Plan your weekly routine', p.onTimetable],
  ['🌱', 'Add New Habit', 'Repeat it, tick it daily', p.onHabit],
  ['📅', 'Open Weekly Planner', 'Fit tasks into your week', p.onPlanner],
]

export default function QuickActions(props: Props) {
  return (
    <section aria-label="Quick actions" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {ACTIONS(props).map(([icon, label, hint, run], i) => (
        <button key={label} onClick={run} className="qa fade-up" style={{ animationDelay: `${i * 60}ms` }}>
          <span className="qa-icon" aria-hidden>{icon}</span>
          <span className="block font-semibold leading-tight">{label}</span>
          <span className="block text-xs text-mist">{hint}</span>
        </button>
      ))}
    </section>
  )
}
