import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import { balance, next, OrderBadges, orderDue, words } from '../../apps/portal/src/orders/words'
import { today } from '../../packages/shared/lib/dates'
import { unitsOf, unitWords, wordingSchema, type Wording } from '../../packages/shared/lib/status'

type Shown = Parameters<typeof words>[0]
const base: Shown = {
  id: 'o1', order_number: 'CHR-ORD-1', invoice_number: 'CHR-INV-1', status: 'awaiting_payment', wording: 'awaiting_payment', attention_message: null, invoice_total_kobo: 10000, received_kobo: 0, refunded_kobo: 0, due_kobo: 10000, may_report: true, issued_at: '2026-12-01T10:00:00Z',
  earliest_delivery_date: null, delivery_date: null, delivered_on: null, lead_time_days_applied: null, payment_confirmed_at: null,
}
const order = (changes: Partial<Shown>): Shown => ({ ...base, ...changes })

const pay = '/orders/o1/pay'
const invoice = '/orders/o1/invoice'
const steps: Readonly<Record<Wording, readonly [short: object | null, full: object | null]>> = {
  refunded: [{ label: 'I have already paid', to: pay }, { label: 'I have already paid', to: pay }],
  cancelled: [{ label: 'I have already paid', to: pay }, { label: 'I have already paid', to: pay }],
  bank_changing: [{ label: 'I have already paid', to: pay }, { label: 'I have already paid', to: pay }],
  preparing: [{ label: 'I have already paid', to: pay }, { label: 'I have already paid', to: pay }],
  wrong_receipt: [{ label: 'Send corrected receipt', to: pay }, { label: 'Send corrected receipt', to: pay }],
  other: [{ label: 'Send another receipt', to: pay }, { label: 'Send another receipt', to: pay }],
  short_payment: [{ label: 'View invoice and pay', to: invoice }, { label: 'I have paid', to: pay }],
  no_payment_found: [{ label: 'View invoice', to: invoice }, { label: 'Send another receipt', to: pay }],
  awaiting_payment: [{ label: 'View invoice and pay', to: invoice }, { label: 'I have paid', to: pay }],
  cancelled_receipt: [null, null], delivered: [null, null], overdue: [null, null], ready: [null, null], confirmed: [null, null], under_review: [null, null],
}
test.each(wordingSchema.options)('%s offers only the step ARCHITECTURE allows', (wording) => {
  expect([next(order({ wording }), false), next(order({ wording }), true)]).toEqual(steps[wording])
})
test.each(['refunded', 'cancelled', 'bank_changing', 'preparing'] as const)('%s offers nothing until an invoice PDF has ever been ready', (wording) => {
  expect([next(order({ wording, may_report: false }), false), next(order({ wording, may_report: false }), true)]).toEqual([null, null])
})
test('someone who may have paid is always told not to pay again', () => {
  for (const wording of ['under_review', 'wrong_receipt', 'other'] as const) for (const full of [true, false]) expect(words(order({ wording }), full)).toContain('Do not pay again')
  expect(words(order({ wording: 'no_payment_found' }), true)).toContain('If you have paid, do not pay again')
})
test('only the pending amount is asked for after a short payment', () => {
  const short = order({ wording: 'short_payment', received_kobo: 9000, refunded_kobo: 1000, due_kobo: 2000 })
  expect(words(short, false)).toBe('Received ₦80.00. Pending ₦20.00.')
  expect(words(short, true)).toBe('Received ₦80.00. Pending ₦20.00. Pay only ₦20.00 to this exact account by bank transfer outside this site, then tell us.')
})
test.each(wordingSchema.options)('%s always says something, even with no dates', (wording) => {
  for (const full of [true, false]) expect(words(order({ wording }), full)).not.toBe('')
})
test('dates are written out', () => {
  expect(words(order({ wording: 'confirmed', lead_time_days_applied: 10, earliest_delivery_date: '2026-12-11' }), false)).toMatch(/at least 10 days .* from Friday,? 11 December 2026\./)
  expect(words(order({ wording: 'ready', delivery_date: '2026-12-11' }), false)).toMatch(/Delivery date: Friday,? 11 December 2026$/)
})
const at = '2026-12-01T10:00:00Z'
test.each([[null, 500, null], [null, -500, null], [at, 0, null], [at, 250000, 'You still owe ₦2,500.00. Contact Charis.'], [at, -750000, 'Charis owes you ₦7,500.00.']] as const)('confirmed %s, due %d: %s', (confirmed, due, said) => {
  expect(balance(order({ payment_confirmed_at: confirmed, due_kobo: due }))).toBe(said)
})
test.each([
  ['cancelled', 0, 0, 10000, 0, null],
  ['refunded', 9000, 9000, 10000, 0, null],
  ['refunded', 9000, 4000, 5000, -5000, 'Charis owes you ₦50.00.'],
] as const)('cancelled order with wording %s, received %d and refunded %d shows its refund balance', (wording, received, refunded, rpcDue, due, said) => {
  const cancelled = order({
    id: '514084d5-4b51-48c1-8fde-a5399c6faea0',
    status: 'cancelled',
    wording,
    received_kobo: received,
    refunded_kobo: refunded,
    due_kobo: rpcDue,
  })
  expect(orderDue(cancelled)).toBe(due)
  expect(balance(cancelled)).toBe(said)
})
test('the badges show overdue and refunded', () => {
  const shown = (changes: Partial<Shown>): string => renderToStaticMarkup(OrderBadges({ order: order(changes) }))
  expect(shown({ status: 'ready_for_delivery', wording: 'overdue' })).toMatch(/Ready for delivery.*Overdue/)
  expect(shown({ status: 'ready_for_delivery', wording: 'ready' })).not.toContain('Overdue')
  expect(shown({ status: 'cancelled', wording: 'refunded' })).toContain('Cancelled and refunded')
})
test.each([['unit', 1, 'Unit'], ['pack', 1, 'Pack'], ['carton', 1, 'Carton'], ['unit', 2, 'Unit of 2'], ['pack', 6, 'Pack of 6'], ['carton', 12, 'Carton of 12']] as const)('%s of %d is %s', (unit, units, text) => { expect(unitWords(unit, units)).toBe(text) })
test.each([['carton', 1, '1 carton'], ['carton', 2, '2 cartons'], ['unit', 0, '0 units']] as const)('%s × %d is %s', (unit, qty, text) => { expect(unitsOf(unit, qty)).toBe(text) })
test('today is the day in Lagos, not where the computer is', () => {
  vi.useFakeTimers({ now: new Date('2026-12-31T23:30:00Z') })
  expect(today()).toBe('2027-01-01')
  vi.useRealTimers()
})
