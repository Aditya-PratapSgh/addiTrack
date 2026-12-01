import { supabase } from './supabase'

// Tiny helpers so each feature doesn't repeat the same Supabase boilerplate.
export async function list<T>(table: string, col = 'created_at', asc = true): Promise<T[]> {
  const { data, error } = await supabase.from(table).select('*').order(col, { ascending: asc })
  if (error) throw error
  return data as T[]
}
export async function insert<T>(table: string, row: object): Promise<T> {
  const { data, error } = await supabase.from(table).insert(row).select().single()
  if (error) throw error
  return data as T
}
export async function insertMany<T>(table: string, rows: object[]): Promise<T[]> {
  const { data, error } = await supabase.from(table).insert(rows).select()
  if (error) throw error
  return data as T[]
}
export async function patchRow(table: string, id: string, patch: object) {
  const { error } = await supabase.from(table).update(patch).eq('id', id)
  if (error) throw error
}
export async function removeRow(table: string, id: string) {
  const { error } = await supabase.from(table).delete().eq('id', id)
  if (error) throw error
}
