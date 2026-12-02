import { randomUUID } from 'node:crypto'
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from 'vitest'
import { z } from 'zod'
import { handle } from '../../supabase/functions/get-receipt/handler.ts'
import { call, createUser, local, makeStaff, newEmail, removeEverythingFor, signIn, sql, staffSignIn, type TestUser } from '../auth/local'
import { newDistributor, placeOrder, type Distributor } from '../auth/orders'

type Env = Readonly<Record<string, string | undefined>>
const base: Env = {
  WEBHOOK_SECRET: 'test-webhook-secret-for-the-handler', SUPABASE_URL: local.apiUrl, SUPABASE_SECRET_KEYS: JSON.stringify({ default: local.secretKey }), SUPABASE_PUBLISHABLE_KEYS: JSON.stringify({ default: local.publishableKey }),
  APP_ENV: 'local', PORTAL_URL: 'http://localhost:5173', ADMIN_URL: 'http://localhost:5174',
}
const ask = (body: string, headers: Readonly<Record<string, string>>, changes: Env = {}, method = 'POST'): Promise<Response> => {
  const env: Env = { ...base, ...changes }
  return handle(new Request('http://function.test/', { method, headers, body: method === 'GET' ? null : body }), { env: (name) => env[name], timeoutMs: 5000 })
}
const get = (id: string, token: string): Promise<Response> => ask(JSON.stringify({ id }), { authorization: `Bearer ${token}` })
beforeEach(() => { vi.spyOn(console, 'error').mockReturnValue(undefined) })
afterEach(() => { vi.restoreAllMocks() })

const remember = (email: string): void => { onTestFinished(() => { removeEverythingFor(email) }) }
const person = async (): Promise<TestUser> => {
  const email = newEmail()
  remember(email)
  return createUser(email)
}
export const png = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'))

const put = async ({ token }: Distributor, path: string, type = 'image/png', bytes: Uint8Array<ArrayBuffer> = png): Promise<number> =>
  (await fetch(`${local.apiUrl}/storage/v1/object/receipts/${path}`, { method: 'POST', headers: { apikey: local.publishableKey, authorization: `Bearer ${token}`, 'content-type': type, 'x-upsert': 'false' }, body: bytes })).status

const report = async (buyer: Distributor): Promise<Readonly<{ file: string; path: string }>> => {
  const order = await placeOrder(buyer)
  sql(`update public.invoices set pdf_status = 'ready', pdf_sha256 = repeat('a', 64), pdf_ready_at = coalesce(pdf_ready_at, now()) where order_id = '${order}'`)
  const key = randomUUID()
  const path = `${buyer.distributorId}/${key}/${randomUUID()}`
  expect(await put(buyer, path)).toBe(200)
  const today = sql(`select (now() at time zone 'Africa/Lagos')::date`)
  await call(z.object({ result: z.literal('submitted') }), { path: '/rest/v1/rpc/submit_payment', token: buyer.token, body: { order_id: order, idem_key: key, amount_kobo: 100, payment_date: today, payer: 'Ada', bank_ref: '', note: '', file_paths: [path] } })
  return { file: z.uuid().parse(sql(`select f.id from public.submission_files f where f.storage_path = '${path}'`)), path }
}

test('the owner and staff open the same bytes, and nobody else does', async () => {
  const [mine, other] = [await newDistributor(remember), await newDistributor(remember)]
  const { file } = await report(mine)
  const staff = await person()
  makeStaff(staff)
  for (const token of [mine.token, await staffSignIn(staff)]) {
    const response = await get(file, token)
    expect([response.status, response.headers.get('content-type'), response.headers.get('cache-control'), response.headers.get('x-content-type-options')]).toEqual([200, 'image/png', 'no-store', 'nosniff'])
    expect(Buffer.from(await response.arrayBuffer()).equals(Buffer.from(png))).toBe(true)
  }
  expect((await get(file, other.token)).status).toBe(403)
  expect((await get(file, await signIn(await person()))).status).toBe(403)
  sql(`delete from auth.sessions where user_id = '${mine.id}'`)
  expect((await get(file, mine.token)).status).toBe(403)
})

