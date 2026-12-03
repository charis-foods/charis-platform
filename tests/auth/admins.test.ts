import { testEnv } from '../env'
import { randomUUID } from 'node:crypto'
import { expect, onTestFinished, test } from 'vitest'
import { z } from 'zod'
import { call, createUser, emptySchema, errorSchema, giveCode, local, makeStaff, newEmail, removeEverythingFor, rpc, sessionSchema, signIn, sql, sqlLater, staffSignIn, totp, type TestUser } from './local'

const profile = { contact_name: 'Test Contact', business_name: 'Test Foods', phone: '08031234567', location_id: 1, delivery_address: '1 Test Street' }
const terms = '2026-11-30-draft'
const adminStatusSchema = z.strictObject({ status: z.enum(['active', 'enrolling', 'not_staff']), has_factor: z.boolean() })
const tables = ['admins', 'distributors', 'distributor_events', 'terms_versions', 'settings', 'settings_history', 'notification_jobs', 'admin_notifications'] as const
const registerSchema = z.union([z.object({ status: z.literal('pending') }), errorSchema])

const newUser = async (): Promise<TestUser> => {
  const email = newEmail()
  onTestFinished(() => { removeEverythingFor(email) })
  return createUser(email)
}
const adminStatus = async (token: string): Promise<string> => (await rpc(adminStatusSchema, 'my_admin_status', null, token)).data.status
const isAdmin = async (token: string): Promise<unknown> => (await rpc(z.boolean(), 'is_admin', null, token)).data
const rowsIn = async (table: (typeof tables)[number], token: string): Promise<number> =>
  (await call(z.array(z.unknown()), { path: `/rest/v1/${table}?select=*`, method: 'GET', token })).data.length
const register = async (token: string): Promise<z.infer<typeof registerSchema>> => (await rpc(registerSchema, 'register_distributor', { profile, terms_version: terms }, token)).data
const sides = (id: string): string => sql(`select (select count(*) from public.admins where user_id = '${id}') || '/' || (select count(*) from public.distributors where user_id = '${id}')`)

test('the code helper gives the RFC 6238 answers', () => {
  const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'
  expect([totp(secret, 59_000), totp(secret, 1_111_111_109_000), totp(secret, 2_000_000_000_000)]).toEqual(['287082', '081804', '279037'])
})

test('the test staff login works with its password and code, and not with another password', async () => {
  const seeded = { email: 'staff@example.test', password: testEnv.TEST_STAFF_PASSWORD }
  const password = await signIn(seeded)
  expect((await rpc(adminStatusSchema, 'my_admin_status', null, password)).data).toEqual({ status: 'active', has_factor: true })
  expect([await isAdmin(password), await rowsIn('settings', password)]).toEqual([false, 0])
  const token = await staffSignIn(seeded)
  expect([await isAdmin(token), await rowsIn('settings', token)]).toEqual([true, 1])
  expect((await call(z.unknown(), { path: '/auth/v1/token?grant_type=password', body: { email: 'staff@example.test', password: 'wrong-staff-password' } })).status).toBe(400)
})

test('staff can read every staff table, and nobody else sees a row', async () => {
  const applicant = await newUser()
  const other = await newUser()
  const staff = await newUser()
  makeStaff(staff)
  const applicantToken = await signIn(applicant)
  expect(await register(applicantToken)).toEqual({ status: 'pending' })
  const [staffToken, otherToken] = [await staffSignIn(staff), await signIn(other)]
  for (const table of tables) {
    expect(await rowsIn(table, staffToken)).toBe(Math.min(Number(sql(`select count(*) from public.${table}`)), 1000))
    expect(await rowsIn(table, staffToken)).toBeGreaterThan(0)
    expect([await rowsIn(table, applicantToken), await rowsIn(table, otherToken)]).toEqual([0, 0])
  }
})

test.each(tables)('staff cannot change %s directly', async (table) => {
  const staff = await newUser()
  makeStaff(staff)
  const token = await staffSignIn(staff)
  expect((await call(errorSchema, { path: `/rest/v1/${table}`, token, body: {} })).data.code).toBe('42501')
  const key = table === 'admins' ? 'user_id' : table === 'terms_versions' ? 'version' : 'id'
  expect((await call(errorSchema, { path: `/rest/v1/${table}?${key}=not.is.null`, method: 'DELETE', token })).data.code).toBe('42501')
})

test.each([['enrolling', 'enrolling'], ['removed', 'not_staff']] as const)('a person who is %s reads nothing', async (status, shown) => {
  const person = await newUser()
  makeStaff(person, status)
  const token = await signIn(person)
  expect(await adminStatus(token)).toBe(shown)
  expect(await rowsIn('distributors', token)).toBe(0)
})

