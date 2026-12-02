export interface SheetLink { url: string; label: string; kind: 'practice' | 'video' | 'article' | 'link' }
export interface SheetProblem {
  id: string
  title: string
  difficulty?: 'Easy' | 'Medium' | 'Hard'
  tag?: string          // e.g. "Challenge", "Homework"
  desc?: string         // short instruction (used by the Full Stack sheet)
  links: SheetLink[]
}
export interface SheetSection { id: string; name: string; problems: SheetProblem[] }
