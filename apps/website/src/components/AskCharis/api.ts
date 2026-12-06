import { z } from 'zod'
import { answerKey, keepable, type Answer, type Found } from './match'

const envSchema = z.object({ VITE_SUPABASE_URL: z.url(), VITE_SUPABASE_ANON_KEY: z.string().min(1) })

export const answerSchema = z.object({
  id: z.string(), question: z.string(), other_ways: z.array(z.string()), answer: z.string(), buttons: z.array(z.string()), topic: z.string(),
  show_products: z.boolean(), suggested_order: z.number().nullable(),
})

const maybe = z.string().nullish()
export const shopSchema = z.object({ name: z.string(), branch_label: maybe, area: maybe, town: z.string(), state: z.string() })

const foundSchema = z.object({
  kind: z.enum(['all', 'town', 'state', 'area', 'name', 'none', 'choose']),
  place: z.object({ town: maybe, state: maybe, area: maybe, text: maybe, same_name: z.boolean().nullish() }),
  fallback: z.boolean(),
  total: z.number(),
  outlets: z.array(shopSchema),
})

const env = (): z.infer<typeof envSchema> | null => {
  const parsed = envSchema.safeParse(import.meta.env)
  return parsed.success ? parsed.data : null
}

const wait = 8000

const timeout = (ms: number): AbortSignal => {
  const control = new AbortController()
  setTimeout(() => { control.abort() }, ms)
  return control.signal
}
const fresh = 5 * 60 * 1000

type Copy = Readonly<{ answers: readonly Answer[]; at: number }>
let copy: Copy | null = null
let loading: Promise<readonly Answer[]> | null = null
const listeners = new Set<() => void>()

export const currentAnswers = (): readonly Answer[] | null => copy?.answers ?? null
export const onAnswers = (listener: () => void): (() => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

const fetchAnswers = async (): Promise<readonly Answer[]> => {
  const e = env()
  if (e === null) throw new Error('not_configured')
  const reply = await fetch(`${e.VITE_SUPABASE_URL}/rest/v1/rpc/website_answers`, { headers: { apikey: e.VITE_SUPABASE_ANON_KEY }, cache: 'no-cache', signal: timeout(wait) })
  if (!reply.ok) throw new Error('failed')
  return z.array(answerSchema).parse(await reply.json())
}

export const loadWebsiteAnswers = (): Promise<readonly Answer[]> => {
  if (copy !== null && Date.now() - copy.at < fresh) return Promise.resolve(copy.answers)
  if (loading !== null) return loading
  const had = copy
  loading = fetchAnswers().then((answers) => {
    copy = { answers, at: Date.now() }
    for (const l of listeners) l()
    return answers
  }, (error: unknown) => {
    if (had !== null) return had.answers
    throw error
  }).finally(() => { loading = null })
  return loading
}

export const searchOutlets = async (q: string): Promise<Found> => {
  const e = env()
  if (e === null) throw new Error('not_configured')
  const reply = await fetch(`${e.VITE_SUPABASE_URL}/rest/v1/rpc/search_outlets?${new URLSearchParams({ q }).toString()}`, { headers: { apikey: e.VITE_SUPABASE_ANON_KEY }, signal: timeout(wait) })
  if (!reply.ok) throw new Error('failed')
  return foundSchema.parse(await reply.json())
}

const sentKey = 'askCharis.sent'
const sentSchema = z.array(z.object({ key: z.string(), at: z.number() }))

const readSent = (): z.infer<typeof sentSchema> => {
  try {
    return sentSchema.parse(JSON.parse(sessionStorage.getItem(sentKey) ?? '[]'))
  } catch {
    return []
  }
}

export const recordUnanswered = (text: string): void => {
  const cut = text.slice(0, 200)
  if (!keepable(cut)) return
  const key = answerKey(cut)
  const now = Date.now()
  const sent = readSent()
  if (sent.some((s) => s.key === key)) return
  if (sent.filter((s) => now - s.at < 60 * 60 * 1000).length >= 10) return
  try {
    sessionStorage.setItem(sentKey, JSON.stringify([...sent, { key, at: now }]))
  } catch {
    return
  }
  const e = env()
  if (e === null) return
  void fetch(`${e.VITE_SUPABASE_URL}/rest/v1/rpc/record_unanswered`, {
    method: 'POST', headers: { apikey: e.VITE_SUPABASE_ANON_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ q: cut }),
  }).catch(() => undefined)
}
