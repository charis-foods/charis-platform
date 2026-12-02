import { sql } from '../../../auth/local'
import { accept, admin, pay, placed, portal, second } from '../../support/orders'
import { confirmed, schedule } from '../../support/stages'
import { expect, test } from '../../support/test'
import { staffIn } from '../../support/world'

test('a staff note is kept with its author and never reaches the distributor', async ({ page, browser }) => {
  const staff = await second(browser, page)
  const { id } = await placed(page)
  await staffIn(staff)
  await staff.goto(`${admin}/orders/${id}`)
  await staff.getByRole('button', { name: 'Save note' }).click()
  await expect(staff.getByText('Write the note')).toBeVisible()
  await staff.getByLabel('Add an internal note (admin only)').fill('Called, no answer')
  await staff.getByRole('button', { name: 'Save note' }).dblclick()
  await expect(staff.getByText('Called, no answer')).toHaveCount(1)
  await expect(staff.getByLabel('Add an internal note (admin only)')).toHaveValue('')
  expect(sql(`select count(*) from public.staff_notes where order_id = '${id}'`)).toBe('1')
  await page.goto(`${portal}/orders/${id}`)
  await expect(page.locator('main')).not.toContainText('Called, no answer')
  await staff.context().close()
})

test('the timeline shows who did what and when, and the distributor sees only their part', async ({ page, browser }) => {
  const staff = await second(browser, page)
  const id = await confirmed(page, staff)
  await schedule(staff, id)
  await staff.goto(`${admin}/orders/${id}`)
  const events = staff.locator('.event')
  for (const title of ['Order placed', 'Payment submitted', 'Payment confirmed', 'Delivery date set']) {
    const event = events.filter({ has: staff.getByText(title, { exact: true }) }).first()
    await expect(event).toBeVisible()
    await expect(event).toContainText(/\d{1,2} \w{3} \d{4}|\d{2}:\d{2}/)
  }
  await expect(events.filter({ has: staff.getByText('Payment submitted', { exact: true }) }).first()).toContainText('Ada Foods')
  await expect(events.filter({ has: staff.getByText('Delivery date set', { exact: true }) }).first()).toContainText('Test Staff')
  await staff.context().close()
})

test('the dashboard reports placed and confirmed money apart', async ({ page, browser }) => {
  const staff = await second(browser, page)
  await staffIn(staff)
  const totals = staff.locator('.totals')
  await expect(totals.locator('dt')).toHaveText(['Placed this month', 'Cancelled this month', 'Refunded this month', 'Confirmed payments this month'])
  const read = async (): Promise<readonly number[]> => (await totals.locator('dd').allTextContents()).map((text) => Math.round(Number(text.replace(/[^\d.-]/g, '')) * 100))
  const before = await read()
  const { id } = await placed(page)
  await pay(page, id)
  await accept(staff, id)
  await staff.goto(admin)
  await expect.poll(async () => (await read())[3]).toBe((before[3] ?? 0) + 10_250_000)
  const after = await read()
  expect(after.map((value, n) => value - (before[n] ?? 0))).toEqual([10_250_000, 0, 0, 10_250_000])
  await staff.context().close()
})
