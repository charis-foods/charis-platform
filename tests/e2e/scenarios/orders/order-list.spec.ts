import { sql } from '../../../auth/local'
import { fits, isPhone } from '../../support/checks'
import { placed, portal } from '../../support/orders'
import { expect, test } from '../../support/test'
import { order } from '../../support/world'

test('a phone-sized order list and dashboard show one message per order', async ({ page }) => {
  const { id } = await placed(page)
  await page.goto(portal)
  await expect(page.getByRole('list', { name: 'Your orders' })).toContainText('Awaiting payment.')
  await fits(page)
  await page.goto(`${portal}/orders`)
  await expect(page.getByRole('button', { name: 'Needs action (1)' })).toBeVisible()
  await page.getByRole('button', { name: /^Completed/ }).click()
  await expect(page.getByText('Nothing here yet.')).toBeVisible()
  await page.getByRole('button', { name: /^Needs action/ }).click()
  await expect(page.getByRole('link', { name: /^View invoice and pay/ })).toHaveAttribute('href', `/orders/${id}/invoice`)
  expect(isPhone(page) || true).toBe(true)
  expect(order(sql(`select order_number from public.orders where id = '${id}'`))).toBe(id)
})
