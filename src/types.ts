export interface Task {
  id: string
  user_id: string
  title: string
  task_date: string // YYYY-MM-DD
  completed: boolean
  created_at: string
}
