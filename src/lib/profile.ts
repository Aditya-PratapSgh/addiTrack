import { supabase } from './supabase'
import type { Profile } from '../types'

export const defaultProfile = (userId: string): Profile => ({ user_id: userId, username: '', theme: 'dark', daily_goal: 3 })

export async function getProfile(userId: string): Promise<Profile> {
  const { data, error } = await supabase.from('profiles').select('*').eq('user_id', userId).maybeSingle()
  if (error) throw error
  return (data as Profile | null) ?? defaultProfile(userId)
}

export async function saveProfile(p: Profile) {
  const { error } = await supabase.from('profiles').upsert(p)
  if (error) throw error
}
