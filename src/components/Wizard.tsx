import { useState } from 'react'
import type { Profile, ThemeId } from '../types'
import { saveProfile } from '../lib/profile'
import { applyAppearance, THEMES } from '../lib/theme'
import { askNotificationPermission, setReminder } from '../lib/reminders'
import ErrorNote from './ErrorNote'

const TRACKS: [Profile['focus_track'], string, string][] = [['DSA', '💻', 'DSA'], ['Full Stack', '🧱', 'Full Stack'], ['both', '🚀', 'Both']]

export default function Wizard({ profile, onDone }: { profile: Profile; onDone: (p: Profile) => void }) {
  const [step, setStep] = useState(0)
  const [name, setName] = useState(profile.username)
  const [track, setTrack] = useState<Profile['focus_track']>(profile.focus_track)
  const [goal, setGoal] = useState(3)
  const [minutes, setMinutes] = useState(120)
  const [theme, setTheme] = useState<ThemeId>(profile.theme)
  const [remind, setRemind] = useState(false)
  const [time, setTime] = useState('20:00')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [local, setLocal] = useState<Profile | null>(null)

  const build = (): Profile => ({ ...profile, username: name.trim().slice(0, 30), focus_track: track, daily_goal: goal, daily_minutes: minutes,
    weekly_goal: Math.min(300, goal * 7), theme, onboarded: true })

  async function finish() {
    setBusy(true); setError('')
    const p = build()
    if (remind && (await askNotificationPermission()) === 'granted') setReminder({ enabled: true, time, pausedUntil: '' })
    try { await saveProfile(p); onDone(p) } catch (e) { setError((e as Error).message); setLocal(p) }
    setBusy(false)
  }
  async function skip() {
    const p = { ...profile, onboarded: true }
    try { await saveProfile(p) } catch { /* the setup box will explain later */ }
    onDone(p)
  }

  const opt = (active: boolean) => `rounded-xl border-2 px-3 py-3 text-center ${active ? 'border-teal bg-tide text-teal font-semibold' : 'border-reef text-mist hover:text-foam'}`

  return (
    <main id="main" className="mx-auto max-w-lg py-4">
      <div className="card fade-up space-y-5">
        <div className="flex items-center justify-between">
          <p className="text-sm text-mist">Step {step + 1} of 3</p>
          <div className="flex gap-1.5" aria-hidden>{[0, 1, 2].map((i) => <span key={i} className={`h-2 w-8 rounded-full ${i <= step ? 'bg-teal' : 'bg-tide'}`} />)}</div>
        </div>

        {step === 0 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold">Welcome to addiTrack 👋</h2>
            <p className="text-mist">Three quick questions and you are ready. You can change everything later in Settings.</p>
            <label className="block text-sm text-mist">What should we call you?
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={30} className="field mt-1" placeholder="Your name" autoFocus />
            </label>
            <div role="group" aria-label="What are you learning?">
              <p className="mb-2 text-sm text-mist">What are you focusing on?</p>
              <div className="grid grid-cols-3 gap-2">
                {TRACKS.map(([id, icon, label]) => (
                  <button key={id} onClick={() => setTrack(id)} aria-pressed={track === id} className={opt(track === id)}>
                    <div className="text-2xl" aria-hidden>{icon}</div>{label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold">Your daily rhythm</h2>
            <div role="group" aria-label="Tasks per day">
              <p className="mb-2 text-sm text-mist">How many tasks do you want to finish each day?</p>
              <div className="grid grid-cols-4 gap-2">{[2, 3, 5, 8].map((n) => <button key={n} onClick={() => setGoal(n)} aria-pressed={goal === n} className={opt(goal === n)}>{n}</button>)}</div>
            </div>
            <div role="group" aria-label="Study time">
              <p className="mb-2 text-sm text-mist">How much time can you study on a normal day?</p>
              <div className="grid grid-cols-4 gap-2">{[60, 120, 180, 240].map((n) => <button key={n} onClick={() => setMinutes(n)} aria-pressed={minutes === n} className={opt(minutes === n)}>{n / 60} h</button>)}</div>
            </div>
            <p className="text-xs text-mist">The weekly planner uses this to fit tasks into your week.</p>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold">Make it yours</h2>
            <div role="group" aria-label="Theme" className="grid grid-cols-2 gap-2">
              {THEMES.map((t) => (
                <button key={t.id} onClick={() => { setTheme(t.id); applyAppearance(t.id, profile.accent) }} aria-pressed={theme === t.id}
                  className={`rounded-xl border-2 p-2 text-left ${theme === t.id ? 'border-teal' : 'border-reef'}`}>
                  <div className="h-8 rounded-lg" style={{ background: t.bg }}><div className="h-2 w-1/3 translate-y-3 translate-x-2 rounded" style={{ background: t.accent }} /></div>
                  <div className="mt-1 text-sm">{theme === t.id ? '✓ ' : ''}{t.label}</div>
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={remind} onChange={(e) => setRemind(e.target.checked)} className="accent-teal" /> Remind me about pending tasks</label>
            {remind && <label className="block text-sm text-mist">Reminder time<input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="field mt-1 !w-auto" /></label>}
          </div>
        )}

        {error && <ErrorNote message={error} />}
        {local && <button className="btn-ghost" onClick={() => onDone(local)}>Continue anyway</button>}

        <div className="flex items-center justify-between gap-2">
          <button className="text-sm text-mist underline" onClick={skip}>Skip for now</button>
          <div className="flex gap-2">
            {step > 0 && <button className="btn-ghost" onClick={() => setStep(step - 1)}>Back</button>}
            {step < 2 ? <button className="btn-primary" onClick={() => setStep(step + 1)}>Next</button>
              : <button className="btn-primary" disabled={busy} onClick={finish}>{busy ? 'Saving…' : 'Finish setup'}</button>}
          </div>
        </div>
      </div>
    </main>
  )
}
