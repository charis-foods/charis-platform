import { fits } from '../../support/checks'
import { admin, portal, second, two } from '../../support/orders'
import { paidShort, schedule } from '../../support/stages'
import { expect, test } from '../../support/test'
import { emailsFor, orderState } from '../../support/world'

test('staff go ahead without the balance: payment is confirmed, the debt stays on show, and delivery can be set', async ({ page, browser }) => {
  const staff = await second(browser, page)
  const id = await paidShort(page, staff)
  await staff.goto(`${admin}/orders/${id}`)
  await two(staff, 'Go ahead without the balance', 'Yes, go ahead', 'We will deliver now', 'Trusted customer')
  await expect(staff.getByText('Saved. Payment confirmed.')).toBeVisible()
  expect(orderState(id)).toBe('payment_confirmed')
  await expect(staff.getByText('Went ahead without the balance').first()).toBeVisible()
  await page.goto(`${portal}/orders/${id}`)
  await expect(page.getByText('You still owe ₦2,500.00. Contact Charis.')).toBeVisible()
  await expect(page.locator('main')).not.toContainText('Trusted customer')
  await expect(page.locator('main')).not.toContainText('0000000000')
  await fits(page)
  expect(emailsFor(id)).toContain('payment_confirmed')
  await schedule(staff, id)
  await page.reload()
  await expect(page.getByText('You still owe ₦2,500.00. Contact Charis.')).toBeVisible()
  await staff.context().close()
})

test('going ahead needs a message and a reason', async ({ page, browser }) => {
  const staff = await second(browser, page)
  const id = await paidShort(page, staff)
  await staff.goto(`${admin}/orders/${id}`)
  await staff.getByText('Go ahead without the balance', { exact: true }).first().click()
  await staff.locator('details[open]').getByRole('button', { name: 'Go ahead without the balance' }).click()
  await expect(staff.getByText('Write a message for the distributor')).toBeVisible()
  await expect(staff.getByText('Write the reason')).toBeVisible()
  expect(orderState(id)).toBe('payment_needs_attention:short_payment')
  await staff.context().close()
})
