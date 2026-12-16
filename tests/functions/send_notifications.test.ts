import { randomUUID } from 'node:crypto'
import { createServer, type Server } from 'node:http'
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest'
import { z } from 'zod'
import { handle } from '../../supabase/functions/send-notifications/handler.ts'
import { renderHtml } from '../../supabase/functions/send-notifications/render.ts'
import { local, sql } from '../auth/local'

const secret = 'test-webhook-secret-for-the-handler'
const sentSchema = z.strictObject({ from: z.string(), to: z.array(z.string()), subject: z.string(), text: z.string(), html: z.string() })
type Sent = Readonly<{ key: string; authorization: string; email: z.infer<typeof sentSchema> }>
type Answer = Readonly<{ status: number; body?: string; delayMs?: number; hangUp?: boolean; location?: string }>

const accepted: Answer = { status: 200, body: '{"id":"resend-1"}' }
let sent: Sent[] = []
let answers: Answer[] = []
let resend: Server
let resendUrl = ''

beforeAll(async () => {
  resend = createServer((request, response) => {
    let raw = ''
    request.on('data', (chunk: Buffer) => { raw += chunk.toString('utf8') })
    request.on('end', () => {
      sent.push({ key: z.string().parse(request.headers['idempotency-key']), authorization: request.headers.authorization ?? '', email: sentSchema.parse(JSON.parse(raw)) })
      const answer = answers.shift() ?? accepted
      if (answer.hangUp === true) { request.socket.destroy(); return }
      setTimeout(() => { response.writeHead(answer.status, answer.location === undefined ? {} : { location: answer.location }).end(answer.body ?? '{}') }, answer.delayMs ?? 0)
    })
  })
  await new Promise<void>((resolve) => { resend.listen(0, '127.0.0.1', resolve) })
  resendUrl = `http://127.0.0.1:${String(z.object({ port: z.int() }).parse(resend.address()).port)}`
})
afterAll(() => { resend.closeAllConnections(); resend.close() })

let ids: string[] = []
beforeEach(() => { sent = []; answers = []; ids = []; vi.spyOn(console, 'log').mockReturnValue(undefined); vi.spyOn(console, 'error').mockReturnValue(undefined) })
afterEach(() => {
  vi.restoreAllMocks()
  for (const id of ids) sql(`delete from public.notification_jobs where id = '${z.uuid().parse(id)}'`)
})

const goodPayload = { app: 'admin', path: '/applications', subject: 'Subject', text: 'Body' } as const
const addJob = (payload: Readonly<Record<string, string | number>> = goodPayload, recipient = 'owner@example.test'): string => {
  const id = randomUUID()
  ids.push(id)
  const json = JSON.stringify(payload).replaceAll("'", "''")
  sql(`insert into public.notification_jobs (id, audience, recipient, template, payload, status, created_at) values ('${id}', 'owner', '${recipient}', 'owner_notice', '${json}', 'failed', now());
    update public.notification_jobs set status = 'pending' where id = '${id}'`)
  return id
}
const distributorJob = (): Readonly<{ id: string; supersede: () => void }> => {
  const id = randomUUID()
  ids.push(id)
  const distributor = z.uuid().parse(sql(`select d.id from public.distributors d where not exists (select 1 from public.notification_jobs j where j.distributor_id = d.id and j.about = 'phone_trusted') order by d.created_at limit 1`))
  const insert = (job: string, status: string): string => `insert into public.notification_jobs (id, distributor_id, about, audience, recipient, template, payload, source_id, status, created_at)
    values ('${job}', '${distributor}', 'phone_trusted', 'distributor', 'distributor@example.test', 'phone_trusted', '${JSON.stringify(goodPayload)}', 'test', '${status}', now())`
  sql(`${insert(id, 'failed')}; update public.notification_jobs set status = 'pending' where id = '${id}'`)
  return {
    id,
    supersede: () => {
      const newer = randomUUID()
      ids.push(newer)
      sql(insert(newer, 'failed'))
    },
  }
}
const result = (id: string): string => sql(`select status || coalesce(': ' || last_error, '') || case when sent_at is not null then ' at' else '' end from public.notification_jobs where id = '${z.uuid().parse(id)}'`)

