import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'
import { orderFor, people } from '../../framework/people'
import { paidInFull } from '../../framework/stages'

test('sent emails are history and an email the order has moved past is not listed', async ({ portal, staff }) => {
  test.setTimeout(120_000)
  const id = await paidInFull(portal, staff)
  await db.waitForEmailsSent(id)
  db.failEmail(id, 'payment_confirmed')
  const order = staff.order(id)
  await order.open()
  await order.correctCredit({ amount: '90000' }, 'Typed wrong')
  await expect(order.text('Customer owes ₦12,500.00')).toBeVisible()
  await order.reload()
  await expect(order.email('Payment confirmed')).toHaveCount(0)
  const submitted = order.email('Payment submitted').first()
  await expect(submitted).toContainText('Accepted by the email provider')
  await expect(order.page.locator('tr.email-row').getByRole('button', { name: /^Resend/ })).toHaveCount(0)
  expect(db.emailsOfTemplate(id, 'payment_confirmed')).toBe('1')
  const notices = staff.notifications
  await notices.open()
  await expect(notices.panel('Unsent emails').locator('tr.email-row').filter({ hasText: db.emailRecipient(id, 'payment_confirmed') })).toHaveCount(0)
})

test('a newer email replaces an unsent one, which leaves the lists', async ({ admin }) => {
  const who = await people.distributor()
  const id = await orderFor(who)
  await admin.as()
  const order = admin.order(id)
  await order.open()
  await order.take('Cancel order', 'Yes, cancel order')
  await expect.poll(() => db.orderState(id)).toBe('cancelled')
  await db.waitForEmailsSent(id)
  db.failEmail(id, 'order_cancelled')
  const notices = admin.notifications
  await notices.open()
  const unsent = notices.panel('Unsent emails').locator('tr.email-row').filter({ hasText: who.email })
  await expect(unsent).toContainText('Order cancelled')
  await expect(unsent.getByRole('button', { name: /^Resend/ })).toBeVisible()
  await order.open()
  await order.take('Reopen order', 'Yes, reopen order')
  await expect.poll(() => db.orderState(id)).toBe('awaiting_payment')
  await db.waitForEmailsSent(id)
  await notices.open()
  await expect(notices.panel('Unsent emails').locator('tr.email-row').filter({ hasText: who.email })).toHaveCount(0)
  await notices.open(who.email)
  await expect(notices.panel('All emails').locator('tr.email-row').filter({ hasText: 'Order cancelled' })).toHaveCount(0)
  await expect(notices.panel('All emails').locator('tr.email-row').filter({ hasText: 'Order reopened' })).toBeVisible()
  await expect(notices.panel('All emails').getByRole('button', { name: /^Resend/ })).toHaveCount(0)
})
