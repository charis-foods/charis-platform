import { seededBank } from '../../framework/data'
import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'
import { paidShort } from '../../framework/stages'

test('staff go ahead without the balance: payment is confirmed, the debt stays on show, and delivery can be set', async ({ portal, staff }) => {
  const id = await paidShort(portal, staff)
  const order = staff.order(id)
  await order.open()
  await order.take('Go ahead without the balance', 'Yes, go ahead', { message: 'We will deliver now', reason: 'Trusted customer' })
  await order.expectSaved('Payment confirmed.')
  expect(db.orderState(id)).toBe('payment_confirmed')
  await expect(order.text('Went ahead without the balance').first()).toBeVisible()
  const mine = portal.order(id)
  await mine.open()
  await expect(mine.text('You still owe ₦2,500.00. Contact Charis.')).toBeVisible()
  await expect(mine.main).not.toContainText('Trusted customer')
  await expect(mine.main).not.toContainText(seededBank.accountNumber)
  await mine.fits()
  expect(db.emailsFor(id)).toContain('payment_confirmed')
  const schedule = staff.schedule(id)
  await schedule.open()
  await schedule.set()
  await mine.reload()
  await expect(mine.text('You still owe ₦2,500.00. Contact Charis.')).toBeVisible()
})

test('going ahead needs a message and a reason', async ({ portal, staff }) => {
  const id = await paidShort(portal, staff)
  const order = staff.order(id)
  await order.open()
  await order.action('Go ahead without the balance').submitEmpty()
  await expect(order.text('Write a message for the distributor')).toBeVisible()
  await expect(order.text('Write the reason')).toBeVisible()
  expect(db.orderState(id)).toBe('payment_needs_attention:short_payment')
})
