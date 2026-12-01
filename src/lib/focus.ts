import { supabase } from './supabase'
import type { FocusSession } from '../types'

export async function fetchSessions(limit: number): Promise<FocusSession[]> {
  const { data, error } = await supabase.from('focus_sessions').select('*')
    .order('completed_at', { ascending: false }).limit(limit)
  if (error) throw error
  return data as FocusSession[]
}
export async function addSession(label: string, minutes: number): Promise<FocusSession> {
  const { data, error } = await supabase.from('focus_sessions').insert({ label, minutes }).select().single()
  if (error) throw error
  return data as FocusSession
}
