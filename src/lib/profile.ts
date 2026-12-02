import { supabase } from './supabase'
import type { AccentId, Profile, ThemeId } from '../types'

export const defaultProfile = (userId: string): Profile =>
  ({ user_id: userId, username: '', theme: 'dark-ocean', accent: '', daily_goal: 3, weekly_goal: 15, daily_minutes: 120, onboarded: false, focus_track: 'both' })

const LEGACY: Record<string, ThemeId> = { dark: 'dark-ocean', light: 'light-minimal' }

export async function getProfile(userId: string): Promise<Profile> {
  const { data, error } = await supabase.from('profiles').select('*').eq('user_id', userId).maybeSingle()
  if (error) throw error
  if (!data) return defaultProfile(userId)
  const row = data as Profile & { theme: string }
  return { ...row, theme: (LEGACY[row.theme] ?? row.theme) as ThemeId, accent: (row.accent ?? '') as AccentId,
    weekly_goal: row.weekly_goal ?? 15, daily_minutes: row.daily_minutes ?? 120,
    onboarded: row.onboarded ?? true, focus_track: row.focus_track ?? 'both' }
}

export async function saveProfile(p: Profile) {
  const { error } = await supabase.from('profiles').upsert(p)
  if (error) throw error
}
