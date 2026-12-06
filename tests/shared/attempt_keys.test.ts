import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { forgetKey, keyFor, readBack } from '../../apps/admin/src/supermarkets/keys'
import { useBrowser } from './browser'

let { kept } = useBrowser()
beforeEach(() => { ({ kept } = useBrowser()) })
afterEach(() => { vi.unstubAllGlobals() })

const orderA = { account_id: 'a', lines: [{ variant_id: 'v', qty: 2 }] }
const orderB = { account_id: 'a', lines: [{ variant_id: 'v', qty: 3 }] }

test('the same request gets the same key until its outcome is read back', async () => {
  const first = await keyFor('sm-new-order', orderA)
  expect(await keyFor('sm-new-order', orderA)).toBe(first)
  await forgetKey('sm-new-order', orderA)
  expect(await keyFor('sm-new-order', orderA)).not.toBe(first)
})

test('another request does not replace or clear an unsettled one (B03)', async () => {
  const a = await keyFor('sm-new-order', orderA)
  const b = await keyFor('sm-new-order', orderB)
  expect(b).not.toBe(a)
  await forgetKey('sm-new-order', orderB)
  expect(await keyFor('sm-new-order', orderA)).toBe(a)
})

test('a payout key covers every field sent, so a changed amount, phone, account or method is a new attempt', async () => {
  const payout = { lines: [{ order_id: 'o', amount: 400000 }], phone_called: '08031234567', account_version_paid: 2, account_typed: null, method: 'transfer' }
  const key = await keyFor('sm-payout', payout)
  expect(await keyFor('sm-payout', { ...payout, lines: [{ order_id: 'o', amount: 300000 }] })).not.toBe(key)
  expect(await keyFor('sm-payout', { ...payout, phone_called: '08031234568' })).not.toBe(key)
  expect(await keyFor('sm-payout', { ...payout, account_version_paid: 3 })).not.toBe(key)
  expect(await keyFor('sm-payout', { ...payout, method: 'cash' })).not.toBe(key)
  expect(await keyFor('sm-payout', payout)).toBe(key)
})

test('an attempt whose outcome is unknown is never dropped, however many attempts follow (USER-3)', async () => {
  const lost = await keyFor('slot', orderA)
  for (let n = 1; n <= 25; n += 1) {
    await keyFor('slot', n)
    if (n % 2 === 0) await forgetKey('slot', n)
  }
  expect(await keyFor('slot', orderA)).toBe(lost)
})

test('only a digest of the request is kept, never its text (QA-3)', async () => {
  await keyFor('sm-payout', { account_typed: { account_number: '0123456789' }, phone_called: '08031234567' })
  const stored = kept.getItem('sm-payout') ?? ''
  expect(stored).not.toContain('0123456789')
  expect(stored).not.toContain('08031234567')
  expect(stored).toMatch(/"digest":"[0-9a-f]{64}"/)
})

test('an outcome is read back unless the reply was lost', () => {
  expect(['reply', 'refused', 'stopped', 'not_allowed'].map(readBack)).toEqual([true, true, true, true])
  expect(readBack('offline')).toBe(false)
})

test('a damaged or old-style slot is read as empty', async () => {
  kept.setItem('slot', '[{"key": "x", "request": "y"}]')
  expect(await keyFor('slot', orderA)).toMatch(/^[0-9a-f-]{36}$/)
  kept.setItem('slot', 'not json')
  expect(await keyFor('slot', orderA)).toMatch(/^[0-9a-f-]{36}$/)
})

test('without storage a fresh key is still given and forgetting does nothing', async () => {
  vi.stubGlobal('localStorage', { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } })
  expect(await keyFor('slot', orderA)).not.toBe(await keyFor('slot', orderA))
  await expect(forgetKey('slot', orderA)).resolves.toBeUndefined()
})
