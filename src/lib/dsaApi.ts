import { supabase } from './supabase'
import { saveProgress, emptyProgress } from './sheets'
import { insert, list, patchRow, removeRow } from './db'
import type { DsaProblem, RevisionLog, SheetProgress } from '../types'
import { toRowPatch, type DsaItem, type ItemPatch, type Difficulty, type Platform } from './dsa'
import type { PatternId } from '../data/dsaPatterns'

export const fetchCustom = () => list<DsaProblem>('dsa_problems', 'created_at', true)

export interface NewProblem {
  title: string; pattern: PatternId; difficulty: Difficulty; url: string; platform: Platform; note: string
  solved: boolean; solved_on: string | null; revise: boolean; next_revision: string | null
}
export const addCustom = (p: NewProblem) => insert<DsaProblem>('dsa_problems', p)
export const deleteCustom = (id: string) => removeRow('dsa_problems', id)
export async function restoreCustom(p: DsaProblem) {
  const { user_id: _u, ...row } = p // user_id is filled in by the database
  void _u
  const { error } = await supabase.from('dsa_problems').insert(row)
  if (error) throw error
}

export async function fetchRevisionLog(): Promise<RevisionLog[]> {
  const { data, error } = await supabase.from('revision_log').select('*').order('revised_on', { ascending: false }).limit(1000)
  if (error) throw error
  return data as RevisionLog[]
}
export const logRevision = (source: RevisionLog['source'], refId: string, date: string) =>
  insert<RevisionLog>('revision_log', { source, ref_id: refId, revised_on: date })
export const deleteLog = (id: string) => removeRow('revision_log', id)

function rowFromItem(i: DsaItem): SheetProgress {
  return { ...emptyProgress('dsa', i.id), solved: i.solved, solved_on: i.solvedOn, revise: i.revise, note: i.note,
    difficulty: i.userDifficulty, revision_count: i.revisionCount, next_revision: i.nextRevision, last_revised: i.lastRevised }
}

/** Saves a change for either kind of problem: your own (dsa_problems) or a library one (sheet_progress). */
export async function persistItem(userId: string, item: DsaItem, patch: ItemPatch) {
  if (item.source === 'custom') return patchRow('dsa_problems', item.id, toRowPatch(patch))
  return saveProgress(userId, { ...rowFromItem(item), ...toRowPatch(patch, true) } as SheetProgress)
}