type Env = Readonly<Record<string, string | undefined>>
const base = (): Env => ({
  WEBHOOK_SECRET: secret, SUPABASE_URL: local.apiUrl, SUPABASE_SECRET_KEYS: JSON.stringify({ default: local.secretKey }),
  APP_ENV: 'local', EMAIL_MODE: 'send', PORTAL_URL: 'http://localhost:5173', ADMIN_URL: 'http://localhost:5174/', EMAIL_FROM: 'portal@example.test',
  RESEND_API_KEY: 're_test', RESEND_BASE_URL: resendUrl,
})
const run = async (id: unknown, changes: Env = {}, headers: Readonly<Record<string, string>> = { 'x-webhook-secret': secret }, method = 'POST'): Promise<number> => {
  const env: Env = { ...base(), ...changes }
  const request = new Request('http://function.test/', { method, headers, body: method === 'GET' ? null : typeof id === 'string' && id.startsWith('raw:') ? id.slice(4) : JSON.stringify({ id }) })
  return (await handle(request, { env: (name) => env[name], timeoutMs: 400 })).status
}

test('an accepted email is sent once, with its own key and link', async () => {
  const id = addJob()
  expect(await run(id)).toBe(204)
  expect(result(id)).toBe('sent at')
  expect(sent).toEqual([{ key: id, authorization: 'Bearer re_test', email: { from: 'portal@example.test', to: ['owner@example.test'], subject: 'Subject', text: 'Body\n\nhttp://localhost:5174/applications', html: renderHtml({ app: 'admin', subject: 'Subject', text: 'Body', link: 'http://localhost:5174/applications', path: '/applications' }) } }])
})

test('a portal email links to the portal, and an email without a path has no link', async () => {
  await run(addJob({ ...goodPayload, app: 'portal', path: '/orders' }))
  await run(addJob({ app: 'admin', subject: 'Subject', text: 'Body' }))
  expect(sent.map(({ email }) => email.text)).toEqual(['Body\n\nhttp://localhost:5173/orders', 'Body'])
  expect(sent[0]?.email.html).toContain('href="http://localhost:5173/orders"')
  expect(sent[0]?.email.html).toContain('See your order')
  expect(sent[1]?.email.html).not.toContain('If the button')
})

test('portal emails come from EMAIL_FROM_PORTAL when it is set; staff emails always from EMAIL_FROM', async () => {
  await run(addJob({ ...goodPayload, app: 'portal', path: '/orders' }), { EMAIL_FROM_PORTAL: 'orders@example.test' })
  await run(addJob(), { EMAIL_FROM_PORTAL: 'orders@example.test' })
  await run(addJob({ ...goodPayload, app: 'portal', path: '/orders' }))
  expect(sent.map(({ email }) => email.from)).toEqual(['orders@example.test', 'portal@example.test', 'portal@example.test'])
})

test('the same email triggered five times at once, and again later, is sent once', async () => {
  const id = addJob()
  expect(await Promise.all(Array.from({ length: 5 }, () => run(id)))).toEqual([204, 204, 204, 204, 204])
  expect(await run(id)).toBe(204)
  expect(sent).toHaveLength(1)
})

test.each([400, 401, 403, 404, 422, 429])('a definite refusal (%d) is failed and not retried', async (status) => {
  answers = [{ status }]
  const id = addJob()
  expect(await run(id)).toBe(204)
  expect(result(id)).toBe(`failed: The email provider answered ${String(status)}`)
  expect(sent).toHaveLength(1)
})

const unclear: readonly (Answer & Readonly<{ name: string; error: string }>)[] = [
  { name: 'a server error', status: 500, error: 'The email provider answered 500' },
  { name: 'a gateway error', status: 503, error: 'The email provider answered 503' },
  { name: 'a clash on the same key', status: 409, error: 'The email provider answered 409' },
  { name: 'no answer in time', status: 200, body: accepted.body ?? '', delayMs: 900, error: 'The email provider did not answer' },
  { name: 'a lost connection', status: 200, hangUp: true, error: 'The email provider did not answer' },
  { name: 'a redirect', status: 302, location: '/elsewhere', error: 'The email provider did not answer' },
  { name: 'a success without an id', status: 200, body: '{}', error: 'The email provider gave an unexpected answer' },
  { name: 'a success that is not JSON', status: 200, body: 'ok', error: 'The email provider gave an unexpected answer' },
]

test.each(unclear)('$name twice is unknown, after one retry with the same key', async (answer) => {
  answers = [answer, answer]
  const id = addJob()
  expect(await run(id)).toBe(204)
  expect(result(id)).toBe(`unknown: ${answer.error}`)
  expect(sent.map(({ key }) => key)).toEqual([id, id])
})

test.each(unclear)('$name and then success is sent', async (answer) => {
  answers = [answer, accepted]
  const id = addJob()
  await run(id)
  expect(result(id)).toBe('sent at')
})

