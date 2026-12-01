import type { Profile } from '../types'
import { ACCENTS, THEMES, isLight, resolveTheme } from '../lib/theme'

export default function Appearance({ profile, onPick }: { profile: Profile; onPick: (p: Partial<Profile>) => void }) {
  const mode = isLight(resolveTheme(profile.theme)) ? 'light' : 'dark'
  return (
    <div className="rounded-2xl bg-abyss border border-reef p-4 space-y-4">
      <h3 className="font-semibold">Appearance</h3>
      <div className="grid grid-cols-2 gap-3">
        {THEMES.map((t) => {
          const active = profile.theme === t.id
          return (
            <button key={t.id} onClick={() => onPick({ theme: t.id })} aria-pressed={active}
              className={`rounded-xl border-2 p-2 text-left ${active ? 'border-teal' : 'border-reef'}`}>
              <div className="flex h-14 flex-col justify-center gap-1.5 rounded-lg p-2" style={{ background: t.bg }}>
                <div className="h-3 w-2/3 rounded" style={{ background: t.card }} />
                <div className="h-2 w-1/3 rounded" style={{ background: t.accent }} />
              </div>
              <div className="mt-1.5 text-sm">{active ? '✓ ' : ''}{t.label}</div>
            </button>
          )
        })}
      </div>

      <div>
        <div className="mb-2 text-sm text-mist">Accent colour</div>
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={() => onPick({ accent: '' })} aria-pressed={profile.accent === ''}
            className={`rounded-lg border px-3 py-1.5 text-sm ${profile.accent === '' ? 'border-teal text-teal' : 'border-reef text-mist'}`}>
            Theme default
          </button>
          {(Object.keys(ACCENTS) as (keyof typeof ACCENTS)[]).map((a) => (
            <button key={a} onClick={() => onPick({ accent: a })} aria-label={`Accent ${a}`} aria-pressed={profile.accent === a}
              className={`h-8 w-8 rounded-full border-2 ${profile.accent === a ? 'border-foam' : 'border-transparent'}`}
              style={{ background: ACCENTS[a][mode] }} />
          ))}
        </div>
      </div>
    </div>
  )
}
