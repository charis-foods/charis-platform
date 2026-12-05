import { catalogue, variants } from '../../framework/catalogue'
import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'

test('the price changes before Place order: nothing is ordered and the new total is shown', async ({ portal }) => {
  const who = await portal.withCart()
  const cart = portal.cart
  await expect(cart.main).toContainText('₦102,500.00')
  catalogue.setPrice(variants.syrup, 1000100)
  await cart.place.click()
  await expect(cart.text('Something changed since you last saw this total. Check the details below, then place the order again.')).toBeVisible()
  await expect(cart.main).toContainText('₦102,510.00')
  expect(db.ordersOf(who.distributorId)).toBe('0')
})

test('a place Charis does not deliver to, a restricted product and an unavailable one each say why', async ({ portal }) => {
  const who = await portal.withCart()
  const cart = portal.cart
  catalogue.moveTo(who.distributorId, 'Yobe')
  await cart.reload()
  await expect(cart.text("We can't deliver to your area yet.")).toBeVisible()
  await expect(cart.place).toBeDisabled()
  await expect(cart.main.locator('.money-lines')).toContainText('Not available')
  await expect(cart.main.locator('.money-lines')).not.toContainText('To be confirmed')
  catalogue.moveTo(who.distributorId, 'Lagos', 'Ikeja')
  catalogue.restrictInLagos(variants.syrup)
  await cart.reload()
  await expect(cart.text("Premium Date Fruit Syrup can't be delivered to your area. Remove it to continue.")).toBeVisible()
  catalogue.unrestrict(variants.syrup)
  catalogue.setAvailable(variants.syrup, false)
  await cart.reload()
  await expect(cart.text('Premium Date Fruit Syrup is not available now. Remove it to continue.')).toBeVisible()
  await expect(cart.place).toBeDisabled()
})
