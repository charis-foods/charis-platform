import { AuthApiError } from '@supabase/supabase-js'
import { afterEach, expect, test, vi } from 'vitest'
import { kobo, needed, say } from '../../apps/admin/src/ui/check'
import { alreadyRegistered, checkEmail, checkPasswords, checkSignIn, emailJustSent, fieldMessage, passwordError, refused, tooManyTries } from '../../packages/shared/auth/messages'
import { safeNext } from '../../packages/shared/auth/next'
import { profileFields } from '../../packages/shared/lib/rpc'
import { useBrowser } from './browser'

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules() })
const error = (status: number, code?: string): AuthApiError => new AuthApiError('x', status, code)

test.each([['weak_password', 'Use at least 12 characters.'], ['same_password', 'Choose a password you have not used here before.'], ['other', null], [undefined, null]] as const)('password error %s', (code, words) => { expect(passwordError(error(422, code))).toBe(words) })
test.each([[400, true, false], [403, true, false], [422, true, false], [429, false, true], [499, true, false], [399, false, false], [500, false, false], [503, false, false]] as const)('status %d: refused %s, too many %s', (status, isRefused, many) => {
  expect([refused(error(status)), tooManyTries(error(status))]).toEqual([isRefused, many])
})
test('a lost connection is never taken for a refusal', () => {
  for (const lost of [new TypeError('Failed to fetch'), null, undefined, 'x', { status: 400 }]) expect([refused(lost), tooManyTries(lost), emailJustSent(lost), alreadyRegistered(lost), passwordError(lost)]).toEqual([false, false, false, false, null])
})
test('codes are matched exactly', () => {
  expect([emailJustSent(error(429, 'over_email_send_rate_limit')), emailJustSent(error(429, 'over_request_rate_limit')), alreadyRegistered(error(422, 'user_already_exists')), alreadyRegistered(error(422, 'email_exists'))]).toEqual([true, false, true, false])
})
test.each(profileFields)('%s has words for every problem', (field) => {
  expect(fieldMessage(field, {})).toBeUndefined()
  for (const code of ['required', 'invalid', 'too_long'] as const) expect(fieldMessage(field, { [field]: code })).toMatch(/^(Enter|Choose|Use) /)
})
test('a too long name says how long it may be, and a wrong phone says what is right', () => {
  expect([fieldMessage('contact_name', { contact_name: 'too_long' }), fieldMessage('business_name', { business_name: 'too_long' }), fieldMessage('delivery_address', { delivery_address: 'too_long' }), fieldMessage('phone', { phone: 'invalid' })]).toEqual(['Use at most 120 characters', 'Use at most 160 characters', 'Use at most 300 characters', 'Enter an 11-digit Nigerian mobile number'])
})
test.each([['a@b.co', true], [' a@b.co ', true], ['a@b', false], ['@b.co', false], ['a@.co', false], ['a b@c.co', false], ['a@@b.co', false], ['', false]] as const)('email "%s" is accepted: %s', (email, good) => { expect(checkEmail(email) === undefined).toBe(good) })
test.each([
  ['', '', { email: 'Enter your email address', password: 'Enter your password' }],
  ['  ', 'nonempty', { email: 'Enter your email address' }],
  ['ada@example.test', '', { password: 'Enter your password' }],
  ['ada@example.test', 'wrong-password', {}],
] as const)('sign-in fields for email "%s" and password "%s"', (email, password, errors) => {
  expect(checkSignIn(email, password)).toEqual(errors)
})
test.each([
  ['x'.repeat(11), 'x'.repeat(11), { password: 'Use at least 12 characters.' }], ['x'.repeat(12), 'x'.repeat(12), {}], ['x'.repeat(72), 'x'.repeat(72), {}], ['x'.repeat(73), 'x'.repeat(73), { password: 'Use a shorter password.' }],
  ['é'.repeat(36), 'é'.repeat(36), {}], ['é'.repeat(37), 'é'.repeat(37), { password: 'Use a shorter password.' }], ['😀'.repeat(6), '😀'.repeat(6), { password: 'Use at least 12 characters.' }], ['x'.repeat(12), 'x'.repeat(13), { again: 'The two passwords are not the same.' }],
] as const)('password %s / %s', (first, second, found) => { expect(checkPasswords(first, second)).toEqual(found) })

test.each([
  [null, '/'], ['', '/'], ['/orders/1?a=b#c', '/orders/1?a=b#c'], ['orders', '/orders'], ['http://localhost:5173/cart', '/cart'], ['https://localhost:5173/cart', '/'], ['http://localhost:5174/', '/'],
  ['https://evil.example/', '/'], ['//evil.example/x', '/'], ['/\\evil.example', '/'], ['\\\\evil.example', '/'], ['javascript:alert(1)', '/'], ['data:text/html,x', '/'], ['http://[', '/'], ['/\t/evil.example', '/'],
] as const)('after sign-in, %s goes to %s', (next, path) => {
  useBrowser()
  expect(safeNext(next)).toBe(path)
})

const openLink = async (address: string, before: (b: ReturnType<typeof useBrowser>) => void = () => undefined): Promise<ReturnType<typeof useBrowser> & typeof import('../../packages/shared/auth/link')> => {
  const browser = useBrowser(address)
  before(browser)
  return { ...browser, ...(await import('../../packages/shared/auth/link')) }
}
test('an ordinary page is not a link', async () => {
  const { linkFailed, inRecovery, replaced } = await openLink('http://localhost:5173/cart')
  expect([linkFailed, inRecovery(), replaced]).toEqual([false, false, []])
})
test('a reset link starts recovery and is never kept on the device', async () => {
  const { inRecovery, endRecovery, kept } = await openLink('http://localhost:5173/#access_token=x&type=recovery', (b) => { b.kept.setItem('charis-keep', 'yes') })
  expect([inRecovery(), kept.getItem('charis-keep')]).toEqual([true, null])
  endRecovery()
  expect(inRecovery()).toBe(false)
})
test('any other link ends an old recovery', async () => {
  const { inRecovery } = await openLink('http://localhost:5173/#access_token=x&type=signup', (b) => { b.tab.setItem('charis-recovery', 'yes') })
  expect(inRecovery()).toBe(false)
})
test('a failed link is remembered and taken out of the address', async () => {
  const { linkFailed, replaced } = await openLink('http://localhost:5173/update-password?a=b#error=access_denied')
  expect([linkFailed, replaced]).toEqual([true, ['/update-password?a=b']])
})

test.each([['', true], ['  ', true], ['---', true], ['.', true], ['a', false], ['Ọ', false], ['7', false], ['- 1', false]] as const)('staff text "%s" counts as missing: %s', (value, missing) => { expect(needed({ reason: value })).toEqual(missing ? { reason: 'required' } : {}) })
test('only the named field gets its words', () => { expect([say({ a: 'x' }, 'a', 'words'), say({ a: 'x' }, 'b', 'words')]).toEqual(['words', undefined]) })
test.each([['0', null], ['0.00', null], ['', null], ['x', null], ['0.01', 1], ['102,500', 10_250_000]] as const)('staff amount "%s" is %s kobo', (text, value) => { expect(kobo(text)).toBe(value) })