test('an email that a newer email replaced after the first unclear try is not tried again', async () => {
  const job = distributorJob()
  const real = globalThis.fetch
  vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
    if (!z.string().parse(input).endsWith('recheck_notification_job')) return real(input, init)
    job.supersede()
    return real(input, { ...init, signal: AbortSignal.timeout(30_000) })
  })
  answers = [{ status: 500 }]
  expect(await run(job.id)).toBe(204)
  expect(sent.map(({ key }) => key)).toEqual([job.id])
  expect(result(job.id)).toBe('unknown: The email provider answered 500, and it was not tried again because it is out of date (a newer email replaced it, or what it said is no longer true)')
})

test('an email that is still the latest is tried again after an unclear answer', async () => {
  const job = distributorJob()
  answers = [{ status: 500 }, accepted]
  expect(await run(job.id)).toBe(204)
  expect(sent.map(({ key }) => key)).toEqual([job.id, job.id])
  expect(result(job.id)).toBe('sent at')
})

test('no answer and then a refusal stays unknown, because the first may have arrived', async () => {
  answers = [{ status: 500 }, { status: 422 }]
  const id = addJob()
  await run(id)
  expect(result(id)).toBe('unknown: The email provider answered 422')
})

test.each([
  { name: 'no secret', headers: {}, body: undefined, method: 'POST' },
  { name: 'wrong secret', headers: { 'x-webhook-secret': `${secret}x` }, body: undefined, method: 'POST' },
  { name: 'server key instead of the secret', headers: { authorization: `Bearer ${local.secretKey}` }, body: undefined, method: 'POST' },
  { name: 'GET', headers: { 'x-webhook-secret': secret }, body: undefined, method: 'GET' },
])('refused: $name', async ({ headers, method }) => {
  const id = addJob()
  expect(await run(id, {}, { ...headers }, method)).toBe(401)
  expect(result(id)).toBe('pending')
  expect(sent).toEqual([])
})

test.each(['raw:', 'raw:nonsense', 'raw:[]', 'raw:{}', 'not-an-id', 5, null])('a bad request is refused: %s', async (id) => {
  expect(await run(id)).toBe(400)
})

test('an unknown email id does nothing', async () => {
  expect(await run(randomUUID())).toBe(204)
  expect(sent).toEqual([])
})

test.each([
  { WEBHOOK_SECRET: undefined }, { WEBHOOK_SECRET: '' }, { WEBHOOK_SECRET: 'short' }, { SUPABASE_URL: undefined }, { SUPABASE_SECRET_KEYS: undefined },
  { SUPABASE_SECRET_KEYS: 'nonsense' }, { SUPABASE_SECRET_KEYS: '{}' }, { SUPABASE_SECRET_KEYS: '{"default":"eyJlegacy"}' },
])('without its own settings the function stops before claiming: %o', async (changes) => {
  const id = addJob()
  expect(await run(id, changes, { 'x-webhook-secret': changes.WEBHOOK_SECRET ?? secret })).toBe(500)
  expect(result(id)).toBe('pending')
})

test.each(['APP_ENV', 'EMAIL_MODE', 'PORTAL_URL', 'ADMIN_URL', 'EMAIL_FROM'])('a missing %s fails the email and says so', async (name) => {
  for (const value of [undefined, '']) {
    const id = addJob()
    expect(await run(id, { [name]: value })).toBe(204)
    expect(result(id)).toBe(`failed: Missing ${name}`)
  }
  expect(sent).toEqual([])
})

const production = { APP_ENV: 'production', EMAIL_MODE: 'send', PORTAL_URL: 'https://portal.example.test', ADMIN_URL: 'https://admin.example.test' } as const
test.each([
  ['log outside local', { ...production, EMAIL_MODE: 'log', RESEND_BASE_URL: undefined }],
  ['fail outside local', { ...production, EMAIL_MODE: 'fail', RESEND_BASE_URL: undefined }],
  ['a stand-in outside local', { ...production }],
  ['http links outside local', { ...production, PORTAL_URL: 'http://portal.example.test', RESEND_BASE_URL: undefined }],
  ['no key outside local', { ...production, RESEND_BASE_URL: undefined, RESEND_API_KEY: undefined }],
  ['the real Resend from local', { RESEND_BASE_URL: undefined }],
  ['the real Resend by name from local', { RESEND_BASE_URL: 'https://api.resend.com' }],
  ['another host from local', { RESEND_BASE_URL: 'http://127.0.0.1.example.test' }],
  ['no key in local send mode', { RESEND_API_KEY: undefined }],
  ['an unknown mode', { EMAIL_MODE: 'other' }],
  ['an unknown environment', { APP_ENV: 'staging' }],
  ['a bad sender', { EMAIL_FROM: 'nobody' }],
  ['a bad portal sender', { EMAIL_FROM_PORTAL: 'nobody' }],
  ['a bad address', { ADMIN_URL: 'javascript:alert(1)' }],
] as const)('refused settings: %s', async (_name, changes) => {
  const id = addJob()
  expect(await run(id, changes)).toBe(204)
  expect(result(id)).toBe('failed: Email settings are not valid for this environment')
  expect(sent).toEqual([])
})

