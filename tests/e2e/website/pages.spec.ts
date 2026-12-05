import type { Locator, Page } from '@playwright/test'
import { expect, test } from '../framework/fixtures'
import { expectHeadless, expectNoSideScroll, isPhone } from '../framework/layout'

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

test('the contact page offers becoming a distributor instead of a street location', async ({ page }) => {
  await expectHeadless(page)
  await page.goto('/contact')
  await expect(page.getByText('Rumuodara', { exact: false })).toHaveCount(0)
  await expect(page.locator('.contactUs__itemName').filter({ hasText: 'Location' })).toHaveCount(0)
  await expect(page.getByText('Sell Charis products in your area')).toBeVisible()
  const link = page.locator('.contactUs__items').getByRole('link', { name: 'Become a distributor' })
  await expect(link).toHaveAttribute('href', 'https://distributors.foodsfromcharis.com/register')
  expect((await link.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44)
  await expect(page.getByText('+234 703 873 6024')).toBeVisible()
  await expect(page.locator('.contactUs__items').getByText('admin@foodsfromcharis.com')).toBeVisible()
})

const stockist = (page: Page): Locator => page.locator('.stockist')

const typed = {
  'Business name': 'Ada Mart',
  'Your name': 'Ada Test',
  Phone: '08000000000',
  Email: 'ada@example.test',
  'Business type': 'Supermarket',
  'Town and state': 'Ikeja, Lagos',
  Message: 'We would like to stock oats.',
} as const

const fillStockist = async (page: Page): Promise<void> => {
  await page.goto('/contact')
  const form = stockist(page)
  await form.getByLabel('Business name').fill(typed['Business name'])
  await form.getByLabel('Your name').fill(typed['Your name'])
  await form.getByLabel('Phone').fill(typed.Phone)
  await form.getByLabel('Email').fill(typed.Email)
  await form.getByLabel('Business type').selectOption(typed['Business type'])
  await form.getByLabel('Town and state').fill(typed['Town and state'])
  await form.getByLabel('Message').fill(typed.Message)
}

test('the stockist form sends every field with its subject and clears on success', async ({ page }) => {
  await expectHeadless(page)
  const sent: unknown[] = []
  await page.route('https://api.web3forms.com/submit', async (route) => {
    sent.push(route.request().postDataJSON())
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"success":true}' })
  })
  await fillStockist(page)
  await stockist(page).getByRole('button', { name: 'Send enquiry' }).click()
  await expect(stockist(page).getByText('Thank you. We will contact you soon.')).toBeVisible()
  for (const label of Object.keys(typed)) await expect(stockist(page).getByLabel(label)).toHaveValue('')
  expect(sent).toEqual([{
    access_key: '41f64529-b77b-4187-ba14-99d8ff6dda8a',
    subject: 'Stockist enquiry: Ada Mart',
    business_name: 'Ada Mart',
    name: 'Ada Test',
    phone: '08000000000',
    email: 'ada@example.test',
    business_type: 'Supermarket',
    town_and_state: 'Ikeja, Lagos',
    message: 'We would like to stock oats.',
  }])
})

for (const [label, status] of [['a 500 reply', 500], ['a reply that does not confirm sending', 200]] as const) {
  test(`the stockist form shows the error and keeps what was typed on ${label}`, async ({ page }) => {
    await page.route('https://api.web3forms.com/submit', async (route) => { await route.fulfill({ status, contentType: 'application/json', body: '{"success":false}' }) })
    await fillStockist(page)
    await stockist(page).getByRole('button', { name: 'Send enquiry' }).click()
    await expect(stockist(page).getByText('Something went wrong. Please try again, or email us directly at admin@foodsfromcharis.com.')).toBeVisible()
    for (const [field, value] of Object.entries(typed)) await expect(stockist(page).getByLabel(field)).toHaveValue(value)
    await expect(stockist(page).getByRole('button', { name: 'Send enquiry' })).toBeEnabled()
  })
}

test('the stockist form will not send until the required fields are filled', async ({ page }) => {
  const sent: unknown[] = []
  await page.route('https://api.web3forms.com/submit', async (route) => {
    sent.push(route.request().postDataJSON())
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"success":true}' })
  })
  await page.goto('/contact')
  const form = stockist(page)
  await form.getByRole('button', { name: 'Send enquiry' }).click()
  for (const [field, message] of [['Business name', 'Enter your business name'], ['Your name', 'Enter your name'], ['Phone', 'Enter a phone number we can call'], ['Business type', 'Choose your type of business'], ['Town and state', 'Enter your town and state']] as const) {
    await expect(form.getByLabel(field)).toHaveAttribute('aria-invalid', 'true')
    await expect(form.getByLabel(field)).toHaveAccessibleDescription(message)
  }
  await expect(form.getByLabel('Business name')).toBeFocused()
  await expect(form.getByLabel('Email')).toHaveAttribute('aria-invalid', 'false')
  await form.getByLabel('Business name').fill('Ada Mart')
  await expect(form.getByLabel('Business name')).toHaveAttribute('aria-invalid', 'false')
  await form.getByLabel('Your name').fill('Ada Test')
  await form.getByLabel('Phone').fill('08000000000')
  await form.getByLabel('Business type').selectOption('Grocery store')
  await form.getByLabel('Town and state').fill('Ikeja, Lagos')
  await form.getByLabel('Email').fill('not an email')
  await form.getByRole('button', { name: 'Send enquiry' }).click()
  await expect(form.getByLabel('Email')).toHaveAccessibleDescription('Enter a valid email address, or leave it empty')
  await expect(form.getByLabel('Email')).toBeFocused()
  expect(sent).toEqual([])
  await form.getByLabel('Email').fill('')
  await form.getByRole('button', { name: 'Send enquiry' }).click()
  await expect(form.getByText('Thank you. We will contact you soon.')).toBeVisible()
  expect(sent).toEqual([expect.objectContaining({ subject: 'Stockist enquiry: Ada Mart', business_type: 'Grocery store' })])
  expect(sent[0]).not.toHaveProperty('email')
  expect(sent[0]).not.toHaveProperty('message')
  await form.getByRole('button', { name: 'Send enquiry' }).click()
  await expect(form.getByText('Thank you. We will contact you soon.')).toHaveCount(0)
  await expect(form.getByText('Enter your business name')).toBeVisible()
  await form.getByLabel('Business name').fill('Ada Mart')
  await form.getByLabel('Your name').fill('Ada')
  await form.getByLabel('Phone').fill('x')
  await form.getByLabel('Business type').selectOption('Supermarket')
  await form.getByLabel('Town and state').fill('Ikeja, Lagos')
  await form.getByRole('button', { name: 'Send enquiry' }).click()
  await expect(form.getByText('Enter a phone number we can call')).toBeVisible()
  await expect(form.getByLabel('Phone')).toBeFocused()
  expect(sent).toHaveLength(1)
})

test('the contact page has no side scroll, and its new controls are large enough with a visible focus', async ({ page }) => {
  await page.goto('/contact')
  await page.waitForLoadState('networkidle')
  await expectNoSideScroll(page)
  expect(await page.locator('.stockist input, .stockist select, .stockist textarea, .stockist button, .contactUs__distributorLink').evaluateAll((items) => items.filter((e) => e.getBoundingClientRect().height < 44).map((e) => e.outerHTML.slice(0, 60)))).toEqual([])
  await stockist(page).getByLabel('Business name').focus()
  expect(await stockist(page).getByLabel('Business name').evaluate((e) => getComputedStyle(e).outlineStyle)).toBe('solid')
})
