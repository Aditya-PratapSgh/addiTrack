import { supabase } from './supabase'
import type { SheetProgress } from '../types'
import type { SheetProblem, SheetSection } from '../data/sheetTypes'

export type SheetId = 'dsa' | 'fullstack'

export async function fetchProgress(): Promise<SheetProgress[]> {
  const { data, error } = await supabase.from('sheet_progress').select('*')
  if (error) throw error
  return data as SheetProgress[]
}

export async function saveProgress(userId: string, row: SheetProgress) {
  // The newer revision/difficulty columns are only sent when they hold a value, so the older
  // Practice page keeps working even before the latest SQL has been run.
  const { revision_count, next_revision, last_revised, difficulty, ...base } = row
  const extra: Record<string, unknown> = {}
  if (revision_count) extra.revision_count = revision_count
  if (next_revision) extra.next_revision = next_revision
  if (last_revised) extra.last_revised = last_revised
  if (difficulty) extra.difficulty = difficulty
  const { error } = await supabase.from('sheet_progress')
    .upsert({ user_id: userId, ...base, ...extra, updated_at: new Date().toISOString() }, { onConflict: 'user_id,sheet,problem_id' })
  if (error) throw error
}

export const emptyProgress = (sheet: SheetId, problem_id: string): SheetProgress =>
  ({ sheet, problem_id, solved: false, solved_on: null, revise: false, note: '', updated_at: '',
     difficulty: null, revision_count: 0, next_revision: null, last_revised: null })

// "Today's problem": the next unsolved one in sheet order (skip = how many the user skipped).
export function nextUnsolved(sections: SheetSection[], solved: Set<string>, skip = 0): { problem: SheetProblem; section: SheetSection } | null {
  const todo: { problem: SheetProblem; section: SheetSection }[] = []
  for (const section of sections) for (const problem of section.problems) if (!solved.has(problem.id)) todo.push({ problem, section })
  return todo.length ? todo[skip % todo.length] : null
}