test('a file that has gone is not found', async () => {
  const mine = await newDistributor(remember)
  const { file, path } = await report(mine)
  expect((await fetch(`${local.apiUrl}/storage/v1/object/receipts/${path}`, { method: 'DELETE', headers: { apikey: local.secretKey } })).status).toBe(200)
  expect((await get(file, mine.token)).status).toBe(404)
})

test.each([['no session', {}], ['the server key', { authorization: `Bearer ${local.secretKey}` }], ['the webhook secret', { 'x-webhook-secret': 'test-webhook-secret-for-the-handler' }]] as const)('refused: %s', async (_name, headers) => {
  expect((await ask(JSON.stringify({ id: randomUUID() }), { ...headers })).status).toBe(401)
})

test.each(['', '{}', '{"id":"x"}', '[]'])('a bad request is refused: %s', async (body) => {
  expect((await ask(body, { authorization: 'Bearer a.b.c' })).status).toBe(400)
})

test.each(Object.keys(base))('without %s the function stops', async (name) => {
  expect((await ask(JSON.stringify({ id: randomUUID() }), { authorization: 'Bearer a.b.c' }, { [name]: undefined })).status).toBe(500)
})

test('the real function opens a receipt, and its address alone gives nothing', async () => {
  const mine = await newDistributor(remember)
  const { file } = await report(mine)
  const url = `${local.apiUrl}/functions/v1/get-receipt`
  const body = JSON.stringify({ id: file })
  const good = await fetch(url, { method: 'POST', headers: { authorization: `Bearer ${mine.token}`, apikey: local.publishableKey, 'content-type': 'application/json' }, body })
  expect(good.status).toBe(200)
  expect(Buffer.from(await good.arrayBuffer()).equals(Buffer.from(png))).toBe(true)
  for (const headers of [{}, { apikey: local.publishableKey }, { authorization: 'Bearer aaaa.bbbb.cccc' }]) expect((await fetch(url, { method: 'POST', headers, body })).status).toBe(401)
})

test('receipts: own folder, allowed types and sizes, and never replaced or deleted', async () => {
  const [mine, other] = [await newDistributor(remember), await newDistributor(remember)]
  const folder = `${mine.distributorId}/${randomUUID()}`
  const first = `${folder}/${randomUUID()}`
  expect(await put(mine, first)).toBe(200)
  expect(await put(mine, first)).toBeGreaterThanOrEqual(400)
  expect(await put(other, `${folder}/${randomUUID()}`)).toBeGreaterThanOrEqual(400)
  for (const type of ['image/heic', 'text/html', 'image/svg+xml', 'application/octet-stream']) expect(await put(mine, `${folder}/${randomUUID()}`, type)).toBeGreaterThanOrEqual(400)
  expect(await put(mine, `${folder}/${randomUUID()}`, 'application/pdf', new Uint8Array(10 * 1024 * 1024))).toBe(200)
  expect(await put(mine, `${folder}/${randomUUID()}`, 'application/pdf', new Uint8Array(10 * 1024 * 1024 + 1))).toBeGreaterThanOrEqual(400)
  const headers = { apikey: local.publishableKey, authorization: `Bearer ${mine.token}` }
  expect((await fetch(`${local.apiUrl}/storage/v1/object/receipts/${first}`, { method: 'DELETE', headers })).status).toBeGreaterThanOrEqual(400)
  expect((await fetch(`${local.apiUrl}/storage/v1/object/receipts/${first}`, { method: 'POST', headers: { ...headers, 'content-type': 'image/png', 'x-upsert': 'true' }, body: png })).status).toBeGreaterThanOrEqual(400)
  expect((await fetch(`${local.apiUrl}/storage/v1/object/sign/receipts/${first}`, { method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body: '{"expiresIn":60}' })).status).toBeGreaterThanOrEqual(400)
})
