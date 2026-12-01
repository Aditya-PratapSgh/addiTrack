import { supabase } from './supabase'

// Reads a whole table, 1000 rows at a time (Supabase's default page size).
export async function fetchAll<T>(table: string, order: string): Promise<T[]> {
  const out: T[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from(table).select('*')
      .order(order, { ascending: true }).order('id', { ascending: true }).range(from, from + 999)
    if (error) throw error
    out.push(...(data as T[]))
    if (!data || data.length < 1000) break
  }
  return out
}

function cell(v: unknown): string {
  let s = v == null ? '' : String(v)
  if (/^[=+\-@]/.test(s)) s = "'" + s // stops spreadsheet formula injection
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function toCSV(rows: object[], cols: string[]): string {
  const r = rows as Record<string, unknown>[]
  return '\ufeff' + [cols.join(','), ...r.map((row) => cols.map((c) => cell(row[c])).join(','))].join('\r\n')
}

export function download(name: string, text: string, mime: string) {
  const url = URL.createObjectURL(new Blob([text], { type: mime }))
  const a = document.createElement('a')
  a.href = url; a.download = name; a.click()
  URL.revokeObjectURL(url)
}
