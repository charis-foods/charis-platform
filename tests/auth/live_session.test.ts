import { expect, onTestFinished, test } from 'vitest'
import { z } from 'zod'
import { call, createUser, emptySchema, errorSchema, local, parseStatus, readClaims, removeEverythingFor, rpc, signIn, type Reply } from './local'

const isLive = (token: string): Promise<Reply<boolean>> => rpc(z.boolean(), 'session_is_live', null, token)

test('signing out stops an unexpired token at once, through the web address', async () => {
  const credentials = await createUser()
  onTestFinished(() => { removeEverythingFor(credentials.email) })
  const first = await signIn(credentials)
  const second = await signIn(credentials)
  expect(readClaims(first).session_id).not.toBe(readClaims(second).session_id)
  expect(await isLive(first)).toEqual({ status: 200, data: true })
  expect(await isLive(second)).toEqual({ status: 200, data: true })

  const signedOut = await call(emptySchema, { path: '/auth/v1/logout?scope=local', token: first })
  expect(signedOut.status).toBe(204)
  expect(readClaims(first).exp * 1000).toBeGreaterThan(Date.now() + 60_000)
  expect(await isLive(first)).toEqual({ status: 200, data: false })
  expect(await isLive(second)).toEqual({ status: 200, data: true })
})

const keys = [
  { name: 'browser key', key: local.publishableKey },
  { name: 'server key', key: local.secretKey },
] as const

test.each(keys)('without a sign-in the session check is refused: $name', async ({ key }) => {
  const reply = await call(errorSchema, { path: '/rest/v1/rpc/session_is_live', key })
  expect([401, 403]).toContain(reply.status)
  expect(reply.data.code).toBe('42501')
})

test.each(keys)('the private schema is not reachable through the web address: $name', async ({ key }) => {
  const reply = await call(errorSchema, { path: '/rest/v1/rpc/clock_now', key, profile: 'private' })
  expect(reply).toEqual({ status: 406, data: { code: 'PGRST106' } })
})

test.each(['http://project.supabase.co', 'http://127.0.0.1.example.test', 'http://localhost.example.test', 'https://127.0.0.1', 'not a url'])('tests refuse an address that is not local: %s', (apiUrl) => {
  const raw = JSON.stringify({ API_URL: apiUrl, PUBLISHABLE_KEY: 'sb_publishable_x', SECRET_KEY: 'sb_secret_x' })
  expect(() => parseStatus(raw)).toThrow(z.ZodError)
})
