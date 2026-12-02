import { useState } from 'react'
import { applyTextSize, getTextSize, type TextSize as Size } from '../lib/prefs'

export default function TextSize() {
  const [size, setSize] = useState<Size>(getTextSize())
  const pick = (s: Size) => { setSize(s); applyTextSize(s) }
  return (
    <div className="rounded-2xl bg-abyss border border-reef p-4 space-y-3">
      <h3 className="font-semibold">Text size</h3>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Text size">
        {([['normal', 'Normal'], ['large', 'Large'], ['xlarge', 'Extra large']] as [Size, string][]).map(([id, label]) => (
          <button key={id} onClick={() => pick(id)} aria-pressed={size === id} className={`chip ${size === id ? 'active' : ''}`}>{label}</button>
        ))}
      </div>
      <p className="text-xs text-mist">Saved on this device.</p>
    </div>
  )
}
