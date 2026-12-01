import { useState } from 'react'
import type { Profile } from '../types'
import { saveProfile } from '../lib/profile'
import { supabase } from '../lib/supabase'
import { applyAppearance } from '../lib/theme'
import ExportBackup from './ExportBackup'
import Appearance from './Appearance'

export default function Settings({ profile, onChange }: { profile: Profile; onChange: (p: Profile) => void }) {
  const [username, setUsername] = useState(profile.username)
  const [goal, setGoal] = useState(String(profile.daily_goal))
  const [pw, setPw] = useState('')
  const [msg, setMsg] = useState('')
  const [reminders, setReminders] = useState(localStorage.getItem('additrack_reminders') === '1')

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

  async function toggleReminders(on: boolean) {
    if (on) {
      if (!('Notification' in window)) return setMsg('This browser does not support notifications.')
      if ((await Notification.requestPermission()) !== 'granted') return setMsg('Notification permission was denied.')
    }
    localStorage.setItem('additrack_reminders', on ? '1' : '0')
    setReminders(on)
  }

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
          <input type="checkbox" checked={reminders} onChange={(e) => toggleReminders(e.target.checked)} className="accent-teal" />
          Browser reminder for pending tasks (shows when you open the site)
        </label>
      </div>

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
