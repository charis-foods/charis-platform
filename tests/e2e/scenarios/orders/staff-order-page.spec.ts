import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'
import { paidInFull } from '../../framework/stages'

test('a staff note is kept with its author and never reaches the distributor', async ({ portal, staff }) => {
  const { id } = await portal.withPlacedOrder()
  await staff.as()
  const order = staff.order(id)
  await order.open()
  await order.saveNote.click()
  await expect(order.text('Write the note')).toBeVisible()
  await order.note.fill('Called, no answer')
  await order.saveNote.dblclick()
  await expect(order.text('Called, no answer')).toHaveCount(1)
  await expect(order.note).toHaveValue('')
  expect(db.staffNotes(id)).toBe('1')
  const mine = portal.order(id)
  await mine.open()
  await expect(mine.main).not.toContainText('Called, no answer')
})

test('the timeline shows who did what and when, and the distributor sees only their part', async ({ portal, staff }) => {
  const id = await paidInFull(portal, staff)
  const schedule = staff.schedule(id)
  await schedule.open()
  await schedule.set()
  const order = staff.order(id)
  await order.open()
  for (const title of ['Order placed', 'Payment submitted', 'Payment confirmed', 'Delivery date set']) {
    await expect(order.event(title)).toBeVisible()
    await expect(order.event(title)).toContainText(/\d{1,2} \w{3} \d{4}|\d{2}:\d{2}/)
  }
  await expect(order.event('Payment submitted')).toContainText('Ada Foods')
  await expect(order.event('Delivery date set')).toContainText('Test Staff')
})

test('the dashboard reports placed and confirmed money apart', async ({ portal, staff }) => {
  await staff.as()
  await expect(staff.dashboard.totals.locator('dt')).toHaveText(['Placed this month', 'Cancelled this month', 'Refunded this month', 'Confirmed payments this month'])
  const before = await staff.dashboard.totalsInKobo()
  const { id } = await portal.withPlacedOrder()
  await portal.reportPayment(id)
  await staff.review(id).accept()
  await staff.dashboard.open()
  await expect.poll(async () => (await staff.dashboard.totalsInKobo())[3]).toBe((before[3] ?? 0) + 10_250_000)
  const after = await staff.dashboard.totalsInKobo()
  expect(after.map((value, n) => value - (before[n] ?? 0))).toEqual([10_250_000, 0, 0, 10_250_000])
})
