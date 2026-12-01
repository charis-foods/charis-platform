import { buyer, placed, portal, second } from '../../support/orders'
import { expect, test } from '../../support/test'
import { heading } from '../../support/world'

test('a signed-out order link returns to the order after signing in', async ({ page }) => {
  const { who, id } = await placed(page)
  await page.context().clearCookies()
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear() })
  await page.goto(`${portal}/orders/${id}`)
  await heading(page, 'Welcome back')
  await page.getByLabel('Email').fill(who.email)
  await page.getByLabel('Password').fill(who.password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(`${portal}/orders/${id}`)
  await heading(page, /^Order /)
})

test("another distributor's order is not found, by any address", async ({ page, browser }) => {
  const { id } = await placed(page)
  const other = await second(browser, page)
  await buyer(other)
  for (const path of [`/orders/${id}`, `/orders/${id}/invoice`, `/orders/${id}/pay`, '/orders/nonsense']) {
    await other.goto(`${portal}${path}`)
    await heading(other, 'Order not found')
  }
  await other.context().close()
})
