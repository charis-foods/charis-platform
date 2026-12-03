import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'

test('the cart: quantities, rules, removing, and kept across sign-ins', async ({ portal, otherPortal }) => {
  const who = await portal.withCart()
  const cart = portal.cart
  await expect(cart.quantity()).toHaveValue('10')
  await expect(cart.fewer()).toBeDisabled()
  await cart.more().click()
  await expect(cart.main).toContainText('₦152,500.00')
  await expect(cart.quantity()).toHaveValue('15')
  await cart.quantity().fill('12')
  await expect(cart.fieldErrors).toContainText('Order 10 or more, in steps of 5')
  await cart.quantity().fill('20')
  await cart.page.keyboard.press('Enter')
  await expect(cart.main).toContainText('₦202,500.00')
  await cart.fits()
  await otherPortal.signIn.as(who)
  await otherPortal.cart.open()
  await expect(otherPortal.cart.quantity()).toHaveValue('20')
  await otherPortal.cart.remove().click()
  await expect(otherPortal.text('Nothing here yet.')).toBeVisible()
})

test('Place order waits while a quantity is wrong or not yet saved, then orders what is shown', async ({ portal }) => {
  await portal.withCart()
  const cart = portal.cart
  await cart.more().click()
  await expect(cart.main).toContainText('₦152,500.00')
  await cart.quantity().fill('12')
  await expect(cart.place).toBeDisabled()
  await expect(cart.text('Fix the quantity marked above before you place the order.')).toBeVisible()
  await cart.quantity().fill('20')
  const id = await cart.placeOrder()
  expect(db.orderedQuantity(id)).toBe('20')
})
