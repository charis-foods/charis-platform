import { testEnv } from '../env'
import { randomUUID } from 'node:crypto'
import { expect, onTestFinished, test } from 'vitest'
import { z } from 'zod'
import { call, createUser, emptySchema, errorSchema, local, makeStaff, newEmail, removeEverythingFor, rpc, signIn, sql, sqlLater, type TestUser } from './local'

const profile = { contact_name: 'Test Contact', business_name: 'Test Foods', phone: '08031234567', location_id: 1, delivery_address: '1 Test Street' }
const terms = '2026-11-30-draft'
const adminStatusSchema = z.strictObject({ status: z.enum(['active', 'not_staff']) })
const tables = ['admins', 'distributors', 'distributor_events', 'terms_versions', 'settings', 'settings_history', 'notification_jobs', 'admin_notifications'] as const
const registerSchema = z.union([z.object({ status: z.literal('pending') }), errorSchema])

const newUser = async (): Promise<TestUser> => {
  const email = newEmail()
  onTestFinished(() => { removeEverythingFor(email) })
  return createUser(email)
}
const adminStatus = async (token: string): Promise<string> => (await rpc(adminStatusSchema, 'my_admin_status', null, token)).data.status
const rowsIn = async (table: (typeof tables)[number], token: string): Promise<number> =>
  (await call(z.array(z.unknown()), { path: `/rest/v1/${table}?select=*`, method: 'GET', token })).data.length
const register = async (token: string): Promise<z.infer<typeof registerSchema>> => (await rpc(registerSchema, 'register_distributor', { profile, terms_version: terms }, token)).data
const sides = (id: string): string => sql(`select (select count(*) from public.admins where user_id = '${id}') || '/' || (select count(*) from public.distributors where user_id = '${id}')`)

test('the test staff login works with its password and not with another', async () => {
  const token = await signIn({ email: 'staff@example.test', password: testEnv.TEST_STAFF_PASSWORD })
  expect(await adminStatus(token)).toBe('active')
  expect((await call(z.unknown(), { path: '/auth/v1/token?grant_type=password', body: { email: 'staff@example.test', password: 'wrong-staff-password' } })).status).toBe(400)
})

test('staff can read every staff table, and nobody else sees a row', async () => {
  const applicant = await newUser()
  const other = await newUser()
  const staff = await newUser()
  makeStaff(staff)
  const applicantToken = await signIn(applicant)
  expect(await register(applicantToken)).toEqual({ status: 'pending' })
  const [staffToken, otherToken] = [await signIn(staff), await signIn(other)]
  for (const table of tables) {
    expect(await rowsIn(table, staffToken)).toBe(Number(sql(`select count(*) from public.${table}`)))
    expect(await rowsIn(table, staffToken)).toBeGreaterThan(0)
    expect([await rowsIn(table, applicantToken), await rowsIn(table, otherToken)]).toEqual([0, 0])
  }
})

test.each(tables)('staff cannot change %s directly', async (table) => {
  const staff = await newUser()
  makeStaff(staff)
  const token = await signIn(staff)
  expect((await call(errorSchema, { path: `/rest/v1/${table}`, token, body: {} })).data.code).toBe('42501')
  const key = table === 'admins' ? 'user_id' : table === 'terms_versions' ? 'version' : 'id'
  expect((await call(errorSchema, { path: `/rest/v1/${table}?${key}=not.is.null`, method: 'DELETE', token })).data.code).toBe('42501')
})

test.each(['enrolling', 'removed'] as const)('a person who is %s is not staff', async (status) => {
  const person = await newUser()
  makeStaff(person, status)
  const token = await signIn(person)
  expect(await adminStatus(token)).toBe('not_staff')
  expect(await rowsIn('distributors', token)).toBe(0)
})

