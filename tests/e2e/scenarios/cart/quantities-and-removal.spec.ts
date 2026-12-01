import { fits } from '../../support/checks'
import { portal, second, startCart } from '../../support/orders'
import { expect, test } from '../../support/test'
import { distributorIn } from '../../support/world'

test('the cart: quantities, rules, removing, and kept across sign-ins', async ({ page, browser }) => {
  const who = await startCart(page)
  const input = page.getByLabel('Quantity of Premium Date Fruit Syrup, TEST 500 ml')
  await expect(input).toHaveValue('10')
  await expect(page.getByRole('button', { name: 'Fewer Premium Date Fruit Syrup, TEST 500 ml' })).toBeDisabled()
  await page.getByRole('button', { name: 'More Premium Date Fruit Syrup, TEST 500 ml' }).click()
  await expect(page.locator('main')).toContainText('₦152,500.00')
  await expect(page.getByLabel('Quantity of Premium Date Fruit Syrup, TEST 500 ml')).toHaveValue('15')
  await page.getByLabel('Quantity of Premium Date Fruit Syrup, TEST 500 ml').fill('12')
  await expect(page.locator('.field-error')).toContainText('Order 10 or more, in steps of 5')
  await page.getByLabel('Quantity of Premium Date Fruit Syrup, TEST 500 ml').fill('20')
  await page.keyboard.press('Enter')
  await expect(page.locator('main')).toContainText('₦202,500.00')
  await fits(page)
  const other = await second(browser, page)
  await distributorIn(other, who.email, who.password)
  await other.goto(`${portal}/cart`)
  await expect(other.getByLabel('Quantity of Premium Date Fruit Syrup, TEST 500 ml')).toHaveValue('20')
  await other.getByRole('button', { name: 'Remove Premium Date Fruit Syrup, TEST 500 ml' }).click()
  await expect(other.getByText('Nothing here yet.')).toBeVisible()
  await other.context().close()
})