test('removing a person, or signing out, stops an unexpired token at once', async () => {
  const staff = await newUser()
  makeStaff(staff)
  const [first, second] = [await staffSignIn(staff), await staffSignIn(staff)]
  expect(await adminStatus(first)).toBe('active')
  await call(emptySchema, { path: '/auth/v1/logout?scope=local', token: first })
  expect([await adminStatus(first), await rowsIn('settings', first)]).toEqual(['not_staff', 0])
  expect([await adminStatus(second), await isAdmin(second)]).toEqual(['active', true])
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

const asLead = (call: string): string => sql(`create function pg_temp.lead() returns text language plpgsql as $f$ begin perform ${call}; return 'ok'; exception when others then return sqlerrm; end $f$; select pg_temp.lead();`)
const ownerNotices = (email: string): string => sql(`select coalesce(string_agg(payload ->> 'subject', ' | ' order by created_at), '') from public.notification_jobs where audience = 'owner' and payload ->> 'text' like '%${email}%'`)
const forgetNotices = (email: string): void => { onTestFinished(() => { sql(`delete from public.notification_jobs where audience = 'owner' and payload ->> 'text' like '%${email}%'; delete from private.owner_history where detail like '%${email}%'`) }) }
const setPassword = async (user: TestUser): Promise<void> => { await call(z.unknown(), { path: `/auth/v1/admin/users/${user.id}`, key: local.secretKey, method: 'PUT', body: { password: user.password } }) }
const enrolSchema = z.object({ id: z.uuid(), totp: z.object({ secret: z.string(), qr_code: z.string().includes('<svg') }) })

test('the lead developer opens enrolment; the person sets a password and a code, waits, and is let in', async () => {
  const person = await newUser()
  forgetNotices(person.email)
  expect(asLead(`private.open_admin_enrolment('${person.email}', 'New Admin', 'Joining Charis')`)).toBe('ok')
  expect((await call(z.unknown(), { path: '/auth/v1/token?grant_type=password', body: person })).status).toBe(400)
  await setPassword(person)
  const password = await signIn(person)
  expect((await rpc(adminStatusSchema, 'my_admin_status', null, password)).data).toEqual({ status: 'enrolling', has_factor: false })
  const { data: factor } = await call(enrolSchema, { path: '/auth/v1/factors', token: password, body: { factor_type: 'totp', friendly_name: 'Charis' } })
  const { data: challenge } = await call(z.object({ id: z.uuid() }), { path: `/auth/v1/factors/${factor.id}/challenge`, token: password, body: {} })
  const { data: verified } = await call(z.object({ access_token: z.jwt() }), { path: `/auth/v1/factors/${factor.id}/verify`, token: password, body: { challenge_id: challenge.id, code: totp(factor.totp.secret) } })
  const token = verified.access_token
  expect((await rpc(adminStatusSchema, 'my_admin_status', null, token)).data).toEqual({ status: 'enrolling', has_factor: true })
  expect([await isAdmin(token), await rowsIn('settings', token)]).toEqual([false, 0])
  expect(asLead(`private.activate_admin('${person.email}', 'Spoke to them')`)).toBe('ok')
  expect([await isAdmin(token), await rowsIn('settings', token)]).toEqual([true, 1])
  expect([await isAdmin(password), await adminStatus(password)]).toEqual([false, 'active'])
  expect(ownerNotices(person.email)).toBe('Charis platform: Admin enrolment opened | Charis platform: Admin activated')
})

test('an admin who removes their own code cannot get back in by setting up another with the password alone', async () => {
  const staff = await newUser()
  makeStaff(staff)
  const token = await staffSignIn(staff)
  const factor = sql(`select factor_id from public.admins where user_id = '${staff.id}'`)
  expect((await call(z.unknown(), { path: `/auth/v1/factors/${factor}`, method: 'DELETE', token })).status).toBe(200)
  expect([await isAdmin(token), await adminStatus(token)]).toEqual([false, 'not_staff'])
  const password = await signIn(staff)
  expect(await adminStatus(password)).toBe('not_staff')
  const { data: added } = await call(enrolSchema, { path: '/auth/v1/factors', token: password, body: { factor_type: 'totp', friendly_name: 'Mine now' } })
  const { data: challenge } = await call(z.object({ id: z.uuid() }), { path: `/auth/v1/factors/${added.id}/challenge`, token: password, body: {} })
  const { data: verified } = await call(sessionSchema, { path: `/auth/v1/factors/${added.id}/verify`, token: password, body: { challenge_id: challenge.id, code: totp(added.totp.secret) } })
  expect([await isAdmin(verified.access_token), await adminStatus(verified.access_token), await rowsIn('settings', verified.access_token)]).toEqual([false, 'not_staff', 0])
})

test('letting someone in needs enrolling status, a verified email and exactly one code made after enrolment opened', async () => {
  const person = await newUser()
  forgetNotices(person.email)
  expect(asLead(`private.activate_admin('${person.email}', 'Spoke to them')`)).toBe('not_enrolling')
  expect(asLead(`private.open_admin_enrolment('${person.email}', 'New Admin', 'Joining Charis')`)).toBe('ok')
  expect(asLead(`private.activate_admin('${person.email}', 'Spoke to them')`)).toBe('needs_one_new_factor')
  giveCode(person)
  sql(`update public.admins set enrolment_opened_at = clock_timestamp() where user_id = '${person.id}'`)
  expect(asLead(`private.activate_admin('${person.email}', 'Spoke to them')`)).toBe('needs_one_new_factor')
  giveCode(person)
  expect(asLead(`private.activate_admin('${person.email}', 'Spoke to them')`)).toBe('needs_one_new_factor')
  sql(`delete from auth.mfa_factors where user_id = '${person.id}' and created_at <= (select enrolment_opened_at from public.admins where user_id = '${person.id}')`)
  sql(`update auth.users set email_confirmed_at = null where id = '${person.id}'`)
  expect(asLead(`private.activate_admin('${person.email}', 'Spoke to them')`)).toBe('email_not_verified')
  sql(`update auth.users set email_confirmed_at = now() where id = '${person.id}'`)
  expect(asLead(`private.activate_admin('${person.email}', '')`)).toBe('invalid_fields')
  expect(asLead(`private.activate_admin('${person.email}', 'Spoke to them')`)).toBe('ok')
  expect(sql(`select status from public.admins where user_id = '${person.id}'`)).toBe('active')
})

test('opening enrolment shuts every old way in, lifts a ban, and refuses a distributor', async () => {
  const staff = await newUser()
  forgetNotices(staff.email)
  makeStaff(staff)
  const token = await staffSignIn(staff)
  sql(`update auth.users set banned_until = now() + interval '1 day' where id = '${staff.id}'`)
  expect(asLead(`private.open_admin_enrolment('${staff.email}', 'Back Again', '')`)).toBe('invalid_fields')
  expect(asLead(`private.open_admin_enrolment('${staff.email}', 'Back Again', 'Lost phone')`)).toBe('ok')
  expect(sql(`select (select count(*) from auth.sessions where user_id = u.id) || '/' || (select count(*) from auth.mfa_factors where user_id = u.id) || '/' || (encrypted_password is null) || '/' || (banned_until is null) from auth.users u where id = '${staff.id}'`)).toBe('0/0/true/true')
  expect([await isAdmin(token), await adminStatus(token)]).toEqual([false, 'not_staff'])
  expect(sql(`select status || '/' || display_name from public.admins where user_id = '${staff.id}'`)).toBe('enrolling/Back Again')
  const distributor = await newUser()
  expect(await register(await signIn(distributor))).toEqual({ status: 'pending' })
  expect(asLead(`private.open_admin_enrolment('${distributor.email}', 'Not Allowed', 'Test')`)).toBe('already_a_distributor')
  expect(asLead(`private.open_admin_enrolment('nobody-${randomUUID()}@example.test', 'Nobody', 'Test')`)).toBe('no_such_user')
})

test('an admin removes another, who is put out at once, and the owner is told who did it', async () => {
  const [remover, leaver, other] = [await newUser(), await newUser(), await newUser()]
  for (const person of [remover, leaver]) { forgetNotices(person.email); makeStaff(person) }
  const [mine, theirs] = [await staffSignIn(remover), await staffSignIn(leaver)]
  const remove = async (token: string, reason = 'Left Charis'): Promise<unknown> => (await rpc(z.unknown(), 'remove_admin', { target: leaver.id, reason }, token)).data
  expect(await remove(await signIn(other))).toMatchObject({ code: '42501' })
  expect(await remove(await signIn(remover))).toMatchObject({ code: '42501' })
  expect(await remove(mine, ' ')).toMatchObject({ message: 'invalid_fields' })
  expect(await remove(mine)).toEqual({ result: 'done' })
  expect([await isAdmin(theirs), await rowsIn('settings', theirs)]).toEqual([false, 0])
  expect(sql(`select a.status || '/' || (a.removed_by = '${remover.id}') || '/' || (u.banned_until > now() + interval '50 years') || '/' || (select count(*) from auth.sessions s where s.user_id = u.id) from public.admins a join auth.users u on u.id = a.user_id where a.user_id = '${leaver.id}'`)).toBe('removed/true/true/0')
  expect((await call(z.unknown(), { path: '/auth/v1/token?grant_type=password', body: leaver })).status).toBe(400)
  expect(sql(`select payload ->> 'text' from public.notification_jobs where audience = 'owner' and payload ->> 'text' like '%${leaver.email}%'`)).toMatch(new RegExp(`^Admin removed\\nTest Person, ${leaver.email}, was removed by Test Person\\.\\nBy: ${remover.id}\\nReason: Left Charis\\n`))
  expect(await remove(mine)).toMatchObject({ result: 'stale', status: 'removed', by: 'Test Person' })
})
