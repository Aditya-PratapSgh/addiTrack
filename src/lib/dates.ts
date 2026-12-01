// All dates are plain "YYYY-MM-DD" strings in the user's LOCAL time zone.
const pad = (n: number) => String(n).padStart(2, '0')

export function toYMD(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function todayYMD(): string {
  return toYMD(new Date())
}

export function parseYMD(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function shiftDay(s: string, days: number): string {
  const d = parseYMD(s)
  d.setDate(d.getDate() + days)
  return toYMD(d)
}

export function prettyDate(s: string): string {
  return parseYMD(s).toLocaleDateString(undefined, {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })
}

export function relativeLabel(s: string): string {
  const today = todayYMD()
  if (s === today) return 'Today'
  if (s === shiftDay(today, -1)) return 'Yesterday'
  if (s === shiftDay(today, 1)) return 'Tomorrow'
  return ''
}

// Monday of the week that contains date s (weeks run Monday to Sunday)
export function mondayOf(s: string): string {
  return shiftDay(s, -((parseYMD(s).getDay() + 6) % 7))
}
