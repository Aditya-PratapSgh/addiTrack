import { useState } from 'react'
import type { Task } from '../types'

interface Props {
  task: Task
  onToggle: (t: Task) => void
  onRename: (t: Task, title: string) => void
  onDelete: (t: Task) => void
}

export default function TaskItem({ task, onToggle, onRename, onDelete }: Props) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(task.title)

  function save() {
    const title = draft.trim()
    if (title && title !== task.title) onRename(task, title)
    else setDraft(task.title)
    setEditing(false)
  }

  return (
    <li className="flex items-center gap-3 rounded-xl bg-abyss border border-reef px-3 py-3">
      <input
        type="checkbox" checked={task.completed} onChange={() => onToggle(task)}
        aria-label={task.completed ? 'Mark as pending' : 'Mark as done'}
        className="h-5 w-5 shrink-0 accent-teal cursor-pointer"
      />

      {editing ? (
        <input
          autoFocus value={draft} onChange={(e) => setDraft(e.target.value)}
          onBlur={save}
          onKeyDown={(e) => {
            if (e.key === 'Enter') save()
            if (e.key === 'Escape') { setDraft(task.title); setEditing(false) }
          }}
          className="flex-1 min-w-0 rounded-md bg-deep border border-teal px-2 py-1 text-foam"
        />
      ) : (
        <span className={`flex-1 min-w-0 break-words ${task.completed ? 'line-through text-mist' : ''}`}>
          {task.title}
        </span>
      )}

      {!editing && (
        <div className="flex gap-1 text-sm shrink-0">
          <button onClick={() => setEditing(true)} className="rounded-md px-2 py-1 text-mist hover:text-teal">Edit</button>
          <button
            onClick={() => { if (confirm('Delete this task permanently?')) onDelete(task) }}
            className="rounded-md px-2 py-1 text-mist hover:text-red-300"
          >
            Delete
          </button>
        </div>
      )}
    </li>
  )
}
