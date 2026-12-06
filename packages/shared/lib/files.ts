import { readEnv } from './env'
import type { Supabase } from './supabase'

type Name = 'get-receipt' | 'get-record-file' | 'invoice-pdf'
type Body = Readonly<Record<string, string>>

const ask = async (db: Supabase, env: unknown, name: Name, body: Body): Promise<Response> => {
  const { VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY } = readEnv(env)
  const { data } = await db.auth.getSession()
  if (data.session === null) throw new Error('signed out')
  const response = await fetch(`${VITE_SUPABASE_URL}/functions/v1/${name}`, {
    method: 'POST',
    headers: { apikey: VITE_SUPABASE_ANON_KEY, authorization: `Bearer ${data.session.access_token}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
  })
  if (!response.ok) throw new Error(`${name} answered ${String(response.status)}`)
  return response
}

export const openFile = async (db: Supabase, env: unknown, name: Name, body: Body): Promise<Blob> => (await ask(db, env, name, body)).blob()
export const makePdf = async (db: Supabase, env: unknown, id: string): Promise<void> => { await ask(db, env, 'invoice-pdf', { id, action: 'make' }) }

export const saveBlob = (blob: Blob, name: string): void => {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => { URL.revokeObjectURL(url) }, 60_000)
}
