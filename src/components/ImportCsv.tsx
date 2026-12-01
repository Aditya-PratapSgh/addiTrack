import { useState } from 'react'
import { insertMany } from '../lib/db'
import { download } from '../lib/export'
import { parseYMD, toYMD } from '../lib/dates'

type Kind = 'roadmap' | 'tasks'
const MAX_ROWS = 2000

function parseCSV(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = [], cur = '', q = false
  const t = text.replace(/^\ufeff/, '')
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cur += '"'; i++ } else q = false } else cur += c }
    else if (c === '"') q = true
    else if (c === ',') { row.push(cur); cur = '' }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(cur); cur = ''; rows.push(row); row = [] }
    else cur += c
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row) }
  return rows.filter((r) => r.some((x) => x.trim() !== ''))
}

const yes = (v: string) => ['true', '1', 'yes', 'y'].includes(v.trim().toLowerCase())
const validDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && toYMD(parseYMD(s)) === s

const TEMPLATES: Record<Kind, string> = {
  roadmap: 'track,day_no,title,description,difficulty,resource_url\nDSA,1,Arrays basics,Traversal and prefix sums,Easy,https://example.com\nFull Stack,1,HTML structure,Semantic tags,Easy,\n',
  tasks: 'task_date,title,completed\n2026-12-01,Revise arrays,false\n',
}

export default function ImportCsv({ onDone }: { onDone: () => void }) {
  const [kind, setKind] = useState<Kind>('roadmap')
  const [parsed, setParsed] = useState<{ rows: object[]; errors: string[] } | null>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    setParsed(null); setMsg('')
    if (!file) return
    if (file.size > 1_000_000) return setMsg('File is too large (max 1 MB).')
    const table = parseCSV(await file.text())
    if (table.length < 2) return setMsg('The file needs a header row and at least one data row.')
    const head = table[0].map((h) => h.trim().toLowerCase())
    const get = (r: string[], col: string) => (r[head.indexOf(col)] ?? '').trim().replace(/^'(?=[=+\-@])/, '')
    const need = kind === 'roadmap' ? ['track', 'day_no', 'title'] : ['task_date', 'title']
    const missing = need.filter((c) => !head.includes(c))
    if (missing.length) return setMsg(`Missing column(s): ${missing.join(', ')}`)

    const rows: object[] = [], errors: string[] = []
    table.slice(1, MAX_ROWS + 1).forEach((r, i) => {
      const line = i + 2
      const title = get(r, 'title').slice(0, 200)
      if (!title) return void errors.push(`Row ${line}: empty title`)
      if (kind === 'tasks') {
        const d = get(r, 'task_date')
        if (!validDate(d)) return void errors.push(`Row ${line}: date must be YYYY-MM-DD`)
        return void rows.push({ task_date: d, title, completed: yes(get(r, 'completed')) })
      }
      const tr = get(r, 'track').toLowerCase().replace(/[\s-]/g, '')
      const track = tr === 'dsa' ? 'DSA' : tr === 'fullstack' ? 'Full Stack' : ''
      if (!track) return void errors.push(`Row ${line}: track must be DSA or Full Stack`)
      const day = parseInt(get(r, 'day_no'))
      if (!(day >= 1)) return void errors.push(`Row ${line}: day_no must be 1 or more`)
      const diff = ['Easy', 'Medium', 'Hard'].find((d) => d.toLowerCase() === get(r, 'difficulty').toLowerCase()) ?? 'Easy'
      const url = get(r, 'resource_url')
      rows.push({
        track, day_no: day, title, difficulty: diff, description: get(r, 'description'),
        resource_url: /^https?:\/\//i.test(url) ? url : '', completed: yes(get(r, 'completed')),
        needs_revision: yes(get(r, 'needs_revision')), notes: get(r, 'notes'), important_points: get(r, 'important_points'),
      })
    })
    if (table.length - 1 > MAX_ROWS) errors.push(`Only the first ${MAX_ROWS} rows are read.`)
    setParsed({ rows, errors })
  }

  async function run() {
    if (!parsed || parsed.rows.length === 0) return
    setBusy(true); setMsg('')
    try {
      for (let i = 0; i < parsed.rows.length; i += 100) await insertMany(kind === 'roadmap' ? 'roadmap_items' : 'tasks', parsed.rows.slice(i, i + 100))
      setMsg(`Imported ${parsed.rows.length} row(s) ✓`); setParsed(null); onDone()
    } catch (e) { setMsg((e as Error).message) }
    setBusy(false)
  }

  return (
    <div className="space-y-3 text-sm">
      <div className="flex gap-2">
        {(['roadmap', 'tasks'] as Kind[]).map((k) => (
          <button key={k} onClick={() => { setKind(k); setParsed(null); setMsg('') }}
            className={`rounded-lg border px-3 py-1.5 ${kind === k ? 'border-teal text-teal' : 'border-reef text-mist'}`}>
            {k === 'roadmap' ? 'Roadmap topics' : 'Daily tasks'}
          </button>
        ))}
      </div>
      <p className="text-mist">
        Columns: <code className="text-teal">{kind === 'roadmap' ? 'track, day_no, title' : 'task_date, title'}</code> are required.
        {kind === 'roadmap' ? ' Optional: description, difficulty, resource_url, completed, needs_revision, notes, important_points.' : ' Optional: completed.'}
        {' '}Importing the same file twice creates duplicates.
      </p>
      <button onClick={() => download(`additrack-${kind}-template.csv`, TEMPLATES[kind], 'text/csv')} className="text-teal underline">Download template</button>
      <input type="file" accept=".csv,text/csv" onChange={onFile} className="block w-full text-mist" />
      {parsed && (
        <div className="space-y-2">
          <p><span className="text-teal font-semibold">{parsed.rows.length}</span> valid row(s), {parsed.errors.length} problem(s)</p>
          {parsed.errors.slice(0, 5).map((er) => <p key={er} className="text-danger">{er}</p>)}
          <button disabled={busy || parsed.rows.length === 0} onClick={run} className="rounded-lg bg-teal px-4 py-2 font-semibold text-deep disabled:opacity-50">
            {busy ? 'Importing…' : `Import ${parsed.rows.length} row(s)`}
          </button>
        </div>
      )}
      {msg && <p className="text-teal" role="status">{msg}</p>}
    </div>
  )
}
