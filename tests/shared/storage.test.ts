import { randomUUID } from 'node:crypto'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { attempts, type PaymentAttempt } from '../../apps/portal/src/data/attempts'
import { noEntries, normalEmail, readDraft, removeDraft, removeDrafts, removeOldDrafts, saveDraft } from '../../apps/portal/src/auth/draft'
import { hasPayoutDraft, readPayoutDraft, removeOldPayoutDrafts, removePayoutDraft, savePayoutDraft } from '../../apps/portal/src/supermarkets/draft'
import { keepSignedIn, sessionPlace } from '../../packages/shared/lib/session'
import { useBrowser } from './browser'

let { kept, tab } = useBrowser()
beforeEach(() => { ({ kept, tab } = useBrowser()) })
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

test('without Keep me signed in, the session is only in the tab', () => {
  sessionPlace.setItem('s', 'secret')
  expect([tab.getItem('s'), kept.getItem('s'), sessionPlace.getItem('s')]).toEqual(['secret', null, 'secret'])
})
test('with Keep me signed in, the session is only in the kept place', () => {
  keepSignedIn(true)
  sessionPlace.setItem('s', 'secret')
  expect([tab.getItem('s'), kept.getItem('s'), sessionPlace.getItem('s')]).toEqual([null, 'secret', 'secret'])
})
test('changing the choice moves the session and leaves no copy', () => {
  keepSignedIn(true)
  sessionPlace.setItem('s', 'one')
  keepSignedIn(false)
  expect(sessionPlace.getItem('s')).toBeNull()
  sessionPlace.setItem('s', 'two')
  expect([tab.getItem('s'), kept.getItem('s')]).toEqual(['two', null])
})
test('removing the session clears both places', () => {
  kept.setItem('s', 'a')
  tab.setItem('s', 'b')
  sessionPlace.removeItem('s')
  expect([kept.getItem('s'), tab.getItem('s')]).toEqual([null, null])
})

const order = { key: randomUUID(), hash: 'abc' }
const payment: PaymentAttempt = { key: randomUUID(), sent: true, amount: '1', date: '2026-12-01', payer: 'Ada', ref: '', note: '', files: [{ path: 'a', name: 'b', size: 1 }] }
test('an order attempt is kept for its own person only', () => {
  attempts.saveOrder('ada', order)
  expect([attempts.order('ada'), attempts.order('ben')]).toEqual([order, null])
  attempts.clearOrder('ada')
  expect(attempts.order('ada')).toBeNull()
})
test('a payment attempt is kept for its own person and order only', () => {
  attempts.savePayment('ada', 'one', payment)
  expect([attempts.payment('ada', 'one'), attempts.payment('ada', 'two'), attempts.payment('ben', 'one')]).toEqual([payment, null, null])
  attempts.clearPayment('ada', 'one')
  expect(attempts.payment('ada', 'one')).toBeNull()
})
test.each(['', 'not json', 'null', '[]', '{}', '{"key":"x","hash":"y"}', `{"key":"${randomUUID()}"}`])('a damaged attempt is ignored: %s', (text) => {
  kept.setItem('charis-attempt:order:ada:', text)
  kept.setItem('charis-attempt:payment:ada:one', text)
  expect([attempts.order('ada'), attempts.payment('ada', 'one')]).toEqual([null, null])
})

