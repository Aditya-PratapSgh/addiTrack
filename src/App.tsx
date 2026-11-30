import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { isConfigured, supabase } from './lib/supabase'
import Auth from './components/Auth'
import Tracker from './components/Tracker'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isConfigured) { setLoading(false); return }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  if (!isConfigured) {
    return (
      <Shell>
        <div className="rounded-2xl bg-abyss border border-reef p-6">
          <h1 className="text-xl font-semibold mb-2">Supabase is not configured</h1>
          <p className="text-mist">
            Open <code className="text-teal">src/lib/config.ts</code> and paste your Supabase Project URL and anon public key
            (Supabase → Project Settings → API), then save and redeploy.
          </p>
        </div>
      </Shell>
    )
  }

  if (loading) return <Shell><p className="text-mist text-center mt-20">Loading…</p></Shell>

  if (!session) return <Shell><Auth /></Shell>

  return (
    <Shell>
      <header className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold tracking-tight">addi<span className="text-teal">Track</span></h1>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-mist hidden sm:inline truncate max-w-[200px]">{session.user.email}</span>
          <button
            onClick={() => supabase.auth.signOut()}
            className="rounded-lg border border-reef px-3 py-1.5 text-mist hover:text-foam hover:border-teal"
          >
            Log out
          </button>
        </div>
      </header>
      <Tracker userId={session.user.id} />
    </Shell>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-xl px-4 py-6 sm:py-10">{children}</div>
}
