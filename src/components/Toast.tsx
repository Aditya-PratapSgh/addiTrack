import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'

type Push = (msg: string, undo?: () => void | Promise<void>) => void
interface Item { id: number; msg: string; undo?: () => void | Promise<void> }

const Ctx = createContext<Push>(() => {})
export const useToast = () => useContext(Ctx)

// Small messages at the bottom ("Task deleted · Undo"). They disappear after 7 seconds.
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Item[]>([])
  const next = useRef(0)
  const push = useCallback<Push>((msg, undo) => {
    const id = ++next.current
    setItems((p) => [...p.slice(-2), { id, msg, undo }])
    setTimeout(() => setItems((p) => p.filter((t) => t.id !== id)), 7000)
  }, [])
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="toast-wrap" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className="toast">
            <span className="min-w-0 flex-1 break-words">{t.msg}</span>
            {t.undo && (
              <button className="toast-undo" onClick={async () => { setItems((p) => p.filter((x) => x.id !== t.id)); await t.undo?.() }}>Undo</button>
            )}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  )
}
