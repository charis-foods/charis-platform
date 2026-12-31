import { expect, test } from 'vitest'
import { steps, submittedBefore } from '../../packages/shared/components/Timeline'
import { addDays, age, dateWords, lagosDate, lagosDay, lagosTime, laterOf, shortDate } from '../../packages/shared/lib/dates'
import { money, parseNaira } from '../../packages/shared/lib/money'
import { invoiceWords, orderStatusSchema, savedLook, statusBadge, unitsOf, unitWords, wordingPanel, type OrderStatus, type Wording } from '../../packages/shared/lib/status'
import { higher, lower, validQty } from '../../apps/portal/src/catalogue/Quantity'
import { words } from '../../apps/portal/src/orders/words'

test.each([['1', 100], ['1.1', 110], ['1.15', 115], ['19.99', 1999], ['0.07', 7], ['1,645,000.00', 164500000], ['₦1,645,000', 164500000], [' 12 500 ', 1250000], ['0', 0], ['999999999999.99', 99999999999999], ['1.10', 110], ['001', 100]] as const)('naira %s is %d kobo', (text, kobo) => {
  expect(parseNaira(text)).toBe(kobo)
})
test.each(['', ' ', '₦', '1.234', '-1', '+1', '1e5', '.5', '1.', '1.2.3', 'abc', '1.5kobo', '٣', '1234567890123', 'NaN', 'Infinity', '0x10', '1/2'])('not an amount: %s', (text) => {
  expect(parseNaira(text)).toBeNull()
})
test.each([[0, '₦0.00'], [7, '₦0.07'], [164500000, '₦1,645,000.00'], [-10000, '-₦100.00'], [99999999999999, '₦999,999,999,999.99']] as const)('%d kobo is %s', (kobo, text) => {
  expect(money(kobo)).toBe(text)
})
test('every whole kobo survives typing and showing', () => {
  for (let kobo = 0; kobo <= 20_000; kobo += 1) expect(parseNaira(money(kobo))).toBe(kobo)
})

test.each([['2026-09-30T22:59:59Z', '2026-09-30', '30 Sept 2026'], ['2026-09-30T23:00:00Z', '2026-10-01', '1 Oct 2026'], ['2026-12-31T23:00:00Z', '2027-01-01', '1 Jan 2027'], ['2028-02-28T23:00:00Z', '2028-02-29', '29 Feb 2028']] as const)('%s is %s in Lagos', (iso, date, text) => {
  expect(lagosDate(iso)).toBe(date)
  expect(lagosDay(iso).replace('Sep ', 'Sept ')).toBe(text)
  expect(shortDate(date).replace('Sep ', 'Sept ')).toBe(text)
})
test('dates add, compare and read the same in any time zone', () => {
  expect([addDays('2026-10-31', 1), addDays('2026-12-31', 1), addDays('2028-02-28', 1), addDays('2026-03-01', -1), addDays('2026-10-01', -90)]).toEqual(['2026-11-01', '2027-01-01', '2028-02-29', '2026-02-28', '2026-07-03'])
  expect(laterOf('2026-10-08', '2026-10-07')).toBe('2026-10-08')
  expect(laterOf('2026-10-07', '2026-10-08')).toBe('2026-10-08')
  expect(dateWords('2026-10-09').replace(',', '')).toBe('Friday 9 October 2026')
  expect(lagosTime('2026-10-01T13:00:00Z').toLowerCase().replace(/ /g, ' ')).toBe('1 oct 2026, 2:00 pm')
})
test.each([[0, '0 min', false], [59 * 60_000, '59 min', false], [3_600_000, '1 hour', false], [24 * 3_600_000, '24 hours', false], [24 * 3_600_000 + 1000, '24 hours', true], [72 * 3_600_000, '3 days', true]] as const)('an age of %d ms is %s', (gap, text, late) => {
  expect(age('2026-10-01T00:00:00Z', new Date('2026-10-01T00:00:00Z').getTime() + gap)).toEqual({ words: text, late })
})

