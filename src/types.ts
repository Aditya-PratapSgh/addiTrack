export interface Task {
  id: string
  user_id: string
  title: string
  task_date: string // YYYY-MM-DD
  completed: boolean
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
  created_at: string
}

export interface Profile {
  user_id: string
  username: string
  theme: 'dark' | 'light'
  daily_goal: number
}
