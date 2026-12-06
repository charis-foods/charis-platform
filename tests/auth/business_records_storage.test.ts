import { randomUUID } from 'node:crypto'
import { expect, onTestFinished, test } from 'vitest'
import { createUser, local, makeStaff, newEmail, removeEverythingFor, signIn, sql, staffSignIn, type TestUser } from './local'
import { newDistributor } from './orders'

const png = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'))
const remember = (email: string): void => { onTestFinished(() => { removeEverythingFor(email) }) }
const person = async (): Promise<TestUser> => {
  const email = newEmail()
  remember(email)
  return createUser(email)
}
const admin = async (): Promise<Readonly<{ user: TestUser; token: string }>> => {
  const user = await person()
  makeStaff(user)
  return { user, token: await staffSignIn(user) }
}
const forget = (prefix: string): void => {
  onTestFinished(() => { sql(`begin; set local storage.allow_delete_query = 'true'; delete from storage.objects where bucket_id = 'records' and name like '${prefix}/%'; commit;`) })
}
const put = async (token: string | null, path: string, upsert = false): Promise<number> =>
  (await fetch(`${local.apiUrl}/storage/v1/object/records/${path}`, {
    method: 'POST',
    headers: { apikey: local.publishableKey, ...(token === null ? {} : { authorization: `Bearer ${token}` }), 'content-type': 'image/png', 'x-upsert': String(upsert) },
    body: png,
  })).status
const path = (owner: string): string => `${owner}/${randomUUID()}/${randomUUID()}`
const stored = (name: string): string => sql(`select count(*) from storage.objects where bucket_id = 'records' and name = '${name}'`)

test('an admin uploads into their own folder under a request key, and nobody else can upload', async () => {
  const { user, token } = await admin()
  forget(user.id)
  const mine = path(user.id)
  expect(await put(token, mine)).toBe(200)
  expect(stored(mine)).toBe('1')
  const other = await admin()
  forget(other.user.id)
  expect(await put(token, path(other.user.id))).not.toBe(200)
  expect(await put(token, `${user.id}/not-a-key/${randomUUID()}`)).not.toBe(200)
  expect(await put(token, `${user.id}/${randomUUID()}`)).not.toBe(200)
  expect(await put(null, path(user.id))).not.toBe(200)
  const distributor = await newDistributor(remember)
  expect(await put(distributor.token, path(distributor.id))).not.toBe(200)
  const halfway = await person()
  makeStaff(halfway)
  forget(halfway.id)
  expect(await put(await signIn(halfway), path(halfway.id))).not.toBe(200)
})

test('no role can read, overwrite or delete a records file, admins included', async () => {
  const { user, token } = await admin()
  forget(user.id)
  const mine = path(user.id)
  expect(await put(token, mine)).toBe(200)
  const read = await fetch(`${local.apiUrl}/storage/v1/object/authenticated/records/${mine}`, { headers: { apikey: local.publishableKey, authorization: `Bearer ${token}` } })
  expect(read.status).not.toBe(200)
  expect(await put(token, mine, true)).not.toBe(200)
  expect((await fetch(`${local.apiUrl}/storage/v1/object/records/${mine}`, { method: 'DELETE', headers: { apikey: local.publishableKey, authorization: `Bearer ${token}` } })).status).toBeGreaterThanOrEqual(400)
  expect(stored(mine)).toBe('1')
})

const upload = async (token: string, name: string, type: string, bytes: Uint8Array<ArrayBuffer>): Promise<number> =>
  (await fetch(`${local.apiUrl}/storage/v1/object/records/${name}`, { method: 'POST', headers: { apikey: local.publishableKey, authorization: `Bearer ${token}`, 'content-type': type, 'x-upsert': 'false' }, body: bytes })).status
const session = (id: string): string => sql(`select id from auth.sessions where user_id = '${id}' order by created_at desc limit 1`)
const claims = (id: string): string => JSON.stringify({ sub: id, session_id: session(id), role: 'authenticated', aal: 'aal2' })

test('a real upload is accepted by the record call, and the bucket refuses files over 10 MB and other types', async () => {
  const { user, token } = await admin()
  forget(user.id)
  const key = randomUUID()
  const name = `${user.id}/${key}/${randomUUID()}`
  expect(await upload(token, name, 'image/png', png)).toBe(200)
  const fuel = sql(`select c.id from public.br_categories c join public.br_category_groups g on g.id = c.group_id where g.name = 'Delivery and logistics' and c.name = 'Fuel'`)
  const result = sql(`begin; select set_config('request.jwt.claims', '${claims(user.id)}', true) is null;
    select public.br_record_entry('${key}', 'expense', (now() at time zone 'Africa/Lagos')::date, 1000, '${fuel}', null, null, 'cash', null, null, null, null, array['${name}']) ->> 'result'; commit;`)
  expect(result).toMatch(/^done$/m)
  expect(sql(`select mime_type || ' ' || size_bytes from public.br_files where storage_path = '${name}'`)).toBe(`image/png ${String(png.length)}`)
  onTestFinished(() => { sql(`begin; set local session_replication_role = replica; delete from public.br_change_history where by = '${user.id}'; delete from public.br_files where added_by = '${user.id}';
    delete from public.br_entry_versions where by = '${user.id}'; delete from public.br_entries where created_by = '${user.id}'; delete from public.br_requests where created_by = '${user.id}'; commit;`) })
  expect(await upload(token, path(user.id), 'image/png', new Uint8Array(10485761))).not.toBe(200)
  expect(await upload(token, path(user.id), 'text/plain', png)).not.toBe(200)
  expect(await upload(token, path(user.id), 'image/png', new Uint8Array(10485760))).toBe(200)
})

test('a removed admin cannot upload, and no admin can read a records file by any route', async () => {
  const { user, token } = await admin()
  forget(user.id)
  const mine = path(user.id)
  expect(await put(token, mine)).toBe(200)
  for (const route of [`/storage/v1/object/records/${mine}`, `/storage/v1/object/public/records/${mine}`]) {
    expect((await fetch(`${local.apiUrl}${route}`, { headers: { apikey: local.publishableKey, authorization: `Bearer ${token}` } })).status).not.toBe(200)
  }
  const listed = await fetch(`${local.apiUrl}/storage/v1/object/list/records`, { method: 'POST', headers: { apikey: local.publishableKey, authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify({ prefix: user.id }) })
  expect(listed.status === 200 ? await listed.json() : []).toEqual([])
  const signed = await fetch(`${local.apiUrl}/storage/v1/object/sign/records/${mine}`, { method: 'POST', headers: { apikey: local.publishableKey, authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify({ expiresIn: 60 }) })
  expect(signed.status).not.toBe(200)
  sql(`update public.admins set status = 'removed' where user_id = '${user.id}'`)
  expect(await put(token, path(user.id))).not.toBe(200)
})
