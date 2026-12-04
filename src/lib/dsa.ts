// Pure logic for the DSA Pattern Mastery module. No network calls here: everything is
// calculated from your real progress rows, so nothing is invented.
import { DSA_SHEET } from '../data/dsaSheet'
import { PATTERNS, PATTERN_OVERRIDE, SECTION_TO_PATTERN, STARTERS, type PatternId, type PatternInfo } from '../data/dsaPatterns'
import type { SheetLink } from '../data/sheetTypes'
import type { DsaProblem, SheetProgress } from '../types'
import { parseYMD, shiftDay } from './dates'

export type Difficulty = 'Easy' | 'Medium' | 'Hard'
export type Platform = 'LeetCode' | 'GeeksforGeeks' | 'Codeforces' | 'Other'
export type DiffKey = Difficulty | 'Unrated'
export const PATTERN_BY_ID = Object.fromEntries(PATTERNS.map((p) => [p.id, p])) as Record<PatternId, PatternInfo>
export const isPatternId = (v: string): v is PatternId => v in PATTERN_BY_ID

// ---------- links ----------
export const safeHttpUrl = (u: string) => (/^https?:\/\//i.test(u.trim()) ? u.trim() : '')
export function detectPlatform(url: string): Platform {
  const u = url.toLowerCase()
  if (u.includes('leetcode.com')) return 'LeetCode'
  if (u.includes('geeksforgeeks.org')) return 'GeeksforGeeks'
  if (u.includes('codeforces.com')) return 'Codeforces'
  return 'Other'
}

// ---------- revision schedule (same spaced repetition as the Revision page) ----------
export const REVISION_INTERVALS = [1, 3, 7, 14, 30, 60]
export const nextRevisionDate = (today: string, count: number) =>
  shiftDay(today, REVISION_INTERVALS[Math.min(Math.max(count, 1) - 1, REVISION_INTERVALS.length - 1)])
export const daysBetween = (from: string, to: string) => Math.max(0, Math.round((parseYMD(to).getTime() - parseYMD(from).getTime()) / 86400000))

// ---------- the built-in library (sheet + starters) ----------
interface BuiltinDef { id: string; source: 'sheet' | 'starter'; title: string; pattern: PatternId; difficulty?: Difficulty; links: SheetLink[]; tag?: string }
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export const BUILTIN: BuiltinDef[] = [
  ...DSA_SHEET.flatMap((sec) => sec.problems.map((p): BuiltinDef => ({
    id: p.id, source: 'sheet', title: p.title, pattern: PATTERN_OVERRIDE[p.id] ?? SECTION_TO_PATTERN[sec.id],
    difficulty: p.difficulty, links: p.links, tag: p.tag,
  }))),
  ...STARTERS.map((s): BuiltinDef => ({
    id: `starter/${s.pattern}/${slug(s.title)}`, source: 'starter', title: s.title, pattern: s.pattern, difficulty: s.difficulty,
    links: [{ url: `https://leetcode.com/problems/${s.slug}/`, label: 'LeetCode', kind: 'practice' }],
  })),
]

// ---------- one shape for everything the UI shows ----------
export interface DsaItem {
  key: string                      // "s:<id>" for library problems, "c:<uuid>" for your own
  id: string
  source: 'sheet' | 'starter' | 'custom'
  title: string
  pattern: PatternId
  difficulty: Difficulty | null    // your rating, else the sheet's, else null (shown as "Unrated")
  userDifficulty: Difficulty | null
  links: SheetLink[]
  platform: Platform | null
  solved: boolean; solvedOn: string | null
  revise: boolean; revisionCount: number; nextRevision: string | null; lastRevised: string | null
  note: string
  tag?: string
}

export function buildItems(progress: SheetProgress[], custom: DsaProblem[]): DsaItem[] {
  const prog = new Map(progress.filter((r) => r.sheet === 'dsa').map((r) => [r.problem_id, r]))
  const items: DsaItem[] = BUILTIN.map((d) => {
    const r = prog.get(d.id)
    return {
      key: `s:${d.id}`, id: d.id, source: d.source, title: d.title, pattern: d.pattern,
      difficulty: r?.difficulty ?? d.difficulty ?? null, userDifficulty: r?.difficulty ?? null,
      links: d.links, platform: d.links[0] ? detectPlatform(d.links[0].url) : null,
      solved: !!r?.solved, solvedOn: r?.solved_on ?? null, revise: !!r?.revise,
      revisionCount: r?.revision_count ?? 0, nextRevision: r?.next_revision ?? null, lastRevised: r?.last_revised ?? null,
      note: r?.note ?? '', tag: d.tag,
    }
  })
  for (const c of custom) {
    const url = safeHttpUrl(c.url)
    items.push({
      key: `c:${c.id}`, id: c.id, source: 'custom', title: c.title, pattern: isPatternId(c.pattern) ? c.pattern : 'arrays',
      difficulty: c.difficulty, userDifficulty: c.difficulty,
      links: url ? [{ url, label: c.platform, kind: 'practice' }] : [], platform: url ? c.platform : null,
      solved: c.solved, solvedOn: c.solved_on, revise: c.revise,
      revisionCount: c.revision_count, nextRevision: c.next_revision, lastRevised: c.last_revised, note: c.note,
    })
  }
  return items
}

export const isDue = (i: DsaItem, today: string) => i.revise && (!i.nextRevision || i.nextRevision <= today)

// ---------- patches (shared by the Patterns page and the Revision page) ----------
export interface ItemPatch {
  solved?: boolean; solvedOn?: string | null; revise?: boolean; revisionCount?: number
  nextRevision?: string | null; lastRevised?: string | null; note?: string; difficulty?: Difficulty | null
  // only for your own problems:
  title?: string; url?: string; platform?: Platform; pattern?: PatternId
}
const MAP: Record<keyof ItemPatch, string> = {
  solved: 'solved', solvedOn: 'solved_on', revise: 'revise', revisionCount: 'revision_count', nextRevision: 'next_revision',
  lastRevised: 'last_revised', note: 'note', difficulty: 'difficulty', title: 'title', url: 'url', platform: 'platform', pattern: 'pattern',
}
const SHEET_COLUMNS = new Set(['solved', 'solved_on', 'revise', 'revision_count', 'next_revision', 'last_revised', 'note', 'difficulty'])

/** Column names used in the database. Pass sheetOnly=true for library problems (no title/url/pattern columns). */
export function toRowPatch(patch: ItemPatch, sheetOnly = false): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const k of Object.keys(patch) as (keyof ItemPatch)[]) {
    const col = MAP[k]
    if (patch[k] !== undefined && (!sheetOnly || SHEET_COLUMNS.has(col))) out[col] = patch[k]
  }
  return out
}
/** The values an undo should put back: the same keys, read from the item as it was before. */
export function revertPatch(item: DsaItem, patch: ItemPatch): ItemPatch {
  const out: Record<string, unknown> = {}
  for (const k of Object.keys(patch) as (keyof ItemPatch)[]) {
    out[k] = k === 'url' ? (item.links[0]?.url ?? '') : k === 'difficulty' ? item.userDifficulty : (item as unknown as Record<string, unknown>)[k]
  }
  return out as ItemPatch
}
export function patchProgressRows(rows: SheetProgress[], item: DsaItem, patch: ItemPatch, empty: (id: string) => SheetProgress): SheetProgress[] {
  const existing = rows.find((r) => r.sheet === 'dsa' && r.problem_id === item.id) ?? empty(item.id)
  const next = { ...existing, ...toRowPatch(patch, true) } as SheetProgress
  return [...rows.filter((r) => !(r.sheet === 'dsa' && r.problem_id === item.id)), next]
}
export const patchCustomRows = (rows: DsaProblem[], item: DsaItem, patch: ItemPatch): DsaProblem[] =>
  rows.map((c) => (c.id === item.id ? ({ ...c, ...toRowPatch(patch) } as DsaProblem) : c))

