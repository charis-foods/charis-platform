import { randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { afterEach, expect, test, vi } from 'vitest'
import { z } from 'zod'
import { actedSchema, Answered, answerCodes, call, NotAllowed, Refused } from '../../packages/shared/lib/call'
import type { Database } from '../../packages/shared/lib/database.types'
import { readEnv } from '../../packages/shared/lib/env'
import { makePdf, openFile, saveBlob } from '../../packages/shared/lib/files'
import { locations, myAccountStatus, myProfile, RefusedFields, registerDistributor } from '../../packages/shared/lib/rpc'
import { connect, type Supabase } from '../../packages/shared/lib/supabase'
import { useBrowser } from './browser'

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })
const env = { VITE_SUPABASE_URL: 'http://127.0.0.1:54321', VITE_SUPABASE_ANON_KEY: 'sb_publishable_x' }

type Sent = Readonly<{ url: string; method: string; body: string | null; headers: Headers; cache: string | undefined }>
const server = (status: number, body: unknown): Readonly<{ db: Supabase; sent: Sent[]; answer: typeof fetch }> => {
  const sent: Sent[] = []
  const answer: typeof fetch = (input, init) => {
    sent.push({ url: input instanceof Request ? input.url : input.toString(), method: init?.method ?? 'GET', body: typeof init?.body === 'string' ? init.body : null, headers: new Headers(init?.headers), cache: init?.cache })
    return Promise.resolve(new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }))
  }
  return { db: createClient<Database>(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, { global: { fetch: answer }, auth: { persistSession: false, autoRefreshToken: false } }), sent, answer }
}
const failure = (message: string, details: unknown, code = 'P0001'): object => ({ message, details: JSON.stringify(details), code, hint: null })

test('a call sends its name and values and checks the answer', async () => {
  const { db, sent } = server(200, true)
  expect(await call(db, z.boolean(), 'can_read_invoice', { id: 'x' })).toBe(true)
  expect([sent[0]?.url, sent[0]?.method, sent[0]?.body]).toEqual(['http://127.0.0.1:54321/rest/v1/rpc/can_read_invoice', 'POST', '{"id":"x"}'])
})
test('an answer of the wrong shape is never used', async () => { await expect(call(server(200, 'yes').db, z.boolean(), 'can_read_invoice', { id: 'x' })).rejects.toThrow(z.ZodError) })
test('refused fields are named', async () => {
  const found: unknown = await call(server(400, failure('invalid_fields', { reason: 'required' })).db, z.boolean(), 'can_read_invoice', { id: 'x' }).catch((e: unknown) => e)
  expect(found).toBeInstanceOf(Refused)
  expect(found).toMatchObject({ fields: { reason: 'required' } })
})
test('not allowed is told apart from other failures', async () => {
  await expect(call(server(403, failure('not_allowed', null, '42501')).db, z.boolean(), 'can_read_invoice', { id: 'x' })).rejects.toBeInstanceOf(NotAllowed)
  await expect(call(server(400, failure('boom', null)).db, z.boolean(), 'can_read_invoice', { id: 'x' })).rejects.toMatchObject({ message: 'boom' })
})
const answered = async (details: string | null): Promise<unknown> =>
  call(server(400, { message: 'duplicate', details, code: 'P0001', hint: null }).db, z.boolean(), 'can_read_invoice', { id: 'x' }).catch((e: unknown) => e)
