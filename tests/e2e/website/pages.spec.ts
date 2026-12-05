import type { Page } from '@playwright/test'
import { expect, test } from '../framework/fixtures'
import { isPhone } from '../framework/layout'

const pages = [
  { path: '/', text: 'Why people choose us?' },
  { path: '/about', text: 'Learn more about our products' },
  { path: '/contact', text: 'Leave Us Your Info' },
  { path: '/product/syrup', text: 'Premium Date Fruit Syrup' },
  { path: '/product/grain', text: 'Multi Grain Cereal' },
  { path: '/product/meal', text: 'Multi-Grain Whole Meal' },
  { path: '/product/oats', text: 'Oats Cereal Mix' },
  { path: '/product/date', text: 'Dates Seed Tea' },
] as const

const brokenImages = (page: Page): Promise<string[]> =>
  page.locator('img:visible').evaluateAll((images) => images.flatMap((image) => image instanceof HTMLImageElement && image.complete && image.naturalWidth === 0 ? [image.src] : []))

for (const page of pages) {
  test(`the ${page.path} page opens with its own content, header and footer`, async ({ page: tab }) => {
    const problems: string[] = []
    tab.on('pageerror', (error) => { problems.push(error.message) })
    tab.on('response', (response) => { if (response.status() >= 400) problems.push(`${String(response.status())} ${response.url()}`) })
    await tab.goto(page.path)
    const own = page.path.startsWith('/product/') ? tab.locator('h1').filter({ hasText: page.text }) : tab.getByText(page.text, { exact: true }).filter({ visible: true }).first()
    await expect(own).toBeVisible()
    await expect(tab.getByText('Functional and wholesome foods.')).toBeVisible()
    await expect(tab.locator('.header__logo')).toBeVisible()
    await tab.waitForLoadState('networkidle')
    expect(await brokenImages(tab)).toEqual([])
    expect(await tab.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    expect(problems).toEqual([])
  })
}

test('the page keeps its home-screen icon and description', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', '/logo192.png')
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', 'Charis Foods Limited')
  await expect(page).toHaveTitle('Charis Foods Limited')
})

test('a product card on the home page opens its product page', async ({ page }) => {
  await page.goto('/')
  await page.locator('#products').getByText('Oats Cereal Mix', { exact: true }).first().click()
  await expect(page).toHaveURL(/\/product\/oats$/)
  await expect(page.locator('h1').filter({ hasText: 'Oats Cereal Mix' })).toBeVisible()
})

test('the menu reaches every main page', async ({ page }) => {
  for (const [label, path] of [['Where To Buy', '/where'], ['About Us', '/about'], ['Get in Touch', '/contact']] as const) {
    await page.goto('/')
    if (isPhone(page)) {
      await page.locator('.header__menuIcon svg').click()
      await page.locator('.header__menuItems').getByText(label, { exact: true }).click()
    } else {
      await page.locator('.header__right').getByText(label, { exact: false }).first().click()
    }
    await expect(page).toHaveURL(new RegExp(`${path}$`))
  }
})

const fillContact = async (page: Page): Promise<void> => {
  await page.goto('/contact')
  await page.getByPlaceholder('Full Name').fill('Ada Test')
  await page.getByPlaceholder('Email').fill('ada@example.test')
  await page.getByPlaceholder('Subject').fill('Stock')
  await page.getByPlaceholder('Message').fill('Where can I buy oats?')
}

test('the contact form sends the message and clears the fields', async ({ page }) => {
  const sent: unknown[] = []
  await page.route('https://api.web3forms.com/submit', async (route) => {
    sent.push(route.request().postDataJSON())
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"success":true}' })
  })
  await fillContact(page)
  await page.getByRole('button', { name: 'Submit' }).click()
  await expect(page.getByText('Thanks for reaching out.', { exact: false })).toBeVisible()
  await expect(page.getByPlaceholder('Full Name')).toHaveValue('')
  expect(sent).toEqual([expect.objectContaining({ name: 'Ada Test', email: 'ada@example.test', subject: 'Stock', message: 'Where can I buy oats?' })])
})

test('a contact form whose reply does not confirm sending says so', async ({ page }) => {
  await page.route('https://api.web3forms.com/submit', async (route) => { await route.fulfill({ status: 200, contentType: 'application/json', body: '{"success":false}' }) })
  await fillContact(page)
  await page.getByRole('button', { name: 'Submit' }).click()
  await expect(page.getByText('Something went wrong.', { exact: false })).toBeVisible()
  await expect(page.getByPlaceholder('Full Name')).toHaveValue('Ada Test')
})

test('a contact form that cannot be sent says so and keeps what was typed', async ({ page }) => {
  await page.route('https://api.web3forms.com/submit', async (route) => { await route.fulfill({ status: 500, contentType: 'application/json', body: '{"success":false}' }) })
  await fillContact(page)
  await page.getByRole('button', { name: 'Submit' }).click()
  await expect(page.getByText('Something went wrong.', { exact: false })).toBeVisible()
  await expect(page.getByPlaceholder('Full Name')).toHaveValue('Ada Test')
})
