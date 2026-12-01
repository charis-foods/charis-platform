import { testEnv } from '../env'
import { randomUUID } from 'node:crypto'
import { expect, onTestFinished, test } from 'vitest'
import { z } from 'zod'
import { call, createUser, emailsTo, emptySchema, errorSchema, followLink, local, newEmail, readClaims, removeEverythingFor, rpc, savedEmails, setStatus, signIn, sql, waitFor, type Reply, type SavedEmail } from './local'

const terms = '2026-11-30-draft'
const profile = { contact_name: 'Test Contact', business_name: 'Test Foods', phone: '+234 803 123 4567', location_id: 1, delivery_address: '1 Test Street' }

const registeredSchema = z.strictObject({ dealer_ref: z.string().regex(/^CHR-D-\d{5,}$/), status: z.enum(['pending', 'approved', 'declined']) })
const statusSchema = z.discriminatedUnion('status', [
  z.strictObject({ status: z.literal('signed_out') }),
  z.strictObject({ status: z.literal('no_profile'), email: z.email(), verified: z.boolean(), has_password: z.boolean() }),
  z.strictObject({ status: z.literal('pending') }),
  z.strictObject({ status: z.literal('approved') }),
  z.strictObject({ status: z.literal('declined'), reason: z.string().nullable(), contact_phone: z.string().nullable(), contact_email: z.string().nullable() }),
])
const fieldErrorsSchema = z.object({ message: z.literal('invalid_fields'), details: z.string() })
const profileRow = z.strictObject({
  dealer_ref: z.string(), contact_name: z.string(), business_name: z.string(), email: z.email(), phone: z.string(), location_id: z.int(),
  state: z.string(), city_lga: z.string(), delivery_address: z.string(), approval_status: z.string(), created_at: z.iso.datetime({ offset: true }),
})

const register = (token: string): Promise<Reply<z.infer<typeof registeredSchema>>> => rpc(registeredSchema, 'register_distributor', { profile, terms_version: terms }, token)
const status = async (token: string): Promise<z.infer<typeof statusSchema>> => (await rpc(statusSchema, 'my_account_status', null, token)).data
const myProfile = async (token: string): Promise<readonly z.infer<typeof profileRow>[]> => (await call(z.array(profileRow), { path: '/rest/v1/my_profile?select=*', method: 'GET', token })).data

const freshEmail = (): string => {
  const email = newEmail()
  onTestFinished(() => { removeEverythingFor(email) })
  return email
}
const newToken = async (): Promise<Readonly<{ email: string; token: string }>> => {
  const email = freshEmail()
  return { email, token: await signIn(await createUser(email)) }
}
const signUp = (email: string, password: string): Promise<Reply<unknown>> => call(z.unknown(), { path: '/auth/v1/signup', body: { email, password } })
const passwordSignIn = (email: string, password: string): Promise<Reply<unknown>> => call(z.unknown(), { path: '/auth/v1/token?grant_type=password', body: { email, password } })
const tokenFromLatestEmail = async (email: string): Promise<string> => {
  const [latest] = await emailsTo(email)
  return z.jwt().parse((await followLink(z.string().parse(latest))).get('access_token'))
}

test('sign up, verify by email, register, and see only your own profile', async () => {
  const email = freshEmail()
  expect((await signUp(email, randomUUID())).status).toBe(200)
  const token = await tokenFromLatestEmail(email)
  expect(await status(token)).toEqual({ status: 'no_profile', email, verified: true, has_password: false })
  expect(await myProfile(token)).toEqual([])
  const { data } = await register(token)
  expect(data.status).toBe('pending')
  expect(await status(token)).toEqual({ status: 'pending' })
  expect(await myProfile(token)).toEqual([expect.objectContaining({ dealer_ref: data.dealer_ref, email, phone: '08031234567', approval_status: 'pending' })])
  const other = await newToken()
  await register(other.token)
  expect((await myProfile(other.token)).map((row) => row.email)).toEqual([other.email])
})

test('a password chosen by a stranger before the owner verifies does not work', async () => {
  const email = freshEmail()
  const stranger = randomUUID()
  await signUp(email, stranger)
  expect((await passwordSignIn(email, stranger)).status).toBe(400)
  const token = await tokenFromLatestEmail(email)
  expect((await passwordSignIn(email, stranger)).status).toBe(400)
  expect(await status(token)).toMatchObject({ status: 'no_profile', has_password: false })
})