test.each(answerCodes)('the answer %s is told apart, with its details', async (code) => {
  const id = randomUUID()
  const found: unknown = await call(server(400, failure(code, { other_id: id, other_name: 'Ada', problems: ['address_missing'], published: 2, status: 'draft' })).db, z.boolean(), 'can_read_invoice', { id: 'x' }).catch((e: unknown) => e)
  expect(found).toBeInstanceOf(Answered)
  expect(found).toMatchObject({ code, message: code, detail: { other_id: id, other_name: 'Ada', problems: ['address_missing'], published: 2, status: 'draft' } })
})
test.each([null, '', 'not json', '{"published": "two"}'])('an answer with missing or strange details (%o) still arrives, with no details', async (details) => {
  const found = await answered(details)
  expect(found).toBeInstanceOf(Answered)
  expect(found).toMatchObject({ code: 'duplicate', detail: {} })
})
test('an answer with no details field still arrives', async () => {
  const found: unknown = await call(server(400, { message: 'in_use', code: 'P0001', hint: null }).db, z.boolean(), 'can_read_invoice', { id: 'x' }).catch((e: unknown) => e)
  expect(found).toMatchObject({ code: 'in_use', detail: {} })
})
test('the shops-changed answer to closing an account is understood', () => {
  const answer = { result: 'outlets_changed', outlets: [{ id: randomUUID(), name: 'Ada Store', branch_label: null, area: 'Allen', town: 'Ikeja' }] }
  expect(actedSchema.parse(answer)).toEqual(answer)
})
test.each([{ result: 'done' }, { result: 'stale', version: null }, { result: 'decide', net_kobo: 1, total_kobo: 2 }, { result: 'similar', credit: 0, orders: [] }, { result: 'reference_twice', credit: 0 }, { result: 'over_credit', credit: 0, left_kobo: 0, orders: [{ order_id: randomUUID(), invoice_number: 'a', used_kobo: 1, whole_kobo: 2 }] }, { result: 'bank_not_ready' }])('a staff answer is understood: %o', (answer) => { expect(actedSchema.parse(answer)).toEqual(answer) })
test.each([{}, { result: 'ok' }, { result: 'decide' }, { result: 'over_credit', credit: 0, left_kobo: 0, orders: [{ order_id: 'x', invoice_number: 'a', used_kobo: 1, whole_kobo: 2 }] }])('a strange staff answer is refused: %o', (answer) => { expect(actedSchema.safeParse(answer).success).toBe(false) })

test.each([{ status: 'signed_out' }, { status: 'staff' }, { status: 'pending' }, { status: 'approved' }, { status: 'no_profile', email: 'a@b.co', verified: true, has_password: false }, { status: 'declined', reason: null, contact_phone: null, contact_email: null }])('account status %o', async (answer) => { expect(await myAccountStatus(server(200, answer).db)).toEqual(answer) })
test('an unknown account status, or a failure, is never guessed', async () => {
  await expect(myAccountStatus(server(200, { status: 'closed' }).db)).rejects.toThrow(z.ZodError)
  await expect(myAccountStatus(server(500, failure('boom', null)).db)).rejects.toMatchObject({ message: 'boom' })
})
const profile = { contact_name: 'Ada', business_name: 'Ada Foods', phone: '08031234567', location_id: 1, delivery_address: '1 Street' }
test('registering sends the profile and terms, and returns the reference', async () => {
  const { db, sent } = server(200, { dealer_ref: 'CHR-D-00001', status: 'pending' })
  expect(await registerDistributor(db, profile, 'v1')).toEqual({ dealer_ref: 'CHR-D-00001', status: 'pending' })
  expect(JSON.parse(sent[0]?.body ?? '')).toEqual({ profile, terms_version: 'v1' })
})
test('registering names refused fields, and passes other failures on', async () => {
  const found: unknown = await registerDistributor(server(400, failure('invalid_fields', { phone: 'invalid' })).db, profile, 'v1').catch((e: unknown) => e)
  expect(found).toBeInstanceOf(RefusedFields)
  expect(found).toMatchObject({ fields: { phone: 'invalid' } })
  await expect(registerDistributor(server(400, failure('boom', null)).db, profile, 'v1')).rejects.toMatchObject({ message: 'boom' })
})
test('places and the profile are read and checked', async () => {
  const place = { id: 1, state: 'Lagos', city_lga: 'Ikeja' }
  expect(await locations(server(200, [place]).db)).toEqual([place])
  await expect(locations(server(200, []).db)).rejects.toThrow(z.ZodError)
  const mine = { dealer_ref: 'CHR-D-00001', contact_name: 'Ada', business_name: 'Ada Foods', email: 'a@b.co', state: 'Lagos', city_lga: 'Ikeja', created_at: '2026-12-01T10:00:00+00:00' }
  expect(await myProfile(server(200, mine).db)).toEqual(mine)
})

