import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Auth() {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setError(''); setInfo('')
    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError(error.message)
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password })
      if (error) setError(error.message)
      else if (!data.session) setInfo('Account created. Check your email and click the confirmation link, then log in.')
    }
    setBusy(false)
  }

  return (
    <div className="mt-8 sm:mt-16">
      <h1 className="text-4xl font-bold tracking-tight text-center mb-2">addi<span className="text-teal">Track</span></h1>
      <p className="text-mist text-center mb-8">Your daily tasks, saved safely.</p>

      <form onSubmit={submit} className="rounded-2xl bg-abyss border border-reef p-6 space-y-4">
        <h2 className="text-lg font-semibold">{mode === 'login' ? 'Log in' : 'Create your account'}</h2>

        <label className="block text-sm text-mist">
          Email
          <input
            type="email" required autoComplete="email" value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg bg-deep border border-reef px-3 py-2.5 text-foam"
          />
        </label>

        <label className="block text-sm text-mist">
          Password
          <input
            type="password" required minLength={6} value={password}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg bg-deep border border-reef px-3 py-2.5 text-foam"
          />
        </label>

        {error && <p className="text-sm text-red-300" role="alert">{error}</p>}
        {info && <p className="text-sm text-teal">{info}</p>}

        <button
          disabled={busy}
          className="w-full rounded-lg bg-teal py-2.5 font-semibold text-deep hover:bg-teal-dim disabled:opacity-60"
        >
          {busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Sign up'}
        </button>

        <p className="text-sm text-mist text-center">
          {mode === 'login' ? 'New here?' : 'Already have an account?'}{' '}
          <button
            type="button" className="text-teal underline"
            onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(''); setInfo('') }}
          >
            {mode === 'login' ? 'Create an account' : 'Log in'}
          </button>
        </p>
      </form>
    </div>
  )
}
