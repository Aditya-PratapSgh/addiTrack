import { useState } from 'react'
import { supabase } from '../lib/supabase'

const PERKS = [
  ['✅', 'Daily tasks, streaks and goals in one place'],
  ['🗺️', 'DSA and Full Stack roadmap with revision reminders'],
  ['⏱️', 'Focus timer, mock interviews and analytics'],
  ['👥', 'Study groups and weekly challenges with friends'],
]

export default function Auth() {
  const [mode, setMode] = useState<'login' | 'signup'>('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setError(''); setInfo('')
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (error) setError(error.message)
      } else {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password })
        if (error) setError(error.message)
        else if (!data.session) setInfo('Account created! Check your email, click the confirmation link, then log in.')
      }
    } catch (err) { setError((err as Error).message || 'Network problem. Please check your internet connection.') }
    setBusy(false)
  }

  const flip = () => { setMode(mode === 'login' ? 'signup' : 'login'); setError(''); setInfo('') }

  return (
    <div className="hero-glow min-h-screen">
      <div className="mx-auto grid w-full max-w-5xl items-center gap-8 px-4 py-8 md:min-h-screen md:grid-cols-2 md:gap-12">
        <div className="fade-up">
          <div className="mb-5 flex items-center gap-2">
            <span className="grid h-11 w-11 place-items-center rounded-xl text-xl" style={{ background: 'linear-gradient(135deg,var(--color-teal),var(--color-teal-dim))' }}>🌊</span>
            <span className="text-2xl font-bold tracking-tight">addi<span className="text-teal">Track</span></span>
          </div>
          <h1 className="text-3xl font-bold leading-tight sm:text-4xl">Track your study and work, <span className="text-teal">every day</span>.</h1>
          <p className="mt-3 text-mist">Create a free account and get started in a minute. Your data is private and only visible to you.</p>
          <ul className="mt-6 space-y-3">
            {PERKS.map(([i, t]) => (
              <li key={t} className="flex items-center gap-3 rounded-xl border border-reef bg-abyss/70 px-4 py-3 text-sm">
                <span className="text-xl">{i}</span><span>{t}</span>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-xs text-mist">🔒 Secure login · 📱 Installable on your phone · 🆓 Free</p>
        </div>

        <form onSubmit={submit} className="card fade-up space-y-4 !p-6 sm:!p-8">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-deep p-1">
            {(['signup', 'login'] as const).map((m) => (
              <button type="button" key={m} onClick={() => { setMode(m); setError(''); setInfo('') }}
                className={`rounded-lg py-2 text-sm font-semibold ${mode === m ? 'bg-teal text-deep' : 'text-mist hover:text-foam'}`}>
                {m === 'signup' ? 'Sign up' : 'Log in'}
              </button>
            ))}
          </div>
          <h2 className="text-lg font-semibold">{mode === 'login' ? 'Welcome back 👋' : 'Create your free account'}</h2>

          <label className="block text-sm text-mist">Email
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="field mt-1 !py-2.5" />
          </label>
          <label className="block text-sm text-mist">Password
            <div className="relative mt-1">
              <input type={show ? 'text' : 'password'} required minLength={6} value={password} placeholder="At least 6 characters"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'} onChange={(e) => setPassword(e.target.value)} className="field !py-2.5 !pr-16" />
              <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-teal">{show ? 'Hide' : 'Show'}</button>
            </div>
          </label>

          {error && <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">{error}</p>}
          {info && <p className="rounded-lg bg-teal/10 px-3 py-2 text-sm text-teal" role="status">{info}</p>}

          <button disabled={busy} className="btn-primary w-full">{busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}</button>
          <p className="text-center text-sm text-mist">
            {mode === 'login' ? 'New here?' : 'Already have an account?'}{' '}
            <button type="button" className="text-teal underline" onClick={flip}>{mode === 'login' ? 'Create an account' : 'Log in'}</button>
          </p>
        </form>
      </div>
    </div>
  )
}
