import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'

test('a phone-sized order list and dashboard show one message per order', async ({ portal }) => {
  const { id } = await portal.withPlacedOrder()
  await portal.goto()
  await expect(portal.page.getByRole('list', { name: 'Your orders' })).toContainText('Awaiting payment.')
  await portal.fits()
  await portal.orders.open()
  await expect(portal.button('Needs action (1)')).toBeVisible()
  await portal.button(/^Completed/).click()
  await expect(portal.text('Nothing here yet.')).toBeVisible()
  await portal.button(/^Needs action/).click()
  await expect(portal.link(/^View invoice and pay/)).toHaveAttribute('href', `/orders/${id}/invoice`)
  expect(db.orderByNumber(db.orderNumber(id))).toBe(id)
})
