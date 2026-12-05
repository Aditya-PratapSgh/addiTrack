import { useState } from 'react'
import { greeting, quoteFor } from '../lib/welcome'
import { todayYMD } from '../lib/dates'

export default function Welcome({ name, now, streak, onSettings }: { name: string; now: Date; streak: number; onSettings: () => void }) {
  const [shift, setShift] = useState(0)
  const g = greeting(now.getHours())
  const today = todayYMD()
  const date = now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <section className="hero fade-up" aria-label="Welcome">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-2xl font-extrabold leading-tight sm:text-3xl"><span aria-hidden>{g.icon}</span> {g.text}{name ? `, ${name}` : ''}</h2>
          <p className="mt-1 text-sm opacity-80">{date}</p>
        </div>
        {streak > 0 && <span className="hero-chip shrink-0" title="Days in a row you met your daily goal">🔥 {streak} day{streak === 1 ? '' : 's'}</span>}
      </div>
      <figure className="mt-4 flex items-start gap-3">
        <blockquote className="min-w-0 flex-1 text-base font-medium leading-snug sm:text-lg">“{quoteFor(today, shift)}”</blockquote>
        <button onClick={() => setShift((s) => s + 1)} aria-label="Show another quote" title="Another quote" className="hero-chip shrink-0 !px-2.5">↻</button>
      </figure>
      {!name && <p className="mt-3 text-xs opacity-80">Tip: <button className="underline" onClick={onSettings}>add your name in Settings</button> to personalise this greeting.</p>}
    </section>
  )
}
