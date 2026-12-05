import { parseYMD } from './dates'

export function greeting(hour: number): { text: string; icon: string } {
  if (hour >= 5 && hour < 12) return { text: 'Good morning', icon: '🌅' }
  if (hour >= 12 && hour < 17) return { text: 'Good afternoon', icon: '☀️' }
  if (hour >= 17 && hour < 22) return { text: 'Good evening', icon: '🌇' }
  return { text: 'Hello, night owl', icon: '🌙' }
}

// General motivational lines (written for addiTrack, not attributed to anyone).
export const QUOTES = [
  'Small steps, taken daily, beat big plans that never start.',
  'Do the next right thing. Then the one after that.',
  'Progress is quieter than motivation, but it lasts longer.',
  'Finish one task and the whole day feels lighter.',
  'You do not need more time. You need a clear next step.',
  'Consistency turns ordinary days into results.',
  'Start before you feel ready.',
  'Focus on today’s list, not tomorrow’s worry.',
  'A little effort every day adds up faster than you think.',
  'Rest is part of the plan, not a break from it.',
  'Make it easy to begin and the rest follows.',
  'One focused hour beats a distracted afternoon.',
  'Your future self is watching what you do today.',
  'Done is better than perfect, and perfect never ships.',
  'Show up even when it is boring. That is where habits are built.',
  'Plan the day, then protect the plan.',
  'The best time to start was yesterday. The next best is right now.',
  'Break big goals into tasks small enough to finish before lunch.',
  'You are one decision away from a productive day.',
  'Every checked box is proof that you can follow through.',
  'Be patient with progress and strict with your time.',
  'Energy goes where attention goes. Choose carefully.',
  'Tidy plan, calm mind.',
  'Today counts. Make it one you are glad you lived.',
]

export function quoteFor(dateYMD: string, shift = 0): string {
  const d = parseYMD(dateYMD)
  const dayOfYear = Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 86400000)
  return QUOTES[(dayOfYear + shift) % QUOTES.length]
}
