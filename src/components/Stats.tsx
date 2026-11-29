import type { Task } from '../types'

export function countTasks(tasks: Task[]) {
  const done = tasks.filter((t) => t.completed).length
  return { total: tasks.length, done, pending: tasks.length - done }
}

export default function Stats({ tasks }: { tasks: Task[] }) {
  const { total, done, pending } = countTasks(tasks)
  const items = [
    { label: 'Total', value: total },
    { label: 'Completed', value: done },
    { label: 'Pending', value: pending },
  ]
  return (
    <div className="grid grid-cols-3 gap-3">
      {items.map((i) => (
        <div key={i.label} className="rounded-xl bg-tide px-3 py-3 text-center">
          <div className="text-2xl font-bold text-teal">{i.value}</div>
          <div className="text-xs text-mist">{i.label}</div>
        </div>
      ))}
    </div>
  )
}
