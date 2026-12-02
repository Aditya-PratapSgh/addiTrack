import { useEffect, useState } from 'react'
import type { Project, ProjectStep, Stage } from '../types'
import { insert, insertMany, list, patchRow, removeRow } from '../lib/db'
import ErrorNote from './ErrorNote'

const STAGES: Stage[] = ['Planning', 'UI', 'API', 'Database', 'Testing', 'Deployment']
const DEFAULT_STEPS: Record<Stage, string> = {
  Planning: 'Define features and scope', UI: 'Design and build the screens', API: 'Build the API endpoints',
  Database: 'Design tables and relations', Testing: 'Test the main flows', Deployment: 'Deploy and verify it live',
}

export default function Projects() {
  const [projects, setProjects] = useState<Project[]>([])
  const [steps, setSteps] = useState<ProjectStep[]>([])
  const [name, setName] = useState('')
  const [withDefaults, setWithDefaults] = useState(true)
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([list<Project>('projects', 'created_at', false), list<ProjectStep>('project_steps')])
      .then(([p, s]) => { setProjects(p); setSteps(s) }).catch((e) => setError(e.message)).finally(() => setLoading(false))
  }, [])

  async function create(e: React.FormEvent) {
    e.preventDefault()
    const n = name.trim()
    if (!n) return
    try {
      const p = await insert<Project>('projects', { name: n })
      const added = withDefaults
        ? await insertMany<ProjectStep>('project_steps', STAGES.map((stage) => ({ project_id: p.id, stage, title: DEFAULT_STEPS[stage] })))
        : []
      setProjects((prev) => [p, ...prev]); setSteps((prev) => [...prev, ...added]); setName('')
    } catch (err) { setError((err as Error).message) }
  }

  async function addStep(p: Project, stage: Stage) {
    const key = `${p.id}:${stage}`
    const title = (drafts[key] ?? '').trim()
    if (!title) return
    try {
      const s = await insert<ProjectStep>('project_steps', { project_id: p.id, stage, title })
      setSteps((prev) => [...prev, s]); setDrafts((d) => ({ ...d, [key]: '' }))
    } catch (err) { setError((err as Error).message) }
  }

  async function toggle(s: ProjectStep) {
    setSteps((prev) => prev.map((x) => (x.id === s.id ? { ...x, completed: !s.completed } : x)))
    try { await patchRow('project_steps', s.id, { completed: !s.completed }) }
    catch (err) { setSteps((prev) => prev.map((x) => (x.id === s.id ? s : x))); setError((err as Error).message) }
  }

  async function removeStep(s: ProjectStep) {
    try { await removeRow('project_steps', s.id); setSteps((prev) => prev.filter((x) => x.id !== s.id)) }
    catch (err) { setError((err as Error).message) }
  }

  async function removeProject(p: Project) {
    if (!confirm(`Delete "${p.name}" and all its steps permanently?`)) return
    try {
      await removeRow('projects', p.id)
      setProjects((prev) => prev.filter((x) => x.id !== p.id)); setSteps((prev) => prev.filter((x) => x.project_id !== p.id))
    } catch (err) { setError((err as Error).message) }
  }

  return (
    <section className="space-y-5">
      <form onSubmit={create} className="rounded-2xl bg-abyss border border-reef p-4 space-y-3">
        <h3 className="font-semibold">New project</h3>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Project name" maxLength={80} className="field" />
        <label className="flex items-center gap-2 text-sm text-mist cursor-pointer">
          <input type="checkbox" checked={withDefaults} onChange={(e) => setWithDefaults(e.target.checked)} className="accent-teal" />
          Start with one step per stage (Planning → Deployment)
        </label>
        <button disabled={!name.trim()} className="w-full rounded-lg bg-teal py-2 font-semibold text-deep disabled:opacity-50">Create project</button>
      </form>

      {error && <ErrorNote message={error} />}
      {loading ? <p className="text-mist text-center">Loading…</p> : projects.length === 0 ? (
        <p className="text-mist text-center py-4">No projects yet.</p>
      ) : projects.map((p) => {
        const mine = steps.filter((s) => s.project_id === p.id)
        const done = mine.filter((s) => s.completed).length
        const pct = mine.length ? Math.round((done / mine.length) * 100) : 0
        return (
          <details key={p.id} className="rounded-2xl bg-abyss border border-reef p-4">
            <summary className="cursor-pointer">
              <span className="font-semibold">{p.name}</span>
              <span className="ml-2 text-sm text-mist">{done}/{mine.length} · {pct}%</span>
              <div className="mt-2 h-2 rounded-full bg-tide overflow-hidden"><div className="h-full bg-teal" style={{ width: `${pct}%` }} /></div>
            </summary>
            {STAGES.map((stage) => {
              const list = mine.filter((s) => s.stage === stage)
              const key = `${p.id}:${stage}`
              return (
                <div key={stage} className="mt-4">
                  <div className="flex justify-between text-sm"><span className="font-medium text-teal">{stage}</span>
                    <span className="text-mist">{list.filter((s) => s.completed).length}/{list.length}</span></div>
                  <ul className="mt-1 space-y-1">
                    {list.map((s) => (
                      <li key={s.id} className="flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={s.completed} onChange={() => toggle(s)} className="h-4 w-4 accent-teal" aria-label={s.title} />
                        <span className={`flex-1 break-words ${s.completed ? 'line-through text-mist' : ''}`}>{s.title}</span>
                        <button onClick={() => removeStep(s)} className="text-xs text-mist hover:text-danger">✕</button>
                      </li>
                    ))}
                  </ul>
                  <form onSubmit={(e) => { e.preventDefault(); addStep(p, stage) }} className="mt-1.5 flex gap-2">
                    <input value={drafts[key] ?? ''} onChange={(e) => setDrafts({ ...drafts, [key]: e.target.value })}
                      placeholder={`Add ${stage} step`} className="field !py-1.5 text-sm" />
                    <button className="text-sm text-teal">Add</button>
                  </form>
                </div>
              )
            })}
            <button onClick={() => removeProject(p)} className="mt-4 text-sm text-mist hover:text-danger">Delete project</button>
          </details>
        )
      })}
    </section>
  )
}