test('in production the email goes to Resend itself', async () => {
  const real = globalThis.fetch
  const urls: string[] = []
  vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
    const url = z.string().parse(input)
    if (url.startsWith(local.apiUrl)) return real(input, init)
    urls.push(url)
    return Promise.resolve(new Response('{"id":"resend-1"}'))
  })
  const id = addJob()
  await run(id, { ...production, RESEND_BASE_URL: undefined })
  expect(urls).toEqual(['https://api.resend.com/emails'])
  expect(result(id)).toBe('sent at')
})

test('log mode records the email and sends nothing', async () => {
  const id = addJob()
  await run(id, { EMAIL_MODE: 'log' })
  expect(result(id)).toBe('sent at')
  expect(console.log).toHaveBeenCalledExactlyOnceWith(JSON.stringify({ email: id, to: 'owner@example.test', subject: 'Subject', text: 'Body\n\nhttp://localhost:5174/applications' }))
  expect(sent).toEqual([])
})

test('fail mode fails', async () => {
  const id = addJob()
  await run(id, { EMAIL_MODE: 'fail' })
  expect(result(id)).toBe('failed: EMAIL_MODE is fail')
})

test.each([
  ['no subject', { app: 'admin', text: 'Body' }], ['an empty subject', { ...goodPayload, subject: '' }], ['a subject over two lines', { ...goodPayload, subject: 'A\nBcc: x@example.test' }],
  ['no text', { app: 'admin', subject: 'S' }], ['another app', { ...goodPayload, app: 'other' }], ['a path to another site', { ...goodPayload, path: '//example.test' }],
  ['a path that is an address', { ...goodPayload, path: 'https://example.test' }], ['a number', { ...goodPayload, text: 5 }],
] as const)('a saved email with %s is failed, not sent', async (_name, payload) => {
  const id = addJob(payload)
  expect(await run(id)).toBe(204)
  expect(result(id)).toBe('failed: The saved email is not valid')
  expect(sent).toEqual([])
})

test('a saved email without a recipient is failed', async () => {
  const id = addJob(goodPayload, '')
  await run(id)
  expect(result(id)).toBe('failed: The saved email is not valid')
})

test('if the database cannot be reached the email stays pending', async () => {
  const id = addJob()
  expect(await run(id, { SUPABASE_URL: 'http://127.0.0.1:9' })).toBe(500)
  expect(result(id)).toBe('pending')
  expect(sent).toEqual([])
})

test('if the result cannot be saved the email stays sending, never sent', async () => {
  const real = globalThis.fetch
  vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) =>
    z.string().parse(input).endsWith('finish_notification_job') ? Promise.reject(new Error('lost')) : real(input, init))
  const id = addJob()
  expect(await run(id)).toBe(500)
  expect(result(id)).toBe('sending')
})

test('a key that is not a server key is never used', async () => {
  const calls = vi.spyOn(globalThis, 'fetch')
  expect(await run(randomUUID(), { SUPABASE_SECRET_KEYS: '{"default":"eyJlegacy"}' })).toBe(500)
  expect(calls).not.toHaveBeenCalled()
})

const answerFor = (name: string, response: () => Response): void => {
  const real = globalThis.fetch
  vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => z.string().parse(input).endsWith(name) ? Promise.resolve(response()) : real(input, init))
}

test('if somebody else already finished the email, the function says so', async () => {
  answerFor('finish_notification_job', () => new Response('false'))
  expect(await run(addJob())).toBe(500)
})

test('if the email cannot be checked again it is not tried again and stays sending', async () => {
  answers = [{ status: 500 }]
  answerFor('recheck_notification_job', () => new Response('null', { status: 503 }))
  const id = addJob()
  expect(await run(id)).toBe(500)
  expect(sent).toHaveLength(1)
  expect(result(id)).toBe('sending')
})

test('a failed claim is not mistaken for nothing to do', async () => {
  answerFor('claim_notification_job', () => new Response('null', { status: 503 }))
  expect(await run(addJob())).toBe(500)
  expect(sent).toEqual([])
})
