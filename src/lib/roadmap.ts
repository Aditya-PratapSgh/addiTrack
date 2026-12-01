import { supabase } from './supabase'
import type { RoadmapItem } from '../types'

export type NewItem = Pick<RoadmapItem, 'track' | 'day_no' | 'title' | 'description' | 'difficulty' | 'resource_url' | 'position'>
export type ItemPatch = Partial<Pick<RoadmapItem, 'title' | 'description' | 'difficulty' | 'resource_url' | 'day_no' | 'position' | 'completed' | 'needs_revision' | 'notes' | 'important_points' | 'revision_count' | 'next_revision' | 'last_revised'>>

export async function fetchItems(track: string): Promise<RoadmapItem[]> {
  const { data, error } = await supabase.from('roadmap_items').select('*').eq('track', track)
    .order('day_no', { ascending: true }).order('position', { ascending: true }).order('created_at', { ascending: true })
  if (error) throw error
  return data as RoadmapItem[]
}
export async function addItem(item: NewItem): Promise<RoadmapItem> {
  const { data, error } = await supabase.from('roadmap_items').insert(item).select().single()
  if (error) throw error
  return data as RoadmapItem
}
export async function updateItem(id: string, patch: ItemPatch) {
  const { error } = await supabase.from('roadmap_items').update(patch).eq('id', id)
  if (error) throw error
}
export async function deleteItem(id: string) {
  const { error } = await supabase.from('roadmap_items').delete().eq('id', id)
  if (error) throw error
}

export async function fetchAllItems(): Promise<RoadmapItem[]> {
  const { data, error } = await supabase.from('roadmap_items').select('*')
    .order('track', { ascending: true }).order('day_no', { ascending: true })
  if (error) throw error
  return data as RoadmapItem[]
}
