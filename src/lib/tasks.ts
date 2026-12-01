import { supabase } from './supabase'
import type { Task } from '../types'

// Every function talks to the real Supabase database.
// Row Level Security makes sure each user only ever sees their own rows.

export async function fetchTasksByDate(date: string): Promise<Task[]> {
  const { data, error } = await supabase
    .from('tasks').select('*').eq('task_date', date).order('created_at', { ascending: true })
  if (error) throw error
  return data as Task[]
}

export async function fetchRecentTasks(limit: number): Promise<Task[]> {
  const { data, error } = await supabase
    .from('tasks').select('*')
    .order('task_date', { ascending: false }).order('created_at', { ascending: true })
    .limit(limit)
  if (error) throw error
  return data as Task[]
}

export async function addTask(title: string, date: string): Promise<Task> {
  // user_id is filled in by the database (default auth.uid()).
  const { data, error } = await supabase
    .from('tasks').insert({ title, task_date: date }).select().single()
  if (error) throw error
  return data as Task
}

export async function updateTask(id: string, patch: Partial<Pick<Task, 'title' | 'completed' | 'task_date' | 'postponed_count'>>) {
  const { error } = await supabase.from('tasks').update(patch).eq('id', id)
  if (error) throw error
}

export async function deleteTask(id: string) {
  const { error } = await supabase.from('tasks').delete().eq('id', id)
  if (error) throw error
}

export async function fetchTasksRange(from: string, to: string): Promise<Task[]> {
  const { data, error } = await supabase
    .from('tasks').select('*').gte('task_date', from).lte('task_date', to)
    .order('task_date', { ascending: true }).order('created_at', { ascending: true })
  if (error) throw error
  return data as Task[]
}

export async function fetchPostponed(): Promise<Task[]> {
  const { data, error } = await supabase.from('tasks').select('*').gt('postponed_count', 0)
    .order('postponed_count', { ascending: false }).limit(8)
  if (error) throw error
  return data as Task[]
}