const statuses: readonly (readonly [OrderStatus, string, string])[] = [['awaiting_payment', 'Awaiting payment', 'awaiting'], ['payment_under_review', 'Payment under review', 'review'], ['payment_needs_attention', 'Payment needs attention', 'attention'], ['payment_confirmed', 'Payment confirmed', 'confirmed'], ['ready_for_delivery', 'Ready for delivery', 'ready'], ['delivered', 'Delivered / Done', 'delivered'], ['cancelled', 'Cancelled', 'cancelled']]
test.each(statuses)('%s has its badge', (status, text, look) => { expect(statusBadge(status)).toEqual({ words: text, look }) })
test('a refunded order says so', () => { expect(statusBadge('cancelled', true).words).toBe('Cancelled and refunded') })

const panels: readonly (readonly [Wording, string, string])[] = [['refunded', 'cancelled', 'Cancelled and refunded'], ['cancelled', 'cancelled', 'Cancelled'], ['cancelled_receipt', 'cancelled', 'Cancelled'], ['delivered', 'green', 'Payment confirmed'], ['overdue', 'waiting', 'Payment confirmed'], ['ready', 'brown', 'Payment confirmed'], ['confirmed', 'success', 'Payment confirmed'],
  ['under_review', 'waiting', 'Receipt received, under review'], ['wrong_receipt', 'error', 'Payment needs attention'], ['other', 'error', 'Payment needs attention'], ['preparing', 'waiting', 'Unpaid'], ['bank_changing', 'waiting', 'Unpaid'], ['short_payment', 'waiting', 'Payment needs attention'], ['no_payment_found', 'waiting', 'Payment needs attention'], ['awaiting_payment', 'neutral', 'Unpaid']]
test.each(panels)('%s has the panel and invoice words in DESIGN.md', (wording, panel, text) => { expect([wordingPanel[wording], invoiceWords(wording).words]).toEqual([panel, text]) })
test('nothing about an unconfirmed receipt is green', () => {
  for (const wording of ['under_review', 'wrong_receipt', 'other', 'no_payment_found', 'short_payment', 'awaiting_payment'] as const) {
    expect(['success', 'green']).not.toContain(wordingPanel[wording])
    expect(['confirmed', 'delivered']).not.toContain(invoiceWords(wording).look)
  }
})

const order = { id: 'x', order_number: 'CHR-ORD-1', invoice_number: 'CHR-INV-1', issued_at: '2026-09-28T09:00:00Z', status: 'awaiting_payment', attention_message: null, invoice_total_kobo: 164500000, received_kobo: 154500000, refunded_kobo: 0, due_kobo: 10000000, earliest_delivery_date: '2026-10-08', delivery_date: '2026-10-09', delivered_on: '2026-10-09', lead_time_days_applied: 7, payment_confirmed_at: null, may_report: true } as const
const texts: readonly (readonly [Wording, string, string])[] = [
  ['refunded', 'Cancelled and refunded. Do not pay. Amount refunded: ₦0.00.', ''], ['cancelled', 'Cancelled. Do not pay.', ''], ['cancelled_receipt', 'Cancelled. Do not pay. Charis is checking your receipt.', ''], ['delivered', 'Delivered on Friday 9 October 2026', ''],
  ['overdue', 'Payment confirmed. Your delivery date, Friday 9 October 2026, has passed. Contact Charis.', ''], ['ready', 'Payment confirmed. Delivery date: Friday 9 October 2026', ''],
  ['confirmed', 'Payment confirmed. Delivery is at least 7 days after Charis confirms payment, from Thursday 8 October 2026. Charis will set your date.', ''], ['under_review', 'Receipt received, under review. Charis is checking its bank account. Do not pay again. Paid twice? Contact Charis.', ''],
  ['wrong_receipt', 'Charis needs another receipt. Do not pay again.', ''], ['other', 'Charis needs to speak to you about this payment. Do not pay again.', ''], ['preparing', 'Preparing your invoice', ''], ['bank_changing', 'Charis is updating its bank details. Do not pay until you receive a new invoice.', ''],
  ['short_payment', 'Received ₦1,545,000.00. Pending ₦100,000.00. Pay only ₦100,000.00 to this exact account by bank transfer outside this site, then tell us.', 'Received ₦1,545,000.00. Pending ₦100,000.00.'],
  ['no_payment_found', "We can't find your payment. If you have paid, do not pay again: send another receipt. If you have not paid, pay ₦100,000.00 to this exact account by bank transfer outside this site, then tell us.", "We can't find your payment."],
  ['awaiting_payment', 'Pay this exact account by bank transfer outside this site, then tell us.', 'Awaiting payment.'],
]
test.each(texts)('the words for %s are the architecture\'s', (wording, full, short) => {
  const clean = (text: string): string => text.replace(/(day) (\d)/g, '$1 $2').replace(/day, (\d)/g, 'day $1')
  expect(clean(words({ ...order, wording }, true))).toBe(full)
  expect(clean(words({ ...order, wording }, false))).toBe(short === '' ? full : short)
})

