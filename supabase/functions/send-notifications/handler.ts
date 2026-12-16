import { z } from 'zod'
import { renderHtml } from './render.ts'

export type Dependencies = Readonly<{ env: (name: string) => string | undefined; timeoutMs: number }>

export type Outcome =
  | Readonly<{ outcome: 'sent' }>
  | Readonly<{ outcome: 'failed' | 'unknown'; error: string }>

const serverSchema = z.object({
  WEBHOOK_SECRET: z.string().min(24),
  SUPABASE_URL: z.url({ protocol: /^https?$/ }),
  SUPABASE_SECRET_KEYS: z.string().transform((value, context): string => {
    const keys = secretKeysSchema.safeParse(parseJson(value))
    const key = keys.success ? (keys.data['default'] ?? Object.values(keys.data)[0]) : undefined
    if (key !== undefined) return key
    context.addIssue({ code: 'custom', message: 'no secret key' })
    return z.NEVER
  }),
})
const secretKeysSchema = z.record(z.string(), z.string().startsWith('sb_secret_'))

const address = z.url({ protocol: /^https?$/ }).transform((value) => value.replace(/\/+$/, ''))
const secureAddress = z.url({ protocol: /^https$/ }).transform((value) => value.replace(/\/+$/, ''))
const standIn = z.url({ protocol: /^http$/, hostname: /^(127\.0\.0\.1|localhost|host\.docker\.internal)$/ }).transform((value) => value.replace(/\/+$/, ''))
const from = z.string().regex(/^[^@\s]+@[^@\s]+\.[^@\s]+$/)
const local = { APP_ENV: z.literal('local'), PORTAL_URL: address, ADMIN_URL: address, EMAIL_FROM: from, EMAIL_FROM_PORTAL: from.optional() }

const settingsSchema = z.union([
  z.object({
    APP_ENV: z.literal('production'), EMAIL_MODE: z.literal('send'), PORTAL_URL: secureAddress, ADMIN_URL: secureAddress, EMAIL_FROM: from, EMAIL_FROM_PORTAL: from.optional(),
    RESEND_API_KEY: z.string().min(1), RESEND_BASE_URL: z.undefined().transform(() => 'https://api.resend.com'),
  }),
  z.object({ ...local, EMAIL_MODE: z.literal('send'), RESEND_API_KEY: z.string().min(1), RESEND_BASE_URL: standIn }),
  z.object({ ...local, EMAIL_MODE: z.literal('log') }),
  z.object({ ...local, EMAIL_MODE: z.literal('fail') }),
])
type Settings = z.infer<typeof settingsSchema>

const requestSchema = z.object({ id: z.uuid() })
const claimSchema = z.object({ id: z.uuid(), recipient: z.unknown(), payload: z.unknown() }).nullable()
const jobSchema = z.object({
  id: z.uuid(),
  recipient: z.string().regex(/^[^@\s]+@[^@\s]+$/),
  payload: z.object({
    app: z.enum(['portal', 'admin']),
    path: z.string().regex(/^\/(?!\/)/).optional(),
    subject: z.string().min(1).regex(/^[^\r\n]+$/),
    text: z.string().min(1),
  }),
})
type Job = z.infer<typeof jobSchema>
const acceptedSchema = z.object({ id: z.string().min(1) })

const parseJson = (text: string): unknown => {
  try {
    const value: unknown = JSON.parse(text)
    return value
  } catch {
    return undefined
  }
}

const read = (env: Dependencies['env'], names: readonly string[]): Readonly<Record<string, string | undefined>> =>
  Object.fromEntries(names.map((name) => [name, env(name) === '' ? undefined : env(name)]))

const sameSecret = async (given: string, expected: string): Promise<boolean> => {
  const digest = async (value: string): Promise<Uint8Array> => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))
  const [a, b] = await Promise.all([digest(given), digest(expected)])
  return a.reduce((difference, byte, index) => difference | (byte ^ (b[index] ?? 256)), 0) === 0
}

const settingNames = ['APP_ENV', 'EMAIL_MODE', 'PORTAL_URL', 'ADMIN_URL', 'EMAIL_FROM', 'EMAIL_FROM_PORTAL', 'RESEND_API_KEY', 'RESEND_BASE_URL'] as const

const readSettings = (env: Dependencies['env']): Settings | string => {
  const values = read(env, settingNames)
  const parsed = settingsSchema.safeParse(values)
  if (parsed.success) return parsed.data
  const missing = settingNames.filter((name) => !['EMAIL_FROM_PORTAL', 'RESEND_API_KEY', 'RESEND_BASE_URL'].includes(name) && values[name] === undefined)
  return missing.length > 0 ? `Missing ${missing.join(', ')}` : 'Email settings are not valid for this environment'
}

type Send = Extract<Settings, { EMAIL_MODE: 'send' }>

