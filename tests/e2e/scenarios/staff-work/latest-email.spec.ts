import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'
import { orderFor, people } from '../../framework/people'
import { paidInFull } from '../../framework/stages'

test('an email the order has moved past cannot be resent', async ({ portal, staff }) => {
  test.setTimeout(120_000)
  const id = await paidInFull(portal, staff)
  await db.waitForEmailsSent(id)
  db.failEmail(id, 'payment_confirmed')
  const order = staff.order(id)
  await order.open()
  await order.correctCredit({ amount: '90000' }, 'Typed wrong')
  await expect(order.text('Customer owes ₦12,500.00')).toBeVisible()
  await order.reload()
  const confirmed = order.email('Payment confirmed')
  await confirmed.getByRole('button', { name: /^Resend/ }).click()
  await expect(confirmed.getByRole('status')).toHaveText('A newer email or a later change has replaced this one. The portal shows the current position.')
  expect(db.emailsOfTemplate(id, 'payment_confirmed')).toBe('1')
  expect(db.emailStatus(id, 'payment_confirmed')).toBe('skipped')
  const notices = staff.notifications
  await notices.open()
  await expect(notices.panel('Unsent emails').locator('li').filter({ hasText: db.emailRecipient(id, 'payment_confirmed') })).toHaveCount(0)
})

test('a newer email replaces an unsent one, which stays in the history', async ({ admin }) => {
  const who = await people.distributor()
  const id = await orderFor(who)
  await db.waitForPdf(id)
  await db.waitForEmailsSent(id)
  db.failEmail(id, 'invoice_ready')
  await admin.as()
  const notices = admin.notifications
  await notices.open()
  await expect(notices.panel('Unsent emails').locator('li').filter({ hasText: who.email })).toContainText('Invoice ready')
  const order = admin.order(id)
  await order.open()
  await order.take('Cancel order', 'Yes, cancel order')
  await expect.poll(() => db.orderState(id)).toBe('cancelled')
  await notices.open()
  await expect(notices.panel('Unsent emails').locator('li').filter({ hasText: who.email })).toHaveCount(0)
  await notices.open(who.email)
  const old = notices.panel('All emails').locator('li').filter({ hasText: 'Invoice ready' })
  await expect(old).toContainText('Failed. See the newer email')
  await expect(old.getByRole('button', { name: /^Resend/ })).toHaveCount(0)
  await expect(notices.panel('All emails').locator('li').filter({ hasText: 'Order cancelled' })).toBeVisible()
})