// ---------- statistics (all counted from real rows) ----------
const WEIGHT: Record<DiffKey, number> = { Easy: 1, Medium: 2, Hard: 3, Unrated: 1.5 }
export interface PatternStat {
  id: PatternId; total: number; solved: number; unsolved: number; revise: number; due: number; completion: number
  byDiff: Record<DiffKey, { total: number; solved: number }>
  weightedDone: number; weightedTotal: number; lastActivity: string | null
}
const newByDiff = () => ({ Easy: { total: 0, solved: 0 }, Medium: { total: 0, solved: 0 }, Hard: { total: 0, solved: 0 }, Unrated: { total: 0, solved: 0 } })

export function patternStats(items: DsaItem[], today: string): PatternStat[] {
  return PATTERNS.map((p) => {
    const list = items.filter((i) => i.pattern === p.id)
    const byDiff = newByDiff()
    let wd = 0, wt = 0
    let last: string | null = null
    for (const i of list) {
      const k: DiffKey = i.difficulty ?? 'Unrated'
      byDiff[k].total++; wt += WEIGHT[k]
      if (i.solved) { byDiff[k].solved++; wd += WEIGHT[k] }
      for (const d of [i.solved ? i.solvedOn : null, i.lastRevised]) if (d && (!last || d > last)) last = d
    }
    const solved = list.filter((i) => i.solved).length
    return {
      id: p.id, total: list.length, solved, unsolved: list.length - solved, revise: list.filter((i) => i.revise).length,
      due: list.filter((i) => isDue(i, today)).length, completion: list.length ? Math.round((solved / list.length) * 100) : 0,
      byDiff, weightedDone: wd, weightedTotal: wt, lastActivity: last,
    }
  })
}

