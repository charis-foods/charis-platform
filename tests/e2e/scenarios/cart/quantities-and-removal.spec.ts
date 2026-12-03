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

test('a wrong quantity holds Place order, and a pressed Place order saves a new quantity first', async ({ portal }) => {
  await portal.withCart()
  const cart = portal.cart
  await cart.more().click()
  await expect(cart.main).toContainText('₦152,500.00')
  await cart.quantity().fill('12')
  await expect(cart.place).toBeDisabled()
  await expect(cart.text('Fix the quantity marked above before you place the order.')).toBeVisible()
  await cart.quantity().fill('20')
  await expect(cart.place).toBeEnabled()
  await cart.place.click()
  await expect(cart.text('Your new quantity is saved. Check the total, then press Place order.')).toBeVisible()
  await expect(cart.summary).toContainText('₦202,500.00')
  const id = await cart.placeOrder()
  expect(db.orderedQuantity(id)).toBe('20')
})

test('typing a quantity slowly keeps every digit', async ({ portal }) => {
  await portal.withCart()
  const cart = portal.cart
  await cart.quantity().fill('')
  await cart.quantity().pressSequentially('12', { delay: 1500 })
  await cart.page.waitForTimeout(1500)
  await cart.quantity().pressSequentially('0', { delay: 1500 })
  await expect(cart.quantity()).toHaveValue('120')
  await expect(cart.quantity()).toBeEnabled()
  await cart.page.keyboard.press('Enter')
  await expect(cart.summary).toContainText('₦1,202,500.00')
  await expect(cart.quantity()).toHaveValue('120')
})

test('a quantity that fails to save says so, and Place order tries again without ordering', async ({ portal }) => {
  await portal.withCart()
  const cart = portal.cart
  const items = '**/rest/v1/cart_items*'
  await cart.page.route(items, async (route) => { if (route.request().method() === 'GET') await route.continue(); else await route.abort() })
  await cart.quantity().fill('20')
  await cart.page.keyboard.press('Enter')
  await expect(cart.text(/^This quantity was not saved\./)).toBeVisible()
  await cart.place.click()
  await expect(cart.alert.filter({ hasText: 'Your new quantity was not saved, so nothing was ordered.' })).toBeVisible()
  await expect(cart.text('being saved')).toHaveCount(0)
  await cart.page.unroute(items)
  await cart.place.click()
  await expect(cart.text('Your new quantity is saved. Check the total, then press Place order.')).toBeVisible()
  await expect(cart.summary).toContainText('₦202,500.00')
})
