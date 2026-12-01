import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './database.types'
import { readEnv } from './env'
import { sessionPlace } from './session'

export type Supabase = SupabaseClient<Database>

export const connect = (env: unknown, storageKey: string): Supabase => {
  const { VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY } = readEnv(env)
  return createClient<Database>(VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, {
    auth: { flowType: 'implicit', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true, storage: sessionPlace, storageKey },
  })
}
