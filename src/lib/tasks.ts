import { supabase } from './supabase'
import type { Priority, Task } from '../types'

// Every function talks to the real Supabase database.
// Row Level Security makes sure each user only ever sees their own rows.

// Lists hide archived tasks. If the database was not updated yet (no "archived" column), fall back to all tasks.
const noArchivedColumn = (e: { message?: string } | null) => !!e && /archived/i.test(e.message ?? '')

export async function fetchTasksByDate(date: string): Promise<Task[]> {
  const q = () => supabase.from('tasks').select('*').eq('task_date', date).order('created_at', { ascending: true })
  let { data, error } = await q().eq('archived', false)
  if (noArchivedColumn(error)) ({ data, error } = await q())
  if (error) throw error
  return data as Task[]
}

export async function fetchRecentTasks(limit: number): Promise<Task[]> {
  const q = () => supabase.from('tasks').select('*')
    .order('task_date', { ascending: false }).order('created_at', { ascending: true }).limit(limit)
  let { data, error } = await q().eq('archived', false)
  if (noArchivedColumn(error)) ({ data, error } = await q())
  if (error) throw error
  return data as Task[]
}

export interface TaskExtras { priority?: Priority; due_time?: string | null }

export async function addTask(title: string, date: string, extra: TaskExtras = {}): Promise<Task> {
  // user_id is filled in by the database (default auth.uid()).
  // priority / due time are only sent when you set them, so adding a plain task works on any database version.
  const row = { title, task_date: date, ...(extra.priority && extra.priority !== 'medium' ? { priority: extra.priority } : {}), ...(extra.due_time ? { due_time: extra.due_time } : {}) }
  const { data, error } = await supabase
    .from('tasks').insert(row).select().single()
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

export async function setArchived(ids: string[], archived: boolean) {
  if (ids.length === 0) return
  const { error } = await supabase.from('tasks').update({ archived }).in('id', ids)
  if (error) throw error
}

export async function fetchArchived(limit = 300): Promise<Task[]> {
  const { data, error } = await supabase.from('tasks').select('*').eq('archived', true)
    .order('task_date', { ascending: false }).limit(limit)
  if (error) throw error
  return data as Task[]
}

export async function fetchOldCompleted(before: string, limit = 500): Promise<Task[]> {
  const { data, error } = await supabase.from('tasks').select('*').eq('completed', true).eq('archived', false)
    .lt('task_date', before).limit(limit)
  if (error) throw error
  return data as Task[]
}

// Used by "Undo" after a delete: puts the very same task back.
export async function restoreTask(t: Task) {
  const { error } = await supabase.from('tasks').insert({
    id: t.id, title: t.title, task_date: t.task_date, completed: t.completed,
    postponed_count: t.postponed_count ?? 0, archived: t.archived ?? false, created_at: t.created_at,
    ...(t.priority && t.priority !== 'medium' ? { priority: t.priority } : {}), ...(t.due_time ? { due_time: t.due_time } : {}),
  })
  if (error) throw error
}