const entries = { ...noEntries, contact_name: 'Ada' }
const payout = { bank: 'GTBank', otherBank: '', name: 'Ada Foods', number: '0123456789', confirming: false }
const hour = 60 * 60 * 1000
const week = 7 * 24 * 60 * 60 * 1000
test('a draft belongs to one email, however it is typed', () => {
  expect(normalEmail('  ADA@Example.Test ')).toBe('ada@example.test')
  saveDraft(' ADA@example.test', entries)
  expect([readDraft('ada@example.test'), readDraft('ben@example.test')]).toEqual([entries, null])
  removeDraft('Ada@Example.test ')
  expect(readDraft('ada@example.test')).toBeNull()
})
test.each([[0, true], [week - 1, true], [week, false], [week + 1, false], [-1, false]] as const)('a draft %d ms old is kept: %s', (age, shown) => {
  vi.useFakeTimers({ now: 1_800_000_000_000 })
  saveDraft('ada@example.test', entries)
  vi.setSystemTime(1_800_000_000_000 + age)
  expect(readDraft('ada@example.test')).toEqual(shown ? entries : null)
  removeOldDrafts()
  expect(kept.getItem('charis-application:ada@example.test') !== null).toBe(shown)
})
test.each(['not json', '{}', '{"savedAt":1}', '{"savedAt":"1","entries":{}}'])('a damaged draft is removed: %s', (text) => {
  kept.setItem('charis-application:ada@example.test', text)
  expect(readDraft('ada@example.test')).toBeNull()
  removeOldDrafts()
  expect(kept.getItem('charis-application:ada@example.test')).toBeNull()
})
test('signing out removes every draft and attempt, and nothing else', () => {
  saveDraft('ada@example.test', entries)
  attempts.saveOrder('ada', order)
  attempts.savePayment('ada', 'one', payment)
  savePayoutDraft('ada@example.test', payout)
  kept.setItem('other', 'stays')
  removeDrafts()
  expect(Object.keys(kept)).toEqual(['other'])
})

test('a payout account being typed is kept for its own email only, until it is saved or abandoned', () => {
  expect(hasPayoutDraft('ada@example.test')).toBe(false)
  savePayoutDraft(' ADA@example.test', payout)
  expect([readPayoutDraft('ada@example.test'), readPayoutDraft('ben@example.test'), hasPayoutDraft('Ada@Example.test'), hasPayoutDraft('ben@example.test')]).toEqual([payout, null, true, false])
  removePayoutDraft('Ada@Example.test ')
  expect([readPayoutDraft('ada@example.test'), hasPayoutDraft('ada@example.test')]).toEqual([null, false])
})
test.each([[0, true], [hour - 1, true], [hour, false], [hour + 1, false], [-1, false]] as const)('a payout account typed %d ms ago is kept: %s', (age, shown) => {
  vi.useFakeTimers({ now: 1_800_000_000_000 })
  savePayoutDraft('ada@example.test', payout)
  vi.setSystemTime(1_800_000_000_000 + age)
  expect([readPayoutDraft('ada@example.test'), hasPayoutDraft('ada@example.test')]).toEqual(shown ? [payout, true] : [null, false])
  removeOldPayoutDrafts()
  expect(kept.getItem('charis-payout-draft:ada@example.test') !== null).toBe(shown)
})
test('typing more does not make the kept copy last longer: 1 hour counts from the first save', () => {
  vi.useFakeTimers({ now: 1_800_000_000_000 })
  savePayoutDraft('ada@example.test', payout)
  vi.setSystemTime(1_800_000_000_000 + 30 * 60 * 1000)
  const later = { ...payout, number: '0123456780', confirming: true }
  savePayoutDraft('ada@example.test', later)
  expect(readPayoutDraft('ada@example.test')).toEqual(later)
  vi.setSystemTime(1_800_000_000_000 + hour - 1)
  expect(readPayoutDraft('ada@example.test')).toEqual(later)
  vi.setSystemTime(1_800_000_000_000 + hour)
  expect(readPayoutDraft('ada@example.test')).toBeNull()
  savePayoutDraft('ada@example.test', payout)
  vi.setSystemTime(1_800_000_000_000 + 2 * hour - 1)
  expect(readPayoutDraft('ada@example.test')).toEqual(payout)
})
const payoutEmail = 'draft-expiry@example.test'
const payoutKey = 'charis-payout-draft:' + payoutEmail
const payoutStart = 1_800_000_000_000
const halfHour = hour / 2

