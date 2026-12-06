import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { forgetKey, keyFor } from '../../apps/admin/src/supermarkets/keys'
import { useBrowser } from './browser'

let { kept } = useBrowser()
beforeEach(() => { ({ kept } = useBrowser()) })
afterEach(() => { vi.unstubAllGlobals() })

const orderA = { account_id: 'a', lines: [{ variant_id: 'v', qty: 2 }] }
const orderB = { account_id: 'a', lines: [{ variant_id: 'v', qty: 3 }] }

test('the same request gets the same key until its outcome is read back', () => {
  const first = keyFor('sm-new-order', orderA)
  expect(keyFor('sm-new-order', orderA)).toBe(first)
  forgetKey('sm-new-order', orderA)
  expect(keyFor('sm-new-order', orderA)).not.toBe(first)
})

test('another request does not replace or clear an unsettled one (B03)', () => {
  const a = keyFor('sm-new-order', orderA)
  const b = keyFor('sm-new-order', orderB)
  expect(b).not.toBe(a)
  forgetKey('sm-new-order', orderB)
  expect(keyFor('sm-new-order', orderA)).toBe(a)
})

test('a payout key covers every field sent, so a changed amount, phone, account or method is a new attempt', () => {
  const payout = { lines: [{ order_id: 'o', amount: 400000 }], phone_called: '08031234567', account_version_paid: 2, account_typed: null, method: 'transfer' }
  const key = keyFor('sm-payout', payout)
  expect(keyFor('sm-payout', { ...payout, lines: [{ order_id: 'o', amount: 300000 }] })).not.toBe(key)
  expect(keyFor('sm-payout', { ...payout, phone_called: '08031234568' })).not.toBe(key)
  expect(keyFor('sm-payout', { ...payout, account_version_paid: 3 })).not.toBe(key)
  expect(keyFor('sm-payout', { ...payout, method: 'cash' })).not.toBe(key)
  expect(keyFor('sm-payout', payout)).toBe(key)
})

test('only the latest 20 attempts are kept', () => {
  const first = keyFor('slot', 0)
  for (let n = 1; n <= 20; n += 1) keyFor('slot', n)
  expect(keyFor('slot', 20)).toBe(keyFor('slot', 20))
  expect(keyFor('slot', 0)).not.toBe(first)
})

test('a damaged or old-style slot is read as empty', () => {
  kept.setItem('slot', '{"key": "x", "request": "y"}')
  expect(keyFor('slot', orderA)).toMatch(/^[0-9a-f-]{36}$/)
  kept.setItem('slot', 'not json')
  expect(keyFor('slot', orderA)).toMatch(/^[0-9a-f-]{36}$/)
})

test('without storage a fresh key is still given and forgetting does nothing', () => {
  vi.stubGlobal('localStorage', { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } })
  expect(keyFor('slot', orderA)).not.toBe(keyFor('slot', orderA))
  expect(() => { forgetKey('slot', orderA) }).not.toThrow()
})