export function overall(items: DsaItem[], today: string) {
  const solved = items.filter((i) => i.solved).length
  return {
    total: items.length, solved, unsolved: items.length - solved, revise: items.filter((i) => i.revise).length,
    due: items.filter((i) => isDue(i, today)).length, completion: items.length ? Math.round((solved / items.length) * 100) : 0,
    last7: items.filter((i) => i.solved && i.solvedOn && i.solvedOn > shiftDay(today, -7) && i.solvedOn <= today).length,
  }
}

/** Problems solved per week (real "solved on" dates), oldest first. */
export function weeklyActivity(items: DsaItem[], today: string, weeks = 8) {
  return Array.from({ length: weeks }, (_, k) => {
    const back = weeks - 1 - k
    const end = shiftDay(today, -7 * back), start = shiftDay(end, -6)
    return { label: back === 0 ? 'Now' : `-${back}w`, value: items.filter((i) => i.solved && i.solvedOn && i.solvedOn >= start && i.solvedOn <= end).length }
  })
}

// ---------- mastery ----------
export type MasteryLevel = 'No problems' | 'Not started' | 'Beginner' | 'Developing' | 'Proficient' | 'Mastered'
export interface Mastery {
  level: MasteryLevel; score: number | null; daysSince: number | null
  parts: { completion: number; recency: number; revisionHealth: number } | null; reasons: string[]
}

/**
 * Mastery = difficulty-weighted completion (Easy 1, Medium 2, Hard 3, Unrated 1.5)
 *           x a freshness factor between 50% and 100%:
 *             50% base + 30% recency (last solve or revision: <=7d 100%, <=21d 70%, <=45d 40%, older 10%)
 *                      + 20% revision health (1 minus the share of solved problems whose revision is due).
 * Completion is the base, so doing almost nothing can never score high. Practising recently and keeping
 * revisions up to date keeps the score at its full value; neglect lowers it by up to half.
 * A level also needs enough solved problems, so a couple of easy wins can never read as "Mastered".
 */
