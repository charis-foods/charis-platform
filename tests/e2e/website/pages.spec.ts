import { expect, test } from '../framework/fixtures'

const pages = [
  { path: '/', text: 'Why people choose us?' },
  { path: '/about', text: 'Learn more about our products' },
  { path: '/contact', text: 'Leave Us Your Info' },
  { path: '/product/syrup', text: 'You may also like' },
  { path: '/product/grain', text: 'You may also like' },
  { path: '/product/meal', text: 'You may also like' },
  { path: '/product/oats', text: 'You may also like' },
  { path: '/product/date', text: 'Our Products' },
] as const

for (const page of pages) {
  test(`the ${page.path} page opens with its header and footer`, async ({ page: tab }) => {
    const problems: string[] = []
    tab.on('pageerror', (error) => { problems.push(error.message) })
    await tab.goto(page.path)
    await expect(tab.getByText(page.text, { exact: true }).filter({ visible: true }).first()).toBeVisible()
    await expect(tab.getByText('Functional and wholesome foods.')).toBeVisible()
    await expect(tab.locator('.header__logo')).toBeVisible()
    expect(await tab.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    expect(problems).toEqual([])
  })
}

test('a product card on the home page opens its product page', async ({ page }) => {
  await page.goto('/')
  await page.locator('#products').getByText('Oats Cereal Mix', { exact: true }).first().click()
  await expect(page).toHaveURL(/\/product\/oats$/)
})