const signedIn = (db: Supabase, token: string | null): void => {
  const session = token === null ? null : { access_token: token, refresh_token: 'r', expires_in: 1, token_type: 'bearer' as const, user: { id: 'x', app_metadata: {}, user_metadata: {}, aud: 'x', created_at: 'x' } }
  vi.spyOn(db.auth, 'getSession').mockResolvedValue(session === null ? { data: { session: null }, error: null } : { data: { session }, error: null })
}
test('a file is asked for with the person\'s own token, and never cached', async () => {
  const { db, sent, answer } = server(200, 'file')
  signedIn(db, 'token-1')
  vi.stubGlobal('fetch', answer)
  expect(await (await openFile(db, env, 'get-receipt', { id: 'x' })).text()).toBe('"file"')
  expect([sent[0]?.url, sent[0]?.headers.get('authorization'), sent[0]?.headers.get('apikey'), sent[0]?.body, sent[0]?.cache]).toEqual(['http://127.0.0.1:54321/functions/v1/get-receipt', 'Bearer token-1', 'sb_publishable_x', '{"id":"x"}', 'no-store'])
})
test('making a PDF asks for exactly that', async () => {
  const { db, sent, answer } = server(204, null)
  signedIn(db, 'token-1')
  vi.stubGlobal('fetch', answer)
  await makePdf(db, env, 'inv')
  expect(sent[0]?.body).toBe('{"id":"inv","action":"make"}')
})
test('signed out, nothing is sent', async () => {
  const { db, sent, answer } = server(200, 'file')
  signedIn(db, null)
  vi.stubGlobal('fetch', answer)
  await expect(openFile(db, env, 'get-receipt', {})).rejects.toThrow('signed out')
  expect(sent).toEqual([])
})
test.each([401, 403, 404, 500, 546])('a file answer of %d is a failure', async (status) => {
  const { db, answer } = server(status, 'x')
  signedIn(db, 'token-1')
  vi.stubGlobal('fetch', answer)
  await expect(openFile(db, env, 'invoice-pdf', {})).rejects.toThrow(`invoice-pdf answered ${String(status)}`)
})
test('saving a file names it, presses once, and lets the memory go later', () => {
  vi.useFakeTimers()
  const link = { href: '', download: '', click: vi.fn() }
  vi.stubGlobal('document', { createElement: () => link })
  const made = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x')
  const gone = vi.spyOn(URL, 'revokeObjectURL').mockReturnValue(undefined)
  saveBlob(new Blob(['x']), 'CHR-INV-1.pdf')
  expect([link.href, link.download, link.click.mock.calls.length, made.mock.calls.length, gone.mock.calls.length]).toEqual(['blob:x', 'CHR-INV-1.pdf', 1, 1, 0])
  vi.advanceTimersByTime(60_000)
  expect(gone).toHaveBeenCalledWith('blob:x')
})
test('the browser is given only the publishable key', () => {
  expect(readEnv({ ...env, SECRET: 'x' })).toEqual(env)
  expect(() => readEnv({ ...env, VITE_SUPABASE_ANON_KEY: 'sb_secret_x' })).toThrow(z.ZodError)
})
test('the client keeps its session where the person chose', async () => {
  useBrowser()
  const db = connect(env, 'charis-test')
  await db.auth.initialize()
  await db.auth.dispose()
  expect(db.auth).toBeDefined()
  expect(() => connect({}, 'x')).toThrow(z.ZodError)
})
