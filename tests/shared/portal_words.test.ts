import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { WithContact } from '../../apps/portal/src/orders/contact'
import { counted, dueDetail, dueOf, howCharisPays, naira, netOf, placeName } from '../../apps/portal/src/supermarkets/words'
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

test('"Due to you" is the net, with "due, less owed back" under it only when something is owed back', () => {
  const shares = [{ share_status: 'due', owed_kobo: 400000 }, { share_status: 'due', owed_kobo: 100000 }, { share_status: 'pending', owed_kobo: 0 }, { share_status: 'adjusted', owed_kobo: -50000 }]
  expect(dueOf(shares)).toEqual({ count: 2, due: 500000, adjustment: 50000 })
  expect(netOf(dueOf(shares))).toBe(450000)
  expect(dueDetail(dueOf(shares))).toBe(`${naira(500000)} due, less ${naira(50000)} owed back`)
  expect([netOf({ count: 1, due: 400000, adjustment: 0 }), dueDetail({ count: 1, due: 400000, adjustment: 0 })]).toEqual([400000, null])
  expect([netOf({ count: 1, due: 5000, adjustment: 8000 }), dueDetail({ count: 1, due: 5000, adjustment: 8000 })]).toEqual([0, `${naira(5000)} due, less ${naira(8000)} owed back`])
  expect(netOf(dueOf([]))).toBe(0)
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
