import { useState } from 'react'
import type { Profile } from '../types'
import { saveProfile } from '../lib/profile'
import { supabase } from '../lib/supabase'
import { applyAppearance } from '../lib/theme'
import ExportBackup from './ExportBackup'
import TextSize from './TextSize'
import { useToast } from './Toast'
import { askNotificationPermission, getReminder, isPaused, pauseUntil, setReminder, showReminder, type ReminderPrefs } from '../lib/reminders'
import { todayYMD } from '../lib/dates'
import Appearance from './Appearance'

export default function Settings({ profile, onChange }: { profile: Profile; onChange: (p: Profile) => void }) {
  const [username, setUsername] = useState(profile.username)
  const [goal, setGoal] = useState(String(profile.daily_goal))
  const [pw, setPw] = useState('')
  const [msg, setMsg] = useState('')
  const toast = useToast()
  const [rem, setRem] = useState<ReminderPrefs>(getReminder())

  async function save(p: Profile): Promise<boolean> {
    try { await saveProfile(p); onChange(p); setMsg('Saved ✓'); return true }
    catch (e) { setMsg((e as Error).message); return false }
  }

  // Preview instantly; if saving fails (e.g. schema_v4.sql not run yet) go back to the old look.
  async function pickAppearance(patch: Partial<Profile>) {
    const next = { ...profile, ...patch }
    applyAppearance(next.theme, next.accent)
    if (!(await save(next))) applyAppearance(profile.theme, profile.accent)
  }

  function saveRem(p: ReminderPrefs) { setReminder(p); setRem(p) }
  async function toggleReminders(on: boolean) {
    if (on) {
      const r = await askNotificationPermission()
      if (r === 'unsupported') setMsg('This browser cannot show notifications. You will see a message inside addiTrack instead.')
      else if (r === 'denied') setMsg('Notifications are blocked in your browser settings. You will see a message inside addiTrack instead.')
    }
    saveRem({ ...rem, enabled: on })
  }
  const paused = isPaused(rem, todayYMD())

  async function changePassword(e: React.FormEvent) {
    e.preventDefault()
    const { error } = await supabase.auth.updateUser({ password: pw })
    setMsg(error ? error.message : 'Password updated ✓')
    if (!error) setPw('')
  }

  return (
    <section className="space-y-5">
      <div className="rounded-2xl bg-abyss border border-reef p-4 space-y-3">
        <h3 className="font-semibold">Profile</h3>
        <label className="block text-sm text-mist">Username
          <input value={username} onChange={(e) => setUsername(e.target.value)} maxLength={30} className="field mt-1" />
        </label>
        <label className="block text-sm text-mist">Daily goal (tasks to complete per day)
          <input type="number" min={1} max={50} value={goal} onChange={(e) => setGoal(e.target.value)} className="field mt-1" />
        </label>
        <button onClick={() => save({ ...profile, username: username.trim(), daily_goal: Math.min(50, Math.max(1, parseInt(goal) || 3)) })}
          className="rounded-lg bg-teal px-4 py-2 font-semibold text-deep">Save</button>
      </div>

      <Appearance profile={profile} onPick={pickAppearance} />

      <div className="rounded-2xl bg-abyss border border-reef p-4 space-y-3">
        <h3 className="font-semibold">Reminders</h3>
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input type="checkbox" checked={rem.enabled} onChange={(e) => toggleReminders(e.target.checked)} className="accent-teal" />
          Remind me about pending tasks
        </label>
        <label className="block text-sm text-mist">Reminder time
          <input type="time" value={rem.time} onChange={(e) => e.target.value && saveRem({ ...rem, time: e.target.value })} className="field mt-1 !w-auto" />
        </label>
        <div className="flex flex-wrap items-center gap-2 text-sm" role="group" aria-label="Pause reminders">
          <span className="text-mist">Pause:</span>
          <button className="chip" onClick={() => saveRem({ ...rem, pausedUntil: pauseUntil(1) })}>Today</button>
          <button className="chip" onClick={() => saveRem({ ...rem, pausedUntil: pauseUntil(3) })}>3 days</button>
          <button className="chip" onClick={() => saveRem({ ...rem, pausedUntil: pauseUntil(7) })}>1 week</button>
          {paused && <button className="chip active" onClick={() => saveRem({ ...rem, pausedUntil: '' })}>Resume</button>}
        </div>
        <p className="text-sm" role="status">
          {!rem.enabled ? 'Reminders are off.' : paused ? `Paused until the end of ${rem.pausedUntil}.` : `You will be reminded at ${rem.time} if tasks are pending.`}
        </p>
        <button className="btn-ghost" onClick={() => showReminder('This is a test reminder from addiTrack.', toast)}>Send a test reminder</button>
        <p className="text-xs text-mist">Reminders appear while addiTrack is open (in a browser tab or as an installed app). A website cannot wake up when it is fully closed.</p>
      </div>

      <TextSize />

      <ExportBackup />

      <form onSubmit={changePassword} className="rounded-2xl bg-abyss border border-reef p-4 space-y-3">
        <h3 className="font-semibold">Account</h3>
        <input type="password" minLength={6} required value={pw} onChange={(e) => setPw(e.target.value)}
          placeholder="New password (min 6 chars)" autoComplete="new-password" className="field" />
        <button className="rounded-lg border border-reef px-4 py-2 text-sm">Change password</button>
      </form>
      {msg && <p className="text-sm text-teal" role="status">{msg}</p>}
    </section>
  )
}
