import { expect, test } from 'vitest'
import { local } from './local'

const get = (path: string): Promise<Response> => fetch(`${local.apiUrl}/rest/v1/rpc/${path}`, { headers: { apikey: local.publishableKey } })

test.each(['outlet_places', 'search_outlets?q=port%20harcourt'])('a signed-out GET of %s is cached for 5 minutes', async (path) => {
  const reply = await get(path)
  expect(reply.status).toBe(200)
  expect(reply.headers.get('cache-control')).toBe('public, max-age=300')
})

test.each([`search_outlets?q=${'x'.repeat(61)}`, `outlet_places?q=${'x'.repeat(61)}`, 'search_outlets?product=not-an-id'])('an error from %s is never cached', async (path) => {
  const reply = await get(path)
  expect(reply.status).toBe(400)
  expect(reply.headers.get('cache-control') ?? '').not.toContain('max-age=300')
})

test('a signed-out visitor cannot read the outlet tables directly', async () => {
  const reply = await fetch(`${local.apiUrl}/rest/v1/outlets?select=id`, { headers: { apikey: local.publishableKey } })
  expect(reply.status).toBe(401)
})
