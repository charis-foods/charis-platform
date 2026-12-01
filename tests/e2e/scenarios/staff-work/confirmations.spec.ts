import { sql } from '../../../auth/local'
import { newDistributor, placeOrder } from '../../../auth/orders'
import { admin } from '../../support/staff'
import { expect, remember, test } from '../../support/test'
import { staffIn } from '../../support/world'

test('a confirmation goes back with Escape and Go back, and sends nothing', async ({ page }) => {
  const who = await newDistributor(remember)
  const id = await placeOrder(who)
  await staffIn(page)
  await page.goto(`${admin}/orders/${id}`)
  await page.getByText('Cancel order', { exact: true }).first().click()
  await page.getByLabel('Message to distributor (they will see this)').fill('Message')
  await page.getByLabel('Reason (admin only)').fill('Reason')
  const button = page.getByRole('button', { name: 'Cancel order', exact: true })
  await button.click()
  await expect(page.getByLabel('Reason (admin only)')).toBeDisabled()
  await expect(page.getByRole('group', { name: 'Confirm: Cancel order' })).toContainText('₦102,500.00')
  await page.keyboard.press('Escape')
  await expect(button).toBeFocused()
  await expect(page.getByLabel('Reason (admin only)')).toHaveValue('Reason')
  await button.click()
  await page.getByRole('button', { name: 'Go back' }).click()
  await expect(button).toBeFocused()
  expect(sql(`select status from public.orders where id = '${id}'`)).toBe('awaiting_payment')
})
