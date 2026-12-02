import { lagosToday, seededBank } from '../../framework/data'
import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'
import { paidInFull } from '../../framework/stages'

test('a date before the earliest is refused, and the earliest itself is allowed', async ({ portal, staff }) => {
  const id = await paidInFull(portal, staff)
  const schedule = staff.schedule(id)
  await schedule.open()
  for (const days of [-1, 0, 6]) {
    await schedule.tryDate(days)
    await expect(schedule.text(/^Choose a date from /)).toBeVisible()
  }
  expect(db.orderState(id)).toBe('payment_confirmed')
  await schedule.open()
  await schedule.set(7)
  expect(db.orderState(id)).toBe('ready_for_delivery')
})

test('changing the lead time later does not move an order already confirmed', async ({ portal, staff }) => {
  const id = await paidInFull(portal, staff)
  expect(db.leadTime(id, lagosToday(7))).toBe('7 true')
  const schedule = staff.schedule(id)
  await schedule.open()
  await expect(schedule.text('7 calendar days (fixed at confirmation)')).toBeVisible()
})

test('a missed date shows as overdue to both, and is never delivered by itself', async ({ portal, staff }) => {
  const id = await paidInFull(portal, staff)
  const schedule = staff.schedule(id)
  await schedule.open()
  await schedule.set()
  db.backdateDelivery(id, lagosToday(-1))
  const mine = portal.order(id)
  await mine.open()
  await expect(mine.message).toHaveText(/^Payment confirmed\. Your delivery date, .+, has passed\. Contact Charis\.$/)
  await mine.fits()
  const number = db.orderNumber(id)
  await staff.dashboard.open('overdue')
  await expect(staff.link(`Record delivery ${number}`)).toBeVisible()
  await expect(staff.text('Overdue', true).first()).toBeVisible()
  await staff.fits()
  expect(db.orderState(id)).toBe('ready_for_delivery')
  await staff.dashboard.open('upcoming')
  await expect(staff.link(`Record delivery ${number}`)).toHaveCount(0)
})

test('delivery cannot be recorded for a future day or before the order, and the order stays searchable after', async ({ portal, staff }) => {
  const id = await paidInFull(portal, staff)
  const schedule = staff.schedule(id)
  await schedule.open()
  await schedule.set()
  const complete = staff.complete(id)
  await complete.open()
  for (const days of [1, -1]) {
    await complete.tryDelivered(days)
    await expect(complete.text('Choose a date from the day the order was placed to today')).toBeVisible()
  }
  expect(db.orderState(id)).toBe('ready_for_delivery')
  await complete.deliver()
  expect(db.emailsFor(id)).toContain('delivered')
  const number = db.orderNumber(id)
  await staff.dashboard.open('upcoming')
  await expect(staff.link(`Record delivery ${number}`)).toHaveCount(0)
  await staff.dashboard.open('completed')
  await expect(staff.link(`Open ${number}`)).toBeVisible()
  const invoice = portal.invoice(id)
  await invoice.open()
  await expect(invoice.article).toBeVisible()
  await expect(invoice.main).not.toContainText(seededBank.accountNumber)
})