test('a person who lost that session gets in again with Forgot password', async () => {
  const email = freshEmail()
  await signUp(email, randomUUID())
  await tokenFromLatestEmail(email)
  await new Promise((resolve) => setTimeout(resolve, 1500))
  expect((await call(emptySchema, { path: '/auth/v1/recover', body: { email } })).status).toBe(200)
  const token = await tokenFromLatestEmail(email)
  const password = randomUUID()
  expect((await call(z.unknown(), { path: '/auth/v1/user', method: 'PUT', token, body: { password } })).status).toBe(200)
  expect((await passwordSignIn(email, password)).status).toBe(200)
  expect(await status(token)).toMatchObject({ status: 'no_profile', has_password: true })
})

test('signing up again with a registered email creates nothing', async () => {
  const { email, token } = await newToken()
  await register(token)
  const before = sql(`select count(*) || '/' || (select count(*) from public.distributors) from auth.users`)
  await signUp(email, randomUUID())
  expect(sql(`select count(*) || '/' || (select count(*) from public.distributors) from auth.users`)).toBe(before)
  expect(await emailsTo(email)).toEqual([])
})

test('the sign-up reply for a registered email looks like a new one', async () => {
  const replySchema = z.looseObject({ email: z.email(), aud: z.string() })
  const { email, token } = await newToken()
  await register(token)
  const [known, fresh] = [await signUp(email, randomUUID()), await signUp(freshEmail(), randomUUID())]
  expect(known.status).toBe(200)
  expect(fresh.status).toBe(200)
  expect(Object.keys(replySchema.parse(known.data)).sort()).toEqual(Object.keys(replySchema.parse(fresh.data)).sort())
})

test('registering twice, or ten times at once, gives one account and one reference', async () => {
  const { email, token } = await newToken()
  const replies = await Promise.all(Array.from({ length: 10 }, () => register(token)))
  expect(new Set(replies.map((reply) => reply.data.dealer_ref)).size).toBe(1)
  expect((await register(token)).data).toEqual(replies[0]?.data)
  expect(sql(`select count(*) || '/' || (select count(*) from public.distributor_events e join public.distributors d on d.id = e.distributor_id where d.email = '${email}') from public.distributors where email = '${email}'`)).toBe('1/1')
})

test('every wrong field is reported at once', async () => {
  const { token } = await newToken()
  const reply = await rpc(fieldErrorsSchema, 'register_distributor', { profile: { contact_name: ' ', phone: '123', location_id: 999999, delivery_address: 'x'.repeat(301) }, terms_version: 'old' }, token)
  expect(reply.status).toBe(400)
  expect(JSON.parse(reply.data.details)).toEqual({ contact_name: 'required', business_name: 'required', phone: 'invalid', location_id: 'invalid', delivery_address: 'too_long', terms_version: 'invalid' })
  expect(await status(token)).toMatchObject({ status: 'no_profile' })
})

test('a signed-out or ended session can do nothing', async () => {
  const { token } = await newToken()
  await register(token)
  await call(emptySchema, { path: '/auth/v1/logout?scope=local', token })
  expect(readClaims(token).exp * 1000).toBeGreaterThan(Date.now())
  expect(await status(token)).toEqual({ status: 'signed_out' })
  expect(await myProfile(token)).toEqual([])
  for (const reply of [
    await rpc(errorSchema, 'register_distributor', { profile, terms_version: terms }, token),
    await rpc(errorSchema, 'update_profile', { fields: profile }, token),
    await rpc(errorSchema, 'update_profile', { fields: profile }),
  ]) expect(reply.data.code).toBe('42501')
})

test('declined people see only the reason; closed accounts get nothing at once', async () => {
  const { email, token } = await newToken()
  await register(token)
  setStatus(email, 'declined', 'We do not deliver there yet.')
  expect(await status(token)).toEqual({ status: 'declined', reason: 'We do not deliver there yet.', contact_phone: '08000000000', contact_email: 'contact@example.test' })
  expect(await myProfile(token)).toEqual([])
  setStatus(email, 'closed', 'Closed.')
  expect(await status(token)).toEqual({ status: 'signed_out' })
  expect(await myProfile(token)).toEqual([])
  expect((await rpc(errorSchema, 'register_distributor', { profile, terms_version: terms }, token)).data.code).toBe('42501')
  expect((await rpc(errorSchema, 'update_profile', { fields: profile }, token)).data.code).toBe('42501')
})

test.each(['distributors', 'distributor_events', 'terms_versions', 'settings', 'settings_history', 'notification_jobs', 'admin_notifications', 'admins'] as const)('%s cannot be read or written through the web address', async (table) => {
  const { token } = await newToken()
  await register(token)
  for (const key of [local.publishableKey, local.secretKey]) {
    expect((await call(errorSchema, { path: `/rest/v1/${table}?select=*`, method: 'GET', key })).data.code).toBe('42501')
  }
  expect(await call(z.array(z.unknown()), { path: `/rest/v1/${table}?select=*`, method: 'GET', token })).toEqual({ status: 200, data: [] })
  expect((await call(errorSchema, { path: `/rest/v1/${table}`, token, body: {} })).data.code).toBe('42501')
})

