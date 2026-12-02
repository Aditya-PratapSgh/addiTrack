import { useEffect } from 'react'
import { fetchTasksByDate } from './tasks'
import { shiftDay, todayYMD } from './dates'

export interface ReminderPrefs { enabled: boolean; time: string; pausedUntil: string }
const KEY = 'additrack_reminder'
const pad = (n: number) => String(n).padStart(2, '0')

export function getReminder(): ReminderPrefs {
  try {
    const r = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (r) return { enabled: !!r.enabled, time: /^\d\d:\d\d$/.test(r.time) ? r.time : '20:00', pausedUntil: typeof r.pausedUntil === 'string' ? r.pausedUntil : '' }
  } catch { /* ignore */ }
  return { enabled: localStorage.getItem('additrack_reminders') === '1', time: '20:00', pausedUntil: '' }
}
export function setReminder(p: ReminderPrefs) { localStorage.setItem(KEY, JSON.stringify(p)) }
export const isPaused = (p: ReminderPrefs, today: string) => !!p.pausedUntil && today <= p.pausedUntil
export const pauseUntil = (days: number) => shiftDay(todayYMD(), days - 1) // 1 = rest of today

export async function askNotificationPermission(): Promise<'granted' | 'denied' | 'unsupported'> {
  if (!('Notification' in window)) return 'unsupported'
  if (Notification.permission === 'granted') return 'granted'
  return (await Notification.requestPermission()) === 'granted' ? 'granted' : 'denied'
}

export function showReminder(body: string, fallback: (msg: string) => void) {
  if ('Notification' in window && Notification.permission === 'granted') new Notification('addiTrack', { body })
  else fallback(body)
}

// Checks every 30 seconds while addiTrack is open. Browsers cannot wake a closed website.
export function useReminders(ready: boolean, notify: (msg: string) => void) {
  useEffect(() => {
    if (!ready) return
    const tick = async () => {
      const p = getReminder()
      if (!p.enabled) return
      const today = todayYMD()
      if (isPaused(p, today)) return
      const now = new Date()
      if (`${pad(now.getHours())}:${pad(now.getMinutes())}` < p.time) return
      if (localStorage.getItem('additrack_notified') === today) return
      try {
        const pending = (await fetchTasksByDate(today)).filter((t) => !t.completed).length
        localStorage.setItem('additrack_notified', today)
        if (pending > 0) showReminder(`You have ${pending} pending task${pending > 1 ? 's' : ''} today.`, notify)
      } catch { /* try again on the next tick */ }
    }
    tick()
    const id = setInterval(tick, 30000)
    return () => clearInterval(id)
  }, [ready, notify])
}