test('removing a person, or signing out, stops an unexpired token at once', async () => {
  const staff = await newUser()
  makeStaff(staff)
  const [first, second] = [await signIn(staff), await signIn(staff)]
  expect(await adminStatus(first)).toBe('active')
  await call(emptySchema, { path: '/auth/v1/logout?scope=local', token: first })
  expect([await adminStatus(first), await rowsIn('settings', first)]).toEqual(['not_staff', 0])
  expect(await adminStatus(second)).toBe('active')
  makeStaff(staff, 'removed')
  expect([await adminStatus(second), await rowsIn('settings', second)]).toEqual(['not_staff', 0])
})

test.each([{ name: 'browser key', key: local.publishableKey }, { name: 'server key', key: local.secretKey }])('the staff functions need a sign-in: $name', async ({ key }) => {
  for (const name of ['is_admin', 'my_admin_status']) expect((await call(errorSchema, { path: `/rest/v1/rpc/${name}`, key })).data.code).toBe('42501')
})

test('a person cannot make themselves staff through sign-up details', async () => {
  const person = await newUser()
  const token = await signIn(person)
  await call(z.unknown(), { path: '/auth/v1/user', method: 'PUT', token, body: { data: { role: 'admin', status: 'active', is_admin: true } } })
  expect(await adminStatus(await signIn(person))).toBe('not_staff')
})

test('the portal is told that a login is staff, and it cannot register', async () => {
  const staff = await newUser()
  makeStaff(staff)
  const token = await signIn(staff)
  expect((await rpc(z.unknown(), 'my_account_status', null, token)).data).toEqual({ status: 'staff' })
  expect(await register(token)).toMatchObject({ code: '42501' })
})

const insertStaff = ({ id, email }: TestUser): string => `insert into public.admins (user_id, display_name, email, status) values ('${id}', 'Test Person', '${email}', 'active');`
const sessionOf = (id: string): string => sql(`select id from auth.sessions where user_id = '${id}' limit 1`)
const registerSql = ({ id }: TestUser): string => `select set_config('request.jwt.claims', '${JSON.stringify({ sub: id, session_id: sessionOf(id), role: 'authenticated' })}', true);
  select public.register_distributor('${JSON.stringify(profile)}', '${terms}');`
const waiting = async (marker: string): Promise<boolean> => {
  for (const end = Date.now() + 10_000; Date.now() < end; ) {
    if (sql(`select count(*) from pg_stat_activity where application_name = '${marker}' and wait_event_type = 'Lock'`) === '1') return true
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
  return false
}
const holding = async (marker: string): Promise<void> => {
  while (sql(`select count(*) from pg_stat_activity where application_name = '${marker}' and wait_event = 'PgSleep'`) !== '1') await new Promise((resolve) => setTimeout(resolve, 50))
}

test.each([
  { name: 'made staff first', first: insertStaff, second: registerSql, refusal: 'not_allowed', result: '1/0' },
  { name: 'registered first', first: registerSql, second: insertStaff, refusal: 'already_a_distributor', result: '0/1' },
])('a login $name: the other waits and is refused', async ({ first, second, refusal, result }) => {
  const person = await newUser()
  await signIn(person)
  const [a, b] = [`a-${randomUUID()}`, `b-${randomUUID()}`]
  const holder = sqlLater(`set application_name = '${a}'; begin; ${first(person)} select pg_sleep(4); commit;`)
  await holding(a)
  const waiter = sqlLater(`set application_name = '${b}'; begin; ${second(person)} commit;`)
  expect(await waiting(b)).toBe(true)
  expect(await holder).not.toContain('ERROR')
  expect(await waiter).toContain(refusal)
  expect(sides(person.id)).toBe(result)
})

test('both at once, 20 times: never both', async () => {
  const people = await Promise.all(Array.from({ length: 20 }, () => newUser()))
  for (const person of people) {
    const token = await signIn(person)
    await Promise.all([sqlLater(insertStaff(person)), register(token)])
    expect(['1/0', '0/1']).toContain(sides(person.id))
  }
}, 120_000)