// Emails to distributors and supermarkets (portal links) come from an address people can reply to; staff and owner emails keep EMAIL_FROM (owner, 15 December 2026).
const sender = (job: Job, settings: Send): string => job.payload.app === 'portal' ? (settings.EMAIL_FROM_PORTAL ?? settings.EMAIL_FROM) : settings.EMAIL_FROM

const attempt = async (job: Job, text: string, html: string, settings: Send, timeoutMs: number): Promise<Outcome> => {
  try {
    const response = await fetch(`${settings.RESEND_BASE_URL}/emails`, {
      method: 'POST',
      redirect: 'error',
      headers: { authorization: `Bearer ${settings.RESEND_API_KEY}`, 'content-type': 'application/json', 'idempotency-key': job.id },
      body: JSON.stringify({ from: sender(job, settings), to: [job.recipient], subject: job.payload.subject, text, html }),
      signal: AbortSignal.timeout(timeoutMs),
    })
    const body = parseJson(await response.text())
    if (response.ok) return acceptedSchema.safeParse(body).success ? { outcome: 'sent' } : { outcome: 'unknown', error: 'The email provider gave an unexpected answer' }
    const error = `The email provider answered ${String(response.status)}`
    return { outcome: response.status >= 500 || response.status === 409 ? 'unknown' : 'failed', error }
  } catch {
    return { outcome: 'unknown', error: 'The email provider did not answer' }
  }
}

const deliver = async (job: Job, dependencies: Dependencies, stillTrue: () => Promise<boolean>): Promise<Outcome> => {
  const settings = readSettings(dependencies.env)
  if (typeof settings === 'string') return { outcome: 'failed', error: settings }
  const { app, path, text: body } = job.payload
  const link = path === undefined ? undefined : `${app === 'admin' ? settings.ADMIN_URL : settings.PORTAL_URL}${path}`
  const text = link === undefined ? body : `${body}\n\n${link}`
  const html = renderHtml({ app, subject: job.payload.subject, text: body, ...(link === undefined ? {} : { link }), ...(path === undefined ? {} : { path }) })
  switch (settings.EMAIL_MODE) {
    case 'fail':
      return { outcome: 'failed', error: 'EMAIL_MODE is fail' }
    case 'log':
      console.log(JSON.stringify({ email: job.id, to: job.recipient, subject: job.payload.subject, text }))
      return { outcome: 'sent' }
    case 'send': {
      const first = await attempt(job, text, html, settings, dependencies.timeoutMs)
      if (first.outcome !== 'unknown') return first
      if (!(await stillTrue())) return { outcome: 'unknown', error: `${first.error}, and it was not tried again because it is out of date (a newer email replaced it, or what it said is no longer true)` }
      const second = await attempt(job, text, html, settings, dependencies.timeoutMs)
      return second.outcome === 'sent' ? second : { outcome: 'unknown', error: second.error }
    }
  }
}

export const handle = async (request: Request, dependencies: Dependencies): Promise<Response> => {
  const server = serverSchema.safeParse(read(dependencies.env, ['WEBHOOK_SECRET', 'SUPABASE_URL', 'SUPABASE_SECRET_KEYS']))
  if (!server.success) return new Response(null, { status: 500 })
  if (request.method !== 'POST' || !(await sameSecret(request.headers.get('x-webhook-secret') ?? '', server.data.WEBHOOK_SECRET))) return new Response(null, { status: 401 })
  const body = requestSchema.safeParse(parseJson(await request.text()))
  if (!body.success) return new Response(null, { status: 400 })

  const rpc = async (name: 'claim_notification_job' | 'recheck_notification_job' | 'finish_notification_job', args: Readonly<Record<string, string | null>>): Promise<unknown> => {
    const response = await fetch(`${server.data.SUPABASE_URL}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { apikey: server.data.SUPABASE_SECRET_KEYS, 'content-type': 'application/json' },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(dependencies.timeoutMs),
    })
    if (!response.ok) throw new Error(`${name} answered ${String(response.status)}`)
    return parseJson(await response.text())
  }

  try {
    const claim = claimSchema.parse(await rpc('claim_notification_job', { job_id: body.data.id }))
    if (claim === null) return new Response(null, { status: 204 })
    const job = jobSchema.safeParse(claim)
    const result: Outcome = job.success ? await deliver(job.data, dependencies, async () => z.boolean().parse(await rpc('recheck_notification_job', { job_id: claim.id }))) : { outcome: 'failed', error: 'The saved email is not valid' }
    const finished = await rpc('finish_notification_job', { job_id: claim.id, outcome: result.outcome, error: result.outcome === 'sent' ? null : result.error })
    return new Response(null, { status: finished === true ? 204 : 500 })
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'send-notifications stopped')
    return new Response(null, { status: 500 })
  }
}
