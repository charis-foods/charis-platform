import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'

const placeOrder = '**/rpc/place_order'

test('double-clicking Place order makes one order', async ({ portal }) => {
  const who = await portal.withCart()
  await portal.cart.place.dblclick()
  await portal.expectTitle(/^Invoice/)
  expect(db.ordersOf(who.distributorId)).toBe('1')
  expect(await portal.page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('charis-attempt')))).toEqual([])
})

test('the reply to Place order is lost, then a refresh finds the order', async ({ portal }) => {
  const who = await portal.withCart()
  await portal.page.route(placeOrder, async (route) => { await route.fetch(); await route.abort() })
  await portal.cart.place.click()
  await expect(portal.alert).toContainText("We couldn't reach Charis.")
  expect(db.ordersOf(who.distributorId)).toBe('1')
  await portal.page.unroute(placeOrder)
  await portal.reload()
  await expect(portal.text('Your order was placed.')).toBeVisible()
  await portal.button('View invoice').click()
  await portal.expectTitle(/^Invoice/)
  expect(db.ordersOf(who.distributorId)).toBe('1')
})

test('the reply to Place order is lost, then pressing again opens the same order', async ({ portal }) => {
  const who = await portal.withCart()
  await portal.page.route(placeOrder, async (route) => { await route.fetch(); await route.abort() }, { times: 1 })
  await portal.cart.place.click()
  await expect(portal.alert).toContainText("We couldn't reach Charis.")
  await portal.cart.place.click()
  await portal.expectTitle(/^Invoice/)
  expect(db.ordersOf(who.distributorId)).toBe('1')
})

test('Place order never arrives: a refresh sends nothing, and a new press places one', async ({ portal }) => {
  const who = await portal.withCart()
  await portal.page.route(placeOrder, (route) => route.abort())
  await portal.cart.place.click()
  await expect(portal.alert).toContainText("We couldn't reach Charis.")
  await portal.page.unroute(placeOrder)
  await portal.reload()
  await expect(portal.text('Your last try did not reach Charis, and nothing was ordered.')).toBeVisible()
  await portal.page.waitForTimeout(800)
  expect(db.ordersOf(who.distributorId)).toBe('0')
  await portal.cart.place.click()
  await portal.expectTitle(/^Invoice/)
  expect(db.ordersOf(who.distributorId)).toBe('1')
})
