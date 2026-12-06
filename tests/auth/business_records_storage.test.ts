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
