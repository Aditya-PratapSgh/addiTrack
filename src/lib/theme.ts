import type { AccentId, ThemeId } from '../types'

interface ThemeInfo { id: ThemeId; label: string; bg: string; card: string; accent: string }

// bg/card/accent here are only used for the small preview tiles in Settings.
// The real colours live in src/index.css.
export const THEMES: ThemeInfo[] = [
  { id: 'dark-ocean', label: 'Dark Ocean', bg: '#061a2e', card: '#0a2540', accent: '#2dd4bf' },
  { id: 'light-minimal', label: 'Light Minimal', bg: '#fafafa', card: '#ffffff', accent: '#0f766e' },
  { id: 'midnight-amoled', label: 'Midnight AMOLED', bg: '#000000', card: '#141414', accent: '#2dd4bf' },
  { id: 'forest', label: 'Forest', bg: '#0b1a12', card: '#12281c', accent: '#4ade80' },
  { id: 'lavender', label: 'Lavender', bg: '#f6f3ff', card: '#ffffff', accent: '#7c3aed' },
  { id: 'sunset', label: 'Sunset', bg: '#1c1022', card: '#2a1630', accent: '#fb923c' },
  { id: 'system', label: 'System Default', bg: 'linear-gradient(90deg,#061a2e 50%,#fafafa 50%)', card: '#8a97a8', accent: '#2dd4bf' },
]

// Accent presets: a brighter shade for dark themes, a deeper one for light themes (readable contrast).
export const ACCENTS: Record<Exclude<AccentId, ''>, { dark: string; light: string }> = {
  teal: { dark: '#2dd4bf', light: '#0f766e' },
  blue: { dark: '#60a5fa', light: '#1d4ed8' },
  violet: { dark: '#a78bfa', light: '#6d28d9' },
  pink: { dark: '#f472b6', light: '#be185d' },
  orange: { dark: '#fb923c', light: '#c2410c' },
  green: { dark: '#4ade80', light: '#15803d' },
}

type Resolved = Exclude<ThemeId, 'system'>
const LIGHT = new Set<Resolved>(['light-minimal', 'lavender'])
export const isLight = (t: Resolved) => LIGHT.has(t)

export function resolveTheme(t: ThemeId): Resolved {
  if (t !== 'system') return t
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light-minimal' : 'dark-ocean'
}

let current: { theme: ThemeId; accent: AccentId } = { theme: 'dark-ocean', accent: '' }

export function applyAppearance(theme: ThemeId, accent: AccentId) {
  current = { theme, accent }
  const root = document.documentElement
  const resolved = resolveTheme(theme)
  root.dataset.theme = resolved
  if (accent && ACCENTS[accent]) {
    const hex = ACCENTS[accent][isLight(resolved) ? 'light' : 'dark']
    root.style.setProperty('--color-teal', hex)
    root.style.setProperty('--color-teal-dim', `color-mix(in srgb, ${hex} 80%, black)`)
  } else {
    root.style.removeProperty('--color-teal')
    root.style.removeProperty('--color-teal-dim')
  }
  try { localStorage.setItem('additrack_theme', theme); localStorage.setItem('additrack_accent', accent) } catch { /* ignore */ }
  const meta = document.querySelector('meta[name="theme-color"]')
  const bg = getComputedStyle(root).getPropertyValue('--color-deep').trim()
  if (meta && bg) meta.setAttribute('content', bg)
}

// Runs before the first render so the saved theme shows immediately (also on the login page).
export function initAppearance() {
  let theme: ThemeId = 'dark-ocean'
  let accent: AccentId = ''
  try {
    const t = localStorage.getItem('additrack_theme') as ThemeId | null
    const a = localStorage.getItem('additrack_accent') as AccentId | null
    if (t && THEMES.some((x) => x.id === t)) theme = t
    if (a && a in ACCENTS) accent = a
  } catch { /* ignore */ }
  applyAppearance(theme, accent)
}

// "System Default" follows the device setting live.
window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => {
  if (current.theme === 'system') applyAppearance('system', current.accent)
})
