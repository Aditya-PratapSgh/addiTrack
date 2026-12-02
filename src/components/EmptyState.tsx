export default function EmptyState({ icon, title, hint, action }: { icon: string; title: string; hint?: string; action?: { label: string; onClick: () => void } }) {
  return (
    <div className="rounded-2xl border border-dashed border-reef px-4 py-8 text-center">
      <div className="text-4xl" aria-hidden>{icon}</div>
      <h3 className="mt-2 font-semibold">{title}</h3>
      {hint && <p className="mx-auto mt-1 max-w-sm text-sm text-mist">{hint}</p>}
      {action && <button onClick={action.onClick} className="btn-primary mt-4">{action.label}</button>}
    </div>
  )
}