test('an idle payout draft is removed from local storage at one hour', () => {
  vi.useFakeTimers({ now: payoutStart })
  savePayoutDraft(payoutEmail, payout)
  vi.advanceTimersByTime(hour - 1)
  expect(kept.getItem(payoutKey)).toBe(JSON.stringify({ savedAt: payoutStart, entries: payout }))
  vi.advanceTimersByTime(1)
  expect(kept.getItem(payoutKey)).toBeNull()
})
test('startup schedules a kept payout draft for its remaining time', () => {
  vi.useFakeTimers({ now: payoutStart + halfHour })
  const stored = JSON.stringify({ savedAt: payoutStart, entries: payout })
  kept.setItem(payoutKey, stored)
  removeOldPayoutDrafts()
  vi.advanceTimersByTime(halfHour - 1)
  expect(kept.getItem(payoutKey)).toBe(stored)
  vi.advanceTimersByTime(1)
  expect(kept.getItem(payoutKey)).toBeNull()
})
test('an expiry callback preserves a newer payout draft from another tab until its own deadline', () => {
  vi.useFakeTimers({ now: payoutStart })
  savePayoutDraft(payoutEmail, payout)
  vi.advanceTimersByTime(halfHour)
  const replacement = JSON.stringify({ savedAt: Date.now(), entries: { ...payout, number: '0123456780' } })
  kept.setItem(payoutKey, replacement)
  vi.advanceTimersByTime(halfHour)
  expect(kept.getItem(payoutKey)).toBe(replacement)
  vi.advanceTimersByTime(halfHour - 1)
  expect(kept.getItem(payoutKey)).toBe(replacement)
  vi.advanceTimersByTime(1)
  expect(kept.getItem(payoutKey)).toBeNull()
})
test('a clock rollback does not keep the same payout draft beyond the scheduled timer', () => {
  vi.useFakeTimers({ now: payoutStart })
  savePayoutDraft(payoutEmail, payout)
  vi.advanceTimersByTime(hour - 1)
  vi.setSystemTime(payoutStart + halfHour)
  expect(readPayoutDraft(payoutEmail)).toEqual(payout)
  vi.advanceTimersByTime(1)
  expect(Date.now()).toBe(payoutStart + halfHour + 1)
  expect(kept.getItem(payoutKey)).toBeNull()
})
test('editing a payout draft keeps its original storage deadline', () => {
  vi.useFakeTimers({ now: payoutStart })
  savePayoutDraft(payoutEmail, payout)
  vi.advanceTimersByTime(halfHour)
  const edited = { ...payout, number: '0123456780' }
  savePayoutDraft(payoutEmail, edited)
  vi.advanceTimersByTime(halfHour - 1)
  expect(kept.getItem(payoutKey)).toBe(JSON.stringify({ savedAt: payoutStart, entries: edited }))
  vi.advanceTimersByTime(1)
  expect(kept.getItem(payoutKey)).toBeNull()
})
test('a pending expiry cannot restore a payout draft after sign-out or remove unrelated storage', () => {
  vi.useFakeTimers({ now: payoutStart })
  savePayoutDraft(payoutEmail, payout)
  vi.advanceTimersByTime(halfHour)
  kept.setItem('other', 'stays')
  removeDrafts()
  expect(kept.getItem(payoutKey)).toBeNull()
  vi.advanceTimersByTime(halfHour)
  expect(Object.keys(kept)).toEqual(['other'])
})

test.each(['not json', '{}', '{"savedAt":1}', '{"savedAt":1,"entries":{"bank":"GTBank"}}'])('a damaged payout account copy is removed: %s', (text) => {
  kept.setItem('charis-payout-draft:ada@example.test', text)
  kept.setItem('other', 'stays')
  expect(readPayoutDraft('ada@example.test')).toBeNull()
  removeOldPayoutDrafts()
  expect(Object.keys(kept)).toEqual(['other'])
})