export function mastery(s: PatternStat, today: string): Mastery {
  const daysSince = s.lastActivity ? daysBetween(s.lastActivity, today) : null
  const reasons = [`${s.solved} of ${s.total} solved (${s.completion}%)`]
  reasons.push(daysSince === null ? 'No activity yet' : daysSince === 0 ? 'Last activity: today' : `Last activity: ${daysSince} day${daysSince === 1 ? '' : 's'} ago`)
  if (s.due > 0) reasons.push(`${s.due} revision${s.due === 1 ? '' : 's'} due`)
  if (s.total === 0) return { level: 'No problems', score: null, daysSince, parts: null, reasons: ['No problems in this pattern yet'] }
  if (s.solved === 0) return { level: 'Not started', score: null, daysSince, parts: null, reasons }
  const completion = s.weightedTotal ? s.weightedDone / s.weightedTotal : 0
  const recency = daysSince === null ? 0 : daysSince <= 7 ? 1 : daysSince <= 21 ? 0.7 : daysSince <= 45 ? 0.4 : 0.1
  const revisionHealth = 1 - Math.min(1, s.due / s.solved)
  const score = Math.round(100 * completion * (0.5 + 0.3 * recency + 0.2 * revisionHealth))
  const need = (n: number) => Math.min(n, s.total)
  const level: MasteryLevel = score >= 75 && s.solved >= need(10) ? 'Mastered'
    : score >= 50 && s.solved >= need(6) ? 'Proficient' : score >= 25 && s.solved >= need(3) ? 'Developing' : 'Beginner'
  return { level, score, daysSince, parts: { completion, recency, revisionHealth }, reasons }
}

// ---------- what to practise next ----------
export interface Suggestion {
  id: string; patternId: PatternId; kind: 'revise' | 'stale' | 'low' | 'start' | 'add'
  title: string; reason: string; problem?: DsaItem; priority: number
}

/** The next unsolved problem for a pattern, starting easier until you have a few Easy/Medium solves. */
export function pickNext(list: DsaItem[]): DsaItem | undefined {
  const todo = list.filter((i) => !i.solved)
  if (!todo.length) return undefined
  const solvedOf = (d: Difficulty) => list.filter((i) => i.solved && i.difficulty === d).length
  const order: (Difficulty | null)[] = solvedOf('Easy') < 3 ? ['Easy', 'Medium', 'Hard', null]
    : solvedOf('Medium') < 3 ? ['Medium', 'Easy', 'Hard', null] : ['Medium', 'Hard', 'Easy', null]
  for (const d of order) { const f = todo.find((i) => i.difficulty === d); if (f) return f }
  return todo[0]
}

export function suggestions(stats: PatternStat[], items: DsaItem[], today: string, max = 5): Suggestion[] {
  const out: Suggestion[] = []
  for (const s of stats) {
    const name = PATTERN_BY_ID[s.id].name
    const list = items.filter((i) => i.pattern === s.id)
    const m = mastery(s, today)
    if (s.total === 0) { out.push({ id: `${s.id}:add`, patternId: s.id, kind: 'add', title: `Add your first ${name} problem`, reason: 'No problems in this pattern yet.', priority: 0.5 }); continue }
    if (s.unsolved === 0 && s.due === 0) continue
    if (s.due > 0 && s.solved > 0) { out.push({ id: `${s.id}:revise`, patternId: s.id, kind: 'revise', title: `Revise ${name}`, reason: `${s.due} problem${s.due === 1 ? '' : 's'} due for revision.`, priority: 4 }); continue }
    if (s.solved === 0) { out.push({ id: `${s.id}:start`, patternId: s.id, kind: 'start', title: `Start ${name}`, reason: `0 of ${s.total} solved so far.`, problem: pickNext(list), priority: 1 }); continue }
    if (m.daysSince !== null && m.daysSince > 14 && s.unsolved > 0)
      { out.push({ id: `${s.id}:stale`, patternId: s.id, kind: 'stale', title: `Get back to ${name}`, reason: `No ${name} practice for ${m.daysSince} days.`, problem: pickNext(list), priority: 3 }); continue }
    if (s.completion < 40 && s.unsolved > 0)
      out.push({ id: `${s.id}:low`, patternId: s.id, kind: 'low', title: `Keep going with ${name}`, reason: `Only ${s.completion}% complete (${s.solved}/${s.total}).`, problem: pickNext(list), priority: 2 })
  }
  return out.sort((a, b) => b.priority - a.priority || (stats.find((s) => s.id === a.patternId)!.completion - stats.find((s) => s.id === b.patternId)!.completion)).slice(0, max)
}
