// Small per-device preferences (text size).
const KEY = 'additrack_textsize'
export type TextSize = 'normal' | 'large' | 'xlarge'
const SIZES: Record<TextSize, string> = { normal: '100%', large: '112.5%', xlarge: '125%' }

export function getTextSize(): TextSize {
  try { const v = localStorage.getItem(KEY) as TextSize | null; if (v && v in SIZES) return v } catch { /* ignore */ }
  return 'normal'
}
export function applyTextSize(s: TextSize) {
  document.documentElement.style.fontSize = SIZES[s]
  try { localStorage.setItem(KEY, s) } catch { /* ignore */ }
}