test('anyone can read the places, signed out included', async () => {
  const reply = await call(z.array(z.object({ id: z.int(), state: z.string(), city_lga: z.string() })), { path: '/rest/v1/locations?select=*', method: 'GET' })
  expect(reply.data).toHaveLength(774)
})

test('the sign-in email is copied when it changes', async () => {
  const { email, token } = await newToken()
  await register(token)
  const changed = freshEmail()
  await call(z.unknown(), { path: `/auth/v1/admin/users/${readClaims(token).sub}`, key: local.secretKey, method: 'PUT', body: { email: changed, email_confirm: true } })
  expect((await myProfile(token)).map((row) => row.email)).toEqual([changed])
  expect(sql(`select count(*) from public.distributors where email = '${email}'`)).toBe('0')
})

test('registering alerts staff and emails each recipient, through the real function', async () => {
  const { email, token } = await newToken()
  const { data } = await register(token)
  await register(token)
  const emails = await waitFor(() => savedEmails(email), (list) => list.every((job) => job.status === 'sent'))
  const expected = ['staff1@example.test', 'staff2@example.test'].map((recipient, index): SavedEmail => ({
    id: emails[index]?.id ?? '', recipient, template: 'new_application', status: 'sent', last_error: null, path: '/applications',
    subject: `New distributor application ${data.dealer_ref}`, text: 'Test Foods has applied to become a distributor.',
  }))
  expect(emails).toEqual(expected)
  expect(sql(`select n.type || '|' || n.title from public.admin_notifications n join public.distributors d on d.id = n.distributor_id where d.email = '${email}'`)).toBe('new_application|New application: Test Foods')
})

const setVault = (name: 'send_notifications_url' | 'webhook_secret', value: string): void => {
  sql(`select vault.update_secret((select id from vault.secrets where name = '${name}'), '${value}')`)
}

test.each([
  { problem: 'the function cannot be reached', name: 'send_notifications_url', bad: 'http://supabase_kong_charis:9/none' },
  { problem: 'the address is not an address', name: 'send_notifications_url', bad: 'nonsense' },
  { problem: 'the secret is wrong', name: 'webhook_secret', bad: 'wrong-secret-wrong-secret-wrong' },
] as const)('registration still works when $problem', async ({ name, bad }) => {
  const good = sql(`select decrypted_secret from vault.decrypted_secrets where name = '${name}'`)
  onTestFinished(() => { setVault(name, good) })
  setVault(name, bad)
  const { email, token } = await newToken()
  expect((await register(token)).data.status).toBe('pending')
  await new Promise((resolve) => setTimeout(resolve, 2000))
  expect(savedEmails(email).map((job) => job.status)).toEqual(['pending', 'pending'])
})

test.each([['empty', ''], ['wrong', 'wrong'], ['one letter short', testEnv.WEBHOOK_SECRET.slice(0, -1)]])('the real function refuses a secret that is %s', async (_name, secret) => {
  const url = `${local.apiUrl}/functions/v1/send-notifications`
  for (const headers of [{ 'x-webhook-secret': secret }, { 'x-webhook-secret': secret, apikey: local.secretKey, authorization: `Bearer ${local.secretKey}` }]) {
    expect((await fetch(url, { method: 'POST', headers, body: JSON.stringify({ id: randomUUID() }) })).status).toBe(401)
  }
})

test.each(['net', 'vault', 'auth', 'private'])('the %s area cannot be reached through the web address', async (area) => {
  const { token } = await newToken()
  for (const key of [local.publishableKey, local.secretKey]) {
    expect(await call(errorSchema, { path: '/rest/v1/rpc/http_post', key, profile: area })).toEqual({ status: 406, data: { code: 'PGRST106' } })
  }
  expect((await call(errorSchema, { path: '/rest/v1/rpc/http_post', token, profile: area })).data.code).toBe('PGRST106')
})

test.each(['claim_notification_job', 'finish_notification_job'] as const)('people cannot call %s', async (name) => {
  const { token } = await newToken()
  const body = name === 'claim_notification_job' ? { job_id: randomUUID() } : { job_id: randomUUID(), outcome: 'sent', error: '' }
  expect((await call(errorSchema, { path: `/rest/v1/rpc/${name}`, token, body })).data.code).toBe('42501')
  expect((await call(errorSchema, { path: `/rest/v1/rpc/${name}`, body })).data.code).toBe('42501')
})
