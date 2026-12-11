export type Priority = 'low' | 'medium' | 'high'

export interface Task {
  id: string
  user_id: string
  title: string
  task_date: string // YYYY-MM-DD
  completed: boolean
  postponed_count: number
  archived: boolean
  priority: Priority
  due_time: string | null // 'HH:MM:SS' from the database
  created_at: string
}

export interface RoadmapItem {
  id: string
  user_id: string
  track: 'DSA' | 'Full Stack'
  day_no: number
  title: string
  description: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  resource_url: string
  completed: boolean
  needs_revision: boolean
  notes: string
  important_points: string
  position: number
  revision_count: number
  next_revision: string | null
  last_revised: string | null
  created_at: string
}

export type ThemeId = 'dark-ocean' | 'light-minimal' | 'midnight-amoled' | 'forest' | 'lavender' | 'sunset' | 'system'
export type AccentId = '' | 'teal' | 'blue' | 'violet' | 'pink' | 'orange' | 'green'

export interface Profile {
  user_id: string
  username: string
  theme: ThemeId
  accent: AccentId
  daily_goal: number
  weekly_goal: number
  daily_minutes: number
  onboarded: boolean
  focus_track: 'DSA' | 'Full Stack' | 'both'
}

export interface FocusSession {
  id: string
  user_id: string
  label: string
  minutes: number
  completed_at: string
}

export interface Mistake {
  id: string; user_id: string; title: string; topic: string; reason: string
  correct_approach: string; needs_revision: boolean; last_revised: string | null; created_at: string
}
export interface Skill {
  id: string; user_id: string; track: 'DSA' | 'Full Stack'; name: string
  level: 'Beginner' | 'Intermediate' | 'Advanced'; created_at: string
}
export interface Project { id: string; user_id: string; name: string; description: string; created_at: string }
export type Stage = 'Planning' | 'UI' | 'API' | 'Database' | 'Testing' | 'Deployment'
export interface ProjectStep {
  id: string; user_id: string; project_id: string; stage: Stage; title: string; completed: boolean; created_at: string
}

export interface Resource { id: string; user_id: string; item_id: string; kind: 'link' | 'video' | 'practice'; title: string; url: string; created_at: string }
export interface MockRound { id: string; user_id: string; total: number; solved: number; minutes: number; created_at: string }
export interface StudyGroup {
  id: string; owner_id: string; name: string; goal: string; challenge: string
  challenge_target: number; invite_code: string; created_at: string
}
export interface GroupMember { group_id: string; user_id: string; display_name: string; joined_at: string }
export interface GroupPost {
  id: string; group_id: string; user_id: string; author_name: string; kind: 'update' | 'progress'
  body: string; tasks_done: number | null; week_start: string | null; created_at: string
}

export interface SheetProgress {
  sheet: 'dsa' | 'fullstack'; problem_id: string; solved: boolean; solved_on: string | null
  revise: boolean; note: string; updated_at: string
  difficulty: 'Easy' | 'Medium' | 'Hard' | null
  revision_count: number; next_revision: string | null; last_revised: string | null
}
export interface TaskTemplate { id: string; user_id: string; title: string; created_at: string }

export interface DsaProblem {
  id: string; user_id: string; title: string; pattern: string
  difficulty: 'Easy' | 'Medium' | 'Hard'; url: string
  platform: 'LeetCode' | 'GeeksforGeeks' | 'Codeforces' | 'Other'
  note: string; solved: boolean; solved_on: string | null; revise: boolean
  revision_count: number; next_revision: string | null; last_revised: string | null; created_at: string
}
export interface RevisionLog { id: string; source: 'roadmap' | 'sheet' | 'custom'; ref_id: string; revised_on: string; created_at: string }

export interface ScheduleItem {
  id: string; user_id: string; kind: 'activity' | 'habit'; title: string
  start_time: string | null; end_time: string | null; days: number[]; created_at: string
  category?: string | null; start_date?: string | null; end_date?: string | null
}
export type OccStatus = 'done' | 'skipped' | 'removed'
