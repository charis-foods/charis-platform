import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { WithContact } from '../../apps/portal/src/orders/contact'
import { counted, dueOf, howCharisPays, naira, nextPayout, placeName } from '../../apps/portal/src/supermarkets/words'
import { Timeline } from '../../packages/shared/components/Timeline'

test('counts use the singular for one', () => {
  expect([counted(0, 'order'), counted(1, 'order'), counted(2, 'order'), counted(1, 'payout'), counted(3, 'payout')]).toEqual(['0 orders', '1 order', '2 orders', '1 payout', '3 payouts'])
})

test('a branch named like its account is named once', () => {
  expect(placeName('REVIEW Mart', 'REVIEW Mart', 'Rumuola')).toBe('REVIEW Mart, Rumuola')
  expect(placeName('REVIEW Mart', ' review mart ', null)).toBe('REVIEW Mart')
  expect(placeName('Wide Choice Supermarket', 'Wide Choice', 'Ada-George')).toBe('Wide Choice Supermarket, Wide Choice, Ada-George')
  expect(placeName('Mart', null, '')).toBe('Mart')
  expect(placeName('Mart', '', 'mart')).toBe('Mart')
})

test('the next payout line shows whenever money is due', () => {
  const shares = [{ share_status: 'due', owed_kobo: 400000 }, { share_status: 'due', owed_kobo: 100000 }, { share_status: 'pending', owed_kobo: 0 }, { share_status: 'adjusted', owed_kobo: -50000 }]
  expect(dueOf(shares)).toEqual({ count: 2, due: 500000, adjustment: 50000 })
  expect(nextPayout(dueOf(shares))).toBe(`You'll receive ${naira(450000)} next payout (${naira(500000)} due, less ${naira(50000)} adjustment)`)
  expect(nextPayout({ count: 1, due: 400000, adjustment: 0 })).toBe(`You'll receive ${naira(400000)} next payout`)
  expect(nextPayout({ count: 1, due: 100000, adjustment: 300000 })).toBe(`You'll receive ${naira(0)} next payout (${naira(100000)} due, less ${naira(300000)} adjustment)`)
  expect(nextPayout({ count: 0, due: 0, adjustment: 300000 })).toBeNull()
  expect(nextPayout(dueOf([]))).toBeNull()
  expect(howCharisPays).toBe('Charis pays your share into your payout account once the supermarket has paid its invoice in full. Charis will phone you to confirm this account before paying.')
})

test('"Contact Charis." at the end of the words becomes the contact link', () => {
  expect(renderToStaticMarkup(createElement(WithContact, { text: 'Do not pay again. Paid twice? Contact Charis.' }))).toBe('Do not pay again. Paid twice? <a href="http://localhost:5175/contact">Contact Charis</a>.')
  expect(renderToStaticMarkup(createElement(WithContact, { text: 'Awaiting payment.' }))).toBe('Awaiting payment.')
})

test('before any payment the steps do not say a payment was submitted', () => {
  const html = renderToStaticMarkup(createElement(Timeline, { status: 'awaiting_payment', submitted: false, confirmed: false }))
  expect(html).toContain('<strong>Payment submitted</strong><span>Not yet</span>')
  expect(html).not.toContain('In progress')
  expect(html).toContain('<li aria-current="step"><span class="dot dot-current" aria-hidden="true">2</span>')
  expect(renderToStaticMarkup(createElement(Timeline, { status: 'payment_under_review', submitted: true, confirmed: false }))).toContain('<strong>Payment submitted</strong><span>Submitted</span>')
})
