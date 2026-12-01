import { sql } from '../../../auth/local'
import { buyer, orderCount, portal, startCart } from '../../support/orders'
import { expect, test } from '../../support/test'
import { heading } from '../../support/world'

test('double-clicking Place order makes one order', async ({ page }) => {
  const who = await buyer(page)
  await page.goto(`${portal}/products`)
  await page.getByRole('button', { name: 'Add Premium Date Fruit Syrup, TEST 500 ml to cart' }).click()
  await expect(page.getByText('Added to your cart.')).toBeVisible()
  await page.goto(`${portal}/cart`)
  await page.getByRole('button', { name: 'Place order' }).dblclick()
  await heading(page, /^Invoice/)
  expect(sql(`select count(*) from public.orders where distributor_id = '${who.distributorId}'`)).toBe('1')
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('charis-attempt')))).toEqual([])
})

test('the reply to Place order is lost, then a refresh finds the order', async ({ page }) => {
  const who = await startCart(page)
  await page.route('**/rpc/place_order', async (route) => { await route.fetch(); await route.abort() })
  await page.getByRole('button', { name: 'Place order' }).click()
  await expect(page.getByRole('alert')).toContainText("We couldn't reach Charis.")
  expect(orderCount(who)).toBe('1')
  await page.unroute('**/rpc/place_order')
  await page.reload()
  await expect(page.getByText('Your order was placed.')).toBeVisible()
  await page.getByRole('button', { name: 'View invoice' }).click()
  await heading(page, /^Invoice/)
  expect(orderCount(who)).toBe('1')
})

test('the reply to Place order is lost, then pressing again opens the same order', async ({ page }) => {
  const who = await startCart(page)
  await page.route('**/rpc/place_order', async (route) => { await route.fetch(); await route.abort() }, { times: 1 })
  await page.getByRole('button', { name: 'Place order' }).click()
  await expect(page.getByRole('alert')).toContainText("We couldn't reach Charis.")
  await page.getByRole('button', { name: 'Place order' }).click()
  await heading(page, /^Invoice/)
  expect(orderCount(who)).toBe('1')
})

test('Place order never arrives: a refresh sends nothing, and a new press places one', async ({ page }) => {
  const who = await startCart(page)
  await page.route('**/rpc/place_order', (route) => route.abort())
  await page.getByRole('button', { name: 'Place order' }).click()
  await expect(page.getByRole('alert')).toContainText("We couldn't reach Charis.")
  await page.unroute('**/rpc/place_order')
  await page.reload()
  await expect(page.getByText('Your last try did not reach Charis, and nothing was ordered.', { exact: false })).toBeVisible()
  await page.waitForTimeout(800)
  expect(orderCount(who)).toBe('0')
  await page.getByRole('button', { name: 'Place order' }).click()
  await heading(page, /^Invoice/)
  expect(orderCount(who)).toBe('1')
})
