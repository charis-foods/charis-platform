import { sql } from '../../../auth/local'
import { fits } from '../../support/checks'
import { admin, portal, second } from '../../support/orders'
import { confirmed, schedule } from '../../support/stages'
import { expect, test } from '../../support/test'
import { confirmWith, emailsFor, lagosToday, orderState } from '../../support/world'

test('a date before the earliest is refused, and the earliest itself is allowed', async ({ page, browser }) => {
  const staff = await second(browser, page)
  const id = await confirmed(page, staff)
  await staff.goto(`${admin}/orders/${id}/schedule`)
  const date = staff.getByLabel('Delivery date', { exact: true })
  for (const days of [-1, 0, 6]) {
    await date.fill(lagosToday(days))
    await staff.getByRole('button', { name: 'Approve for delivery' }).click()
    await expect(staff.getByText(/^Choose a date from /)).toBeVisible()
  }
  expect(orderState(id)).toBe('payment_confirmed')
  await schedule(staff, id, 7)
  expect(orderState(id)).toBe('ready_for_delivery')
  await staff.context().close()
})

test('changing the lead time later does not move an order already confirmed', async ({ page, browser }) => {
  const staff = await second(browser, page)
  const id = await confirmed(page, staff)
  expect(sql(`select lead_time_days_applied || ' ' || (earliest_delivery_date = '${lagosToday(7)}') from public.orders where id = '${id}'`)).toBe('7 true')
  await staff.goto(`${admin}/orders/${id}/schedule`)
  await expect(staff.getByText('7 calendar days (fixed at confirmation)')).toBeVisible()
  await staff.context().close()
})

test('a missed date shows as overdue to both, and is never delivered by itself', async ({ page, browser }) => {
  const staff = await second(browser, page)
  const id = await confirmed(page, staff)
  await schedule(staff, id)
  sql(`begin; set local session_replication_role = replica; update public.orders set delivery_date = '${lagosToday(-1)}' where id = '${id}'; commit`)
  await page.goto(`${portal}/orders/${id}`)
  await expect(page.locator('.message')).toHaveText(/^Payment confirmed\. Your delivery date, .+, has passed\. Contact Charis\.$/)
  await fits(page)
  await staff.goto(`${admin}/?queue=overdue`)
  const number = sql(`select order_number from public.orders where id = '${id}'`)
  await expect(staff.getByRole('link', { name: `Record delivery ${number}` })).toBeVisible()
  await expect(staff.getByText('Overdue', { exact: true }).first()).toBeVisible()
  await fits(staff)
  expect(orderState(id)).toBe('ready_for_delivery')
  await staff.goto(`${admin}/?queue=upcoming`)
  await expect(staff.getByRole('link', { name: `Record delivery ${number}` })).toHaveCount(0)
  await staff.context().close()
})

test('delivery cannot be recorded for a future day or before the order, and the order stays searchable after', async ({ page, browser }) => {
  const staff = await second(browser, page)
  const id = await confirmed(page, staff)
  await schedule(staff, id)
  await staff.goto(`${admin}/orders/${id}/complete`)
  for (const days of [1, -1]) {
    await staff.getByLabel('Actual delivery date').fill(lagosToday(days))
    await staff.getByRole('button', { name: 'Mark delivered / done' }).click()
    await expect(staff.getByText('Choose a date from the day the order was placed to today')).toBeVisible()
  }
  expect(orderState(id)).toBe('ready_for_delivery')
  await staff.getByLabel('Actual delivery date').fill(lagosToday())
  await confirmWith(staff, 'Mark delivered / done', 'Yes, mark delivered')
  await expect(staff.getByText(/^Saved\. Delivered/)).toBeVisible()
  expect(emailsFor(id)).toContain('delivered')
  const number = sql(`select order_number from public.orders where id = '${id}'`)
  await staff.goto(`${admin}/?queue=upcoming`)
  await expect(staff.getByRole('link', { name: `Record delivery ${number}` })).toHaveCount(0)
  await staff.goto(`${admin}/?queue=completed`)
  await expect(staff.getByRole('link', { name: `Open ${number}` })).toBeVisible()
  await page.goto(`${portal}/orders/${id}/invoice`)
  await expect(page.getByRole('article', { name: /^Invoice CHR-INV-/ })).toBeVisible()
  await expect(page.locator('main')).not.toContainText('0000000000')
  await staff.context().close()
})
