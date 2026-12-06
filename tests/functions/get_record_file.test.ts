import { randomUUID } from 'node:crypto'
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from 'vitest'
import { z } from 'zod'
import { handle } from '../../supabase/functions/get-record-file/handler.ts'
import { call, createUser, local, makeStaff, newEmail, removeEverythingFor, signIn, sql, staffSignIn, type TestUser } from '../auth/local'
import { newDistributor } from '../auth/orders'

type Env = Readonly<Record<string, string | undefined>>
const base: Env = {
  WEBHOOK_SECRET: 'test-webhook-secret-for-the-handler', SUPABASE_URL: local.apiUrl, SUPABASE_SECRET_KEYS: JSON.stringify({ default: local.secretKey }), SUPABASE_PUBLISHABLE_KEYS: JSON.stringify({ default: local.publishableKey }),
  APP_ENV: 'local', PORTAL_URL: 'http://localhost:5173', ADMIN_URL: 'http://localhost:5174',
}
const ask = (body: string, headers: Readonly<Record<string, string>>, changes: Env = {}): Promise<Response> => {
  const env: Env = { ...base, ...changes }
  return handle(new Request('http://function.test/', { method: 'POST', headers, body }), { env: (name) => env[name], timeoutMs: 5000 })
}
const get = (id: string, token: string): Promise<Response> => ask(JSON.stringify({ id }), { authorization: `Bearer ${token}` })
beforeEach(() => { vi.spyOn(console, 'error').mockReturnValue(undefined) })
afterEach(() => { vi.restoreAllMocks() })

const png = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'))
const remember = (email: string): void => { onTestFinished(() => { removeEverythingFor(email) }) }
const forget = (id: string): void => {
  sql(`begin; set local session_replication_role = replica;
    delete from public.br_change_history where by = '${id}'; delete from public.br_files where added_by = '${id}'; delete from public.br_entry_versions where by = '${id}';
    delete from public.br_entries where created_by = '${id}'; delete from public.br_requests where created_by = '${id}'; commit;`)
  sql(`begin; set local storage.allow_delete_query = 'true'; delete from storage.objects where bucket_id = 'records' and name like '${id}/%'; commit;`)
}
const staff = async (): Promise<Readonly<{ user: TestUser; token: string }>> => {
  const email = newEmail()
  remember(email)
  const user = await createUser(email)
  makeStaff(user)
  onTestFinished(() => { forget(user.id) })
  return { user, token: await staffSignIn(user) }
}

const receipt = async ({ user, token }: Readonly<{ user: TestUser; token: string }>): Promise<Readonly<{ file: string; path: string }>> => {
  const key = randomUUID()
  const path = `${user.id}/${key}/${randomUUID()}`
  const put = await fetch(`${local.apiUrl}/storage/v1/object/records/${path}`, { method: 'POST', headers: { apikey: local.publishableKey, authorization: `Bearer ${token}`, 'content-type': 'image/png', 'x-upsert': 'false' }, body: png })
  expect(put.status).toBe(200)
  const fuel = sql(`select c.id from public.br_categories c join public.br_category_groups g on g.id = c.group_id where g.name = 'Delivery and logistics' and c.name = 'Fuel'`)
  const day = sql(`select (now() at time zone 'Africa/Lagos')::date`)
  await call(z.object({ result: z.literal('done') }), { path: '/rest/v1/rpc/br_record_entry', token, body: { request_key: key, kind: 'expense', paid_on: day, amount_kobo: 1000, category_id: fuel, method: 'cash', file_paths: [path] } })
  return { file: z.uuid().parse(sql(`select id from public.br_files where storage_path = '${path}'`)), path }
}

test('an admin opens the receipt bytes, and nobody else does', async () => {
  const admin = await staff()
  const { file } = await receipt(admin)
  const other = await staff()
  for (const token of [admin.token, other.token]) {
    const response = await get(file, token)
    expect([response.status, response.headers.get('content-type'), response.headers.get('cache-control'), response.headers.get('x-content-type-options')]).toEqual([200, 'image/png', 'no-store', 'nosniff'])
    expect(Buffer.from(await response.arrayBuffer()).equals(Buffer.from(png))).toBe(true)
  }
  const buyer = await newDistributor(remember)
  expect((await get(file, buyer.token)).status).toBe(403)
  const email = newEmail()
  remember(email)
  expect((await get(file, await signIn(await createUser(email)))).status).toBe(403)
  sql(`update public.admins set status = 'removed' where user_id = '${other.user.id}'`)
  expect((await get(file, other.token)).status).toBe(403)
  sql(`delete from auth.sessions where user_id = '${admin.user.id}'`)
  expect((await get(file, admin.token)).status).toBe(403)
})

test('a removed receipt is refused, and a file that has gone is not found', async () => {
  const admin = await staff()
  const { file, path } = await receipt(admin)
  sql(`begin; set local storage.allow_delete_query = 'true'; delete from storage.objects where bucket_id = 'records' and name = '${path}'; commit;`)
  expect((await get(file, admin.token)).status).toBe(404)
  sql(`update public.br_files set removed_at = now(), removed_by = '${admin.user.id}', remove_reason = 'Wrong photo' where id = '${file}'`)
  expect((await get(file, admin.token)).status).toBe(403)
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
  const admin = await staff()
  const { file } = await receipt(admin)
  const url = `${local.apiUrl}/functions/v1/get-record-file`
  const body = JSON.stringify({ id: file })
  const good = await fetch(url, { method: 'POST', headers: { authorization: `Bearer ${admin.token}`, apikey: local.publishableKey, 'content-type': 'application/json' }, body })
  expect(good.status).toBe(200)
  expect(Buffer.from(await good.arrayBuffer()).equals(Buffer.from(png))).toBe(true)
  for (const headers of [{}, { apikey: local.publishableKey }, { authorization: 'Bearer aaaa.bbbb.cccc' }]) expect((await fetch(url, { method: 'POST', headers, body })).status).toBe(401)
})
