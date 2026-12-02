import { useEffect, useState } from 'react'
import type { GroupMember, GroupPost, Profile, StudyGroup } from '../types'
import { supabase } from '../lib/supabase'
import { insert, list, patchRow, removeRow } from '../lib/db'
import { fetchTasksRange } from '../lib/tasks'
import { mondayOf, shiftDay, todayYMD } from '../lib/dates'
import ErrorNote from './ErrorNote'

export default function Groups({ profile, userId }: { profile: Profile; userId: string }) {
  const [groups, setGroups] = useState<StudyGroup[]>([])
  const [sel, setSel] = useState<string | null>(null)
  const [members, setMembers] = useState<GroupMember[]>([])
  const [posts, setPosts] = useState<GroupPost[]>([])
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [text, setText] = useState('')
  const [form, setForm] = useState({ goal: '', challenge: '', target: '0' })
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const display = profile.username || 'Member'
  const g = groups.find((x) => x.id === sel) ?? null
  const isOwner = g?.owner_id === userId
  const week = mondayOf(todayYMD())

  useEffect(() => { list<StudyGroup>('study_groups').then(setGroups).catch((e) => setError(e.message)) }, [])
  useEffect(() => {
    if (!g) return
    setForm({ goal: g.goal, challenge: g.challenge, target: String(g.challenge_target) })
    supabase.from('group_members').select('*').eq('group_id', g.id).then(({ data, error }) => error ? setError(error.message) : setMembers(data as GroupMember[]))
    supabase.from('group_posts').select('*').eq('group_id', g.id).order('created_at', { ascending: false }).limit(50)
      .then(({ data, error }) => error ? setError(error.message) : setPosts(data as GroupPost[]))
  }, [g?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  async function create(e: React.FormEvent) {
    e.preventDefault(); setError('')
    const { data, error } = await supabase.rpc('create_group', { p_name: name, p_display: display })
    if (error) return setError(error.message)
    setGroups((p) => [...p, data as StudyGroup]); setSel((data as StudyGroup).id); setName('')
  }
  async function join(e: React.FormEvent) {
    e.preventDefault(); setError('')
    const { data, error } = await supabase.rpc('join_group', { p_code: code, p_display: display })
    if (error) return setError(error.message)
    setGroups(await list<StudyGroup>('study_groups')); setSel(data as string); setCode('')
  }
  async function saveGoal() {
    if (!g) return
    const p = { goal: form.goal.trim(), challenge: form.challenge.trim(), challenge_target: Math.min(500, Math.max(0, parseInt(form.target) || 0)) }
    try { await patchRow('study_groups', g.id, p); setGroups((all) => all.map((x) => (x.id === g.id ? { ...x, ...p } : x))); setMsg('Saved ✓') }
    catch (e) { setError((e as Error).message) }
  }
  async function post(kind: 'update' | 'progress', body: string, extra: object = {}) {
    if (!g || !body.trim()) return
    try { const row = await insert<GroupPost>('group_posts', { group_id: g.id, kind, body: body.trim(), ...extra }); setPosts((p) => [row, ...p]); setText('') }
    catch (e) { setError((e as Error).message) }
  }
  async function shareWeek() {
    try {
      const done = (await fetchTasksRange(week, shiftDay(week, 6))).filter((t) => t.completed).length
      await post('progress', `Completed ${done} task${done === 1 ? '' : 's'} this week`, { tasks_done: done, week_start: week })
    } catch (e) { setError((e as Error).message) }
  }
  async function leave() {
    if (!g || !confirm('Leave this group?')) return
    const { error } = await supabase.from('group_members').delete().eq('group_id', g.id).eq('user_id', userId)
    if (error) return setError(error.message)
    setGroups((p) => p.filter((x) => x.id !== g.id)); setSel(null)
  }
  async function destroy() {
    if (!g || !confirm('Delete this group and all its posts for everyone?')) return
    try { await removeRow('study_groups', g.id); setGroups((p) => p.filter((x) => x.id !== g.id)); setSel(null) }
    catch (e) { setError((e as Error).message) }
  }
  async function delPost(p: GroupPost) {
    try { await removeRow('group_posts', p.id); setPosts((all) => all.filter((x) => x.id !== p.id)) } catch (e) { setError((e as Error).message) }
  }

  // Challenge board: each member's latest "Share my week" post for the current week
  const board = new Map<string, GroupPost>()
  for (const p of posts) if (p.kind === 'progress' && p.week_start === week && !board.has(p.user_id)) board.set(p.user_id, p)
  const ranking = [...board.values()].sort((a, b) => (b.tasks_done ?? 0) - (a.tasks_done ?? 0))

  return (
    <section className="space-y-5">
      <p className="rounded-xl bg-tide px-3 py-2 text-xs text-mist">
        🔒 Your tasks, notes and roadmap stay private. Group members only see what you post, or what you share with "Share my week".
      </p>
      {error && <ErrorNote message={error} />}

      <div className="flex flex-wrap gap-2">
        {groups.map((x) => (
          <button key={x.id} onClick={() => { setSel(x.id); setMsg('') }}
            className={`rounded-lg border px-3 py-1.5 text-sm ${sel === x.id ? 'border-teal text-teal' : 'border-reef text-mist'}`}>{x.name}</button>
        ))}
      </div>

      {!g && (
        <div className="grid gap-4">
          <form onSubmit={create} className="rounded-2xl bg-abyss border border-reef p-4 space-y-2">
            <h3 className="font-semibold">Create a group</h3>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Group name" className="field" />
            <button disabled={!name.trim()} className="w-full rounded-lg bg-teal py-2 font-semibold text-deep disabled:opacity-50">Create</button>
          </form>
          <form onSubmit={join} className="rounded-2xl bg-abyss border border-reef p-4 space-y-2">
            <h3 className="font-semibold">Join with invite code</h3>
            <input value={code} onChange={(e) => setCode(e.target.value)} maxLength={16} placeholder="e.g. 3F9A12BC" className="field uppercase" />
            <button disabled={!code.trim()} className="w-full rounded-lg border border-reef py-2 hover:border-teal disabled:opacity-50">Join</button>
          </form>
          <p className="text-xs text-mist">Your name in groups: <b>{display}</b> (change it in Settings → Profile).</p>
        </div>
      )}

      {g && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-abyss border border-reef p-4 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-semibold">{g.name}</h3>
              <button onClick={() => setSel(null)} className="text-mist hover:text-teal">Back</button>
            </div>
            <div>Invite code: <code className="rounded bg-tide px-2 py-0.5 text-teal">{g.invite_code}</code>{' '}
              <button onClick={() => navigator.clipboard?.writeText(g.invite_code).then(() => setMsg('Code copied ✓'))} className="text-teal underline">Copy</button>
              <p className="text-xs text-mist">Anyone with this code can join. Share it only with people you trust.</p></div>
            {isOwner ? (
              <div className="space-y-2">
                <input value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} placeholder="Shared goal" maxLength={300} className="field" />
                <input value={form.challenge} onChange={(e) => setForm({ ...form, challenge: e.target.value })} placeholder="Weekly challenge (optional)" maxLength={300} className="field" />
                <label className="flex items-center gap-2 text-mist">Challenge target (tasks/week)
                  <input type="number" min={0} value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} className="field !w-24" /></label>
                <button onClick={saveGoal} className="rounded-lg border border-reef px-3 py-1.5 hover:border-teal">Save goal</button>
              </div>
            ) : (
              <>{g.goal && <p><span className="text-mist">Goal: </span>{g.goal}</p>}{g.challenge && <p><span className="text-mist">Challenge: </span>{g.challenge}</p>}</>
            )}
            <p className="text-mist">Members ({members.length}): {members.map((m) => m.display_name).join(', ')}</p>
          </div>

          {(g.challenge || ranking.length > 0) && (
            <div className="rounded-2xl bg-abyss border border-reef p-4">
              <h3 className="mb-2 font-semibold">This week's board</h3>
              {ranking.length === 0 ? <p className="text-sm text-mist">Nobody has shared this week yet.</p> : (
                <ul className="space-y-1.5 text-sm">
                  {ranking.map((p) => (
                    <li key={p.id} className="flex justify-between"><span>{p.author_name}{p.user_id === userId ? ' (you)' : ''}</span>
                      <span className="text-teal">{p.tasks_done}{g.challenge_target ? ` / ${g.challenge_target}` : ''}</span></li>
                  ))}
                </ul>
              )}
              <p className="mt-2 text-[11px] text-mist">Numbers are self-shared by each member.</p>
            </div>
          )}

          <div className="rounded-2xl bg-abyss border border-reef p-4 space-y-2">
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={500} placeholder="Post an update for the group" className="field" />
            <div className="flex flex-wrap gap-2 text-sm">
              <button onClick={() => post('update', text)} disabled={!text.trim()} className="rounded-lg bg-teal px-4 py-1.5 font-semibold text-deep disabled:opacity-50">Post</button>
              <button onClick={shareWeek} className="rounded-lg border border-reef px-3 py-1.5 hover:border-teal">Share my week</button>
            </div>
          </div>

          <ul className="space-y-2">
            {posts.map((p) => (
              <li key={p.id} className="rounded-xl bg-abyss border border-reef p-3 text-sm">
                <div className="flex justify-between text-xs text-mist"><span>{p.author_name} · {new Date(p.created_at).toLocaleString()}</span>
                  {p.user_id === userId && <button onClick={() => delPost(p)} className="hover:text-danger">Delete</button>}</div>
                <p className="mt-1 whitespace-pre-wrap break-words">{p.kind === 'progress' ? '📈 ' : ''}{p.body}</p>
              </li>
            ))}
          </ul>

          <div className="flex gap-4 text-sm">
            {isOwner ? <button onClick={destroy} className="text-mist hover:text-danger">Delete group</button> : <button onClick={leave} className="text-mist hover:text-danger">Leave group</button>}
          </div>
        </div>
      )}
      {msg && <p className="text-sm text-teal" role="status">{msg}</p>}
    </section>
  )
}
