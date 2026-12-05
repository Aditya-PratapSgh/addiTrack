import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { isConfigured, supabase } from './lib/supabase'
import Auth from './components/Auth'
import Tracker from './components/Tracker'
import ErrorBoundary from './components/ErrorBoundary'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isConfigured) { setLoading(false); return }
    supabase.auth.getSession()
      .then(({ data }) => setSession(data.session))
      .catch(() => setSession(null))
      .finally(() => setLoading(false))
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  if (!isConfigured) {
    return (
      <Shell>
        <div className="card mt-10">
          <h1 className="text-xl font-semibold mb-2">Supabase is not configured</h1>
          <p className="text-mist">
            Open <code className="text-teal">src/lib/config.ts</code> and paste your Supabase Project URL and anon public key
            (Supabase → Project Settings → API), then save and redeploy.
          </p>
        </div>
      </Shell>
    )
  }

  if (loading) return <Shell><p className="text-mist text-center mt-24 animate-pulse">Loading…</p></Shell>
  if (!session) return <ErrorBoundary><Auth /></ErrorBoundary>

  const email = session.user.email ?? ''
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <header className="topbar">
        <div className="topbar-inner mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl text-lg" style={{ background: 'linear-gradient(135deg,var(--color-teal),var(--color-teal-dim))' }}>🌊</span>
            <h1 className="text-xl font-bold tracking-tight">addi<span className="text-teal">Track</span></h1>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span title={email} className="grid h-9 w-9 place-items-center rounded-full bg-tide font-semibold text-teal uppercase">{email.charAt(0) || '?'}</span>
            <button onClick={() => supabase.auth.signOut()} className="btn-ghost !py-1.5">Log out</button>
          </div>
        </div>
      </header>
      <Shell><ErrorBoundary><Tracker userId={session.user.id} /></ErrorBoundary></Shell>
    </>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="shell mx-auto w-full max-w-3xl px-4 pt-5 pb-28 sm:pb-12">{children}</div>
}