const rows: readonly (readonly [OrderStatus, boolean, boolean, string])[] = [['awaiting_payment', false, false, 'done awaiting later later later'], ['payment_under_review', true, false, 'done submitted current later later'], ['payment_needs_attention', true, false, 'done problem later later later'], ['payment_confirmed', true, true, 'done done done current later'],
  ['ready_for_delivery', true, true, 'done done done done current'], ['delivered', true, true, 'done done done done done'], ['cancelled', false, false, 'done cancelled'], ['cancelled', true, false, 'done submitted cancelled'], ['cancelled', true, true, 'done done done cancelled']]
test.each(rows)('the timeline of %s (%s, %s)', (status, submitted, confirmed, dots) => { expect(steps(status, submitted, confirmed).map(({ dot }) => dot).join(' ')).toBe(dots) })
test.each(orderStatusSchema.options.flatMap((status) => [null, 'short_payment', 'no_payment_found', 'wrong_receipt', 'other', 'unknown'].map((category) => [status, category] as const)))('a saved %s (%s) is green only when the payment is confirmed', (status, category) => {
  expect(savedLook(status, category) === 'success').toBe(status === 'payment_confirmed')
})
test('each saved status takes its own look', () => {
  expect(['awaiting_payment', 'payment_under_review', 'payment_confirmed', 'ready_for_delivery', 'delivered', 'cancelled'].map((status) => savedLook(orderStatusSchema.parse(status), null)))
    .toEqual(['neutral', 'waiting', 'success', 'brown', 'green', 'cancelled'])
  expect(['short_payment', 'no_payment_found', 'wrong_receipt', 'other', null].map((category) => savedLook('payment_needs_attention', category))).toEqual(['waiting', 'waiting', 'error', 'error', 'error'])
})
test('only a receipt sent before the order was closed is a step', () => {
  const closed = '2026-12-03T10:00:00+01:00'
  expect([submittedBefore([], null), submittedBefore(['2026-12-03T08:00:00Z'], null), submittedBefore(['2026-12-03T08:59:00Z'], closed), submittedBefore(['2026-12-03T09:01:00Z'], closed), submittedBefore(['2026-12-03T09:01:00Z', '2026-12-02T09:00:00Z'], closed)])
    .toEqual([false, true, true, false, true])
})

test.each([['unit', 1, 'Unit'], ['pack', 6, 'Pack of 6'], ['carton', 12, 'Carton of 12'], ['carton', 1, 'Carton']] as const)('%s with %d units is %s', (unit, units, text) => { expect(unitWords(unit, units)).toBe(text) })
test('units are counted', () => { expect([unitsOf('carton', 1), unitsOf('carton', 45), unitsOf('box', 1), unitsOf('box', 3), unitsOf('crate', 2)]).toEqual(['1 carton', '45 cartons', '1 box', '3 boxes', '2 crates']) })
test('the Part P packs have words', () => { expect([unitWords('box', 24), unitWords('bag', 1), unitWords('crate', 12)]).toEqual(['Box of 24', 'Bag', 'Crate of 12']) })

test.each([['9', false], ['10', true], ['11', false], ['15', true], ['100000', true], ['100005', false], ['', false], ['-10', false], ['10.0', false], ['1e1', false]] as const)('quantity %s with minimum 10 and step 5: %s', (text, good) => { expect(validQty(text, 10, 5)).toBe(good) })
test('plus and minus stay on allowed quantities', () => {
  expect([higher(0, 10, 5), higher(9, 10, 5), higher(10, 10, 5), higher(12, 10, 5), higher(100000, 10, 5)]).toEqual([10, 10, 15, 15, 100000])
  expect([lower(10, 10, 5), lower(15, 10, 5), lower(12, 10, 5), lower(22, 10, 5), lower(3, 10, 5)]).toEqual([10, 10, 10, 20, 10])
})
