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
const forget = (names: readonly string[]): void => {
  onTestFinished(() => {
    sql(`begin; set local storage.allow_delete_query = 'true'; delete from storage.objects where bucket_id = 'blog-images' and name in (${names.map((n) => `'${n}'`).join(', ')}); commit;`)
  })
}
const put = async (token: string | null, name: string, type = 'image/png', body: Uint8Array<ArrayBuffer> = png, upsert = false): Promise<number> =>
  (await fetch(`${local.apiUrl}/storage/v1/object/blog-images/${name}`, {
    method: 'POST',
    headers: { apikey: local.publishableKey, ...(token === null ? {} : { authorization: `Bearer ${token}` }), 'content-type': type, 'x-upsert': String(upsert) },
    body,
  })).status
const post = (suffix = '.png'): string => `posts/${randomUUID()}${suffix}`
const stored = (name: string): string => sql(`select count(*) from storage.objects where bucket_id = 'blog-images' and name = '${name}'`)

test('an admin adds a post picture, its card copy and a photo in their own author folder, and anyone can read them by address', async () => {
  const { user, token } = await admin()
  const id = randomUUID()
  const names = [`posts/${id}.png`, `posts/${id}-card.png`, `authors/${user.id}/${randomUUID()}.jpg`]
  forget(names)
  for (const name of names) expect([name, await put(token, name, name.endsWith('.jpg') ? 'image/jpeg' : 'image/png')]).toEqual([name, 200])
  const read = await fetch(`${local.apiUrl}/storage/v1/object/public/blog-images/${names[0] ?? ''}`)
  expect(read.status).toBe(200)
  expect(new Uint8Array(await read.arrayBuffer())).toEqual(png)
})

test('signed out, a distributor, an admin without the second code and a removed admin cannot add a picture', async () => {
  const names = [post(), post(), post(), post()]
  forget(names)
  expect(await put(null, names[0] ?? '')).not.toBe(200)
  const distributor = await newDistributor(remember)
  expect(await put(distributor.token, names[1] ?? '')).not.toBe(200)
  const halfway = await person()
  makeStaff(halfway)
  expect(await put(await signIn(halfway), names[2] ?? '')).not.toBe(200)
  const { user, token } = await admin()
  sql(`update public.admins set status = 'removed' where user_id = '${user.id}'`)
  expect(await put(token, names[3] ?? '')).not.toBe(200)
  for (const name of names) expect(stored(name)).toBe('0')
})

test("an admin cannot add into another admin's author folder, under a bad name, or in another type", async () => {
  const { token } = await admin()
  const other = await admin()
  const refused = [
    [`authors/${other.user.id}/${randomUUID()}.png`, 'image/png'],
    [`posts/${randomUUID()}.gif`, 'image/png'],
    [`posts/${randomUUID()}.jpeg`, 'image/jpeg'],
    ['posts/picture.png', 'image/png'],
    [`posts/${randomUUID().toUpperCase()}.png`, 'image/png'],
    [`other/${randomUUID()}.png`, 'image/png'],
    [post('.jpg'), 'image/heic'],
    [post('.jpg'), 'image/webp'],
    [post('.png'), 'image/gif'],
  ] as const
  forget(refused.map(([name]) => name))
  for (const [name, type] of refused) expect([name, type, await put(token, name, type)]).not.toEqual([name, type, 200])
  for (const [name] of refused) expect(stored(name)).toBe('0')
})

test('exactly 5 MB is accepted and one byte more is refused', async () => {
  const { token } = await admin()
  const [fits, over] = [post(), post()]
  forget([fits, over])
  expect(await put(token, fits, 'image/png', new Uint8Array(5242880))).toBe(200)
  expect(await put(token, over, 'image/png', new Uint8Array(5242881))).not.toBe(200)
  expect(stored(over)).toBe('0')
})

test('a picture cannot be overwritten, upserted or deleted, even by the admin who added it', async () => {
  const { token } = await admin()
  const name = post()
  forget([name])
  expect(await put(token, name)).toBe(200)
  expect(await put(token, name)).not.toBe(200)
  expect(await put(token, name, 'image/png', png, true)).not.toBe(200)
  const replaced = await fetch(`${local.apiUrl}/storage/v1/object/blog-images/${name}`, { method: 'PUT', headers: { apikey: local.publishableKey, authorization: `Bearer ${token}`, 'content-type': 'image/png' }, body: png })
  expect(replaced.status).not.toBe(200)
  const deleted = await fetch(`${local.apiUrl}/storage/v1/object/blog-images/${name}`, { method: 'DELETE', headers: { apikey: local.publishableKey, authorization: `Bearer ${token}` } })
  expect(deleted.status).toBeGreaterThanOrEqual(400)
  expect(stored(name)).toBe('1')
})

test('the blog-images bucket is public with its limits, and product-images is unchanged', () => {
  expect(sql(`select string_agg(id || ':' || public || ':' || file_size_limit || ':' || array_to_string(allowed_mime_types, ','), ' ' order by id) from storage.buckets where id in ('blog-images', 'product-images')`))
    .toBe('blog-images:true:5242880:image/jpeg,image/png product-images:true:10485760:image/jpeg,image/png')
})
