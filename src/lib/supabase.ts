import { createClient } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config'

// Uses .env / Vercel variables if present, otherwise the values in config.ts
const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || SUPABASE_URL
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || SUPABASE_ANON_KEY

export const supabaseUrl = url
export const isConfigured = url.startsWith('https://') && !url.includes('PASTE_') && !anonKey.includes('PASTE_')

// Placeholders keep the app from crashing so we can show a helpful setup message.
export const supabase = createClient(isConfigured ? url : 'http://localhost', isConfigured ? anonKey : 'missing-key')
