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

const contactForm = (page: Page): Locator => page.getByRole('form', { name: 'Leave Us Your Info' })

const general = { 'Full name': 'Ada Test', Email: 'ada@example.test', 'Subject (optional)': 'Stock', Message: 'Where can I buy oats?' } as const

const fillContact = async (page: Page): Promise<void> => {
  await page.goto('/contact')
  for (const [label, value] of Object.entries(general)) await contactForm(page).getByLabel(label).fill(value)
}

const getInTouch = async (page: Page): Promise<void> => {
  if (isPhone(page)) {
    await page.locator('.header__menuIcon svg').click()
    await page.locator('.header__menuItems').getByText('Get in Touch', { exact: true }).click()
  } else {
    await page.locator('.header__right').getByText('Get in Touch', { exact: false }).first().click()
  }
}

test('the contact form sends the message and clears the fields', async ({ page }) => {
  const sent: unknown[] = []
  await page.route('https://api.web3forms.com/submit', async (route) => {
    sent.push(route.request().postDataJSON())
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"success":true}' })
  })
  await fillContact(page)
  for (const [label, value] of Object.entries(general)) {
    await expect(contactForm(page).locator('label').filter({ hasText: label })).toBeVisible()
    await expect(contactForm(page).getByLabel(label)).toHaveValue(value)
  }
  await expect(contactForm(page).getByLabel('Subject (optional)')).toBeVisible()
  await page.getByRole('button', { name: 'Submit' }).click()
  await expect(page.getByText('Thanks for reaching out.', { exact: false })).toBeVisible()
  for (const label of Object.keys(general)) await expect(contactForm(page).getByLabel(label)).toHaveValue('')
  expect(sent).toEqual([{ access_key: '41f64529-b77b-4187-ba14-99d8ff6dda8a', name: 'Ada Test', email: 'ada@example.test', subject: 'Stock', message: 'Where can I buy oats?' }])
})

test('the general form will not send until its fields are right, with errors beside each field', async ({ page }) => {
  const sent: unknown[] = []
  await page.route('https://api.web3forms.com/submit', async (route) => {
    sent.push(route.request().postDataJSON())
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"success":true}' })
  })
  await page.goto('/contact')
  const form = contactForm(page)
  await expect(form).toHaveAttribute('novalidate', '')
  await form.getByRole('button', { name: 'Submit' }).click()
  for (const [field, message] of [['Full name', 'Enter your full name'], ['Email', 'Enter your email address'], ['Message', 'Enter your message']] as const) {
    await expect(form.getByLabel(field)).toHaveAttribute('aria-invalid', 'true')
    await expect(form.getByLabel(field)).toHaveAccessibleDescription(message)
  }
  await expect(form.getByLabel('Subject (optional)')).toHaveAttribute('aria-invalid', 'false')
  await expect(form.getByLabel('Full name')).toBeFocused()
  await form.getByLabel('Full name').fill('Ada Test')
  await expect(form.getByLabel('Full name')).toHaveAttribute('aria-invalid', 'false')
  await form.getByLabel('Email').fill('not an email')
  await form.getByLabel('Message').fill('Where can I buy oats?')
  await form.getByRole('button', { name: 'Submit' }).click()
  await expect(form.getByLabel('Email')).toHaveAccessibleDescription('Enter a valid email address')
  await expect(form.getByLabel('Email')).toBeFocused()
  await form.getByLabel('Email').fill('  ada@example.test ')
  await form.getByLabel('Message').fill('')
  await form.getByRole('button', { name: 'Submit' }).click()
  await expect(form.getByLabel('Message')).toHaveAccessibleDescription('Enter your message')
  await expect(form.getByLabel('Message')).toBeFocused()
  expect(sent).toEqual([])
  await form.getByLabel('Message').fill('Where can I buy oats?')
  await form.getByRole('button', { name: 'Submit' }).click()
  await expect(page.getByText('Thanks for reaching out.', { exact: false })).toBeVisible()
  expect(sent).toEqual([{ access_key: '41f64529-b77b-4187-ba14-99d8ff6dda8a', name: 'Ada Test', email: 'ada@example.test', subject: 'New message from Charis Foods website', message: 'Where can I buy oats?' }])
})

test('a contact form whose reply does not confirm sending says so', async ({ page }) => {
  await page.route('https://api.web3forms.com/submit', async (route) => { await route.fulfill({ status: 200, contentType: 'application/json', body: '{"success":false}' }) })
  await fillContact(page)
  await page.getByRole('button', { name: 'Submit' }).click()
  await expect(page.getByText('Something went wrong.', { exact: false })).toBeVisible()
  await expect(contactForm(page).getByLabel('Full name')).toHaveValue('Ada Test')
})

test('a contact form that cannot be sent says so and keeps what was typed', async ({ page }) => {
  await page.route('https://api.web3forms.com/submit', async (route) => { await route.fulfill({ status: 500, contentType: 'application/json', body: '{"success":false}' }) })
  await fillContact(page)
  await page.getByRole('button', { name: 'Submit' }).click()
  await expect(page.getByText('Something went wrong.', { exact: false })).toBeVisible()
  await expect(contactForm(page).getByLabel('Full name')).toHaveValue('Ada Test')
})

test('the contact page shows only Phone and Email at the top, and the switch links to becoming a distributor', async ({ page }) => {
  await expectHeadless(page)
  await page.goto('/contact')
  await expect(page.getByText('Rumuodara', { exact: false })).toHaveCount(0)
  await expect(page.locator('.contactUs__itemName')).toHaveText(['Phone', 'Email'])
  await expect(page.locator('.contactUs__items').getByRole('link')).toHaveCount(0)
  await expect(page.getByText('Become a distributor')).toHaveCount(0)
  await expect(page.getByText('Sell Charis products in your area')).toHaveCount(0)
  const switchGroup = page.getByRole('group', { name: 'What is your message about?' })
  await expect(switchGroup.getByRole('radio')).toHaveCount(2)
  const link = switchGroup.getByRole('link', { name: 'Distributor' })
  await expect(link).toHaveAttribute('href', 'https://distributors.foodsfromcharis.com/register')
  expect((await link.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44)
  const [phone, email] = await page.locator('.contactUs__item').evaluateAll((items) => items.map((e) => { const box = e.getBoundingClientRect(); return { left: box.left, right: box.right, top: box.top } }))
  if (phone === undefined || email === undefined) throw new Error('Phone and Email items are missing')
  const width = await page.evaluate(() => window.innerWidth)
  if (isPhone(page)) {
    expect(Math.abs((phone.left + phone.right) / 2 - width / 2)).toBeLessThan(2)
    expect(Math.abs((email.left + email.right) / 2 - width / 2)).toBeLessThan(2)
  } else {
    expect(Math.abs(phone.top - email.top)).toBeLessThan(2)
    expect(Math.abs(phone.left - (width - email.right))).toBeLessThan(2)
  }
  await expect(page.getByText('+234 703 873 6024')).toBeVisible()
  await expect(page.locator('.contactUs__items').getByText('admin@foodsfromcharis.com')).toBeVisible()
})

const stockist = contactForm

const shopSwitch = (page: Page): Locator => page.getByRole('radio', { name: 'Supermarket' })

const generalSwitch = (page: Page): Locator => page.getByRole('radio', { name: 'General' })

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
  await shopSwitch(page).check()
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
  await page.goto('/contact?type=supermarket')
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
  for (const path of ['/contact', '/contact?type=supermarket']) {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    await expectNoSideScroll(page)
    expect(await page.locator('.contact__switchText, .contact__formButton, .contact__fields input, .contact__fields select, .contact__fields textarea, .contact__switchLink').evaluateAll((items) => items.filter((e) => e.getBoundingClientRect().height < 44).map((e) => e.outerHTML.slice(0, 60)))).toEqual([])
  }
  await stockist(page).getByLabel('Business name').focus()
  expect(await stockist(page).getByLabel('Business name').evaluate((e) => getComputedStyle(e).outlineStyle)).toBe('solid')
  await generalSwitch(page).check()
  await contactForm(page).getByLabel('Full name').focus()
  expect(await contactForm(page).getByLabel('Full name').evaluate((e) => getComputedStyle(e).outlineStyle)).toBe('solid')
})

test('the contact page has one form, and its switch changes the fields', async ({ page }) => {
  await expectHeadless(page)
  await page.goto('/contact')
  await expect(page.locator('form')).toHaveCount(1)
  await expect(page.getByText('Do you run a shop or supermarket?')).toHaveCount(0)
  await expect(page.getByRole('group', { name: 'What is your message about?' })).toBeVisible()
  await expect(generalSwitch(page)).toBeChecked()
  await expect(shopSwitch(page)).not.toBeChecked()
  await expect(page.locator('.contact__switchOption').filter({ has: generalSwitch(page) }).locator('.contact__switchMark')).toHaveCount(1)
  await expect(page.locator('.contact__switchMark')).toHaveCount(1)
  await expect(contactForm(page).getByLabel('Full name')).toBeVisible()
  await expect(stockist(page).getByLabel('Business name')).toHaveCount(0)
  await expect(stockist(page).getByRole('button', { name: 'Submit' })).toBeVisible()
  await shopSwitch(page).check()
  await expect(page).toHaveURL(/\/contact\?type=supermarket$/)
  await expect(page.locator('form')).toHaveCount(1)
  await expect(shopSwitch(page)).toBeChecked()
  await expect(page.locator('.contact__switchOption').filter({ has: shopSwitch(page) }).locator('.contact__switchMark')).toHaveCount(1)
  await expect(page.locator('.contact__switchMark')).toHaveCount(1)
  await expect(page.getByText('Stock Charis products. Tell us about your business and we will contact you.')).toBeVisible()
  for (const label of Object.keys(typed)) await expect(stockist(page).getByLabel(label)).toBeVisible()
  await expect(stockist(page).getByLabel('Business type').locator('option')).toHaveText(['Choose one', 'Supermarket', 'Grocery store', 'Pharmacy', 'Open market', 'Other'])
  await expect(contactForm(page).getByLabel('Full name')).toHaveCount(0)
  await expect(stockist(page).getByRole('button', { name: 'Send enquiry' })).toBeVisible()
  await generalSwitch(page).check()
  await expect(page).toHaveURL(/\/contact$/)
  await expect(contactForm(page).getByLabel('Full name')).toBeVisible()
  await expect(stockist(page).getByLabel('Business name')).toHaveCount(0)
})

test('a shared link opens the supermarket choice, and the menu link goes back to General', async ({ page }) => {
  await page.goto('/contact?type=supermarket')
  await expect(shopSwitch(page)).toBeChecked()
  await expect(stockist(page).getByLabel('Business name')).toBeVisible()
  await stockist(page).getByLabel('Business name').fill('Ada Mart')
  await getInTouch(page)
  await expect(page).toHaveURL(/\/contact$/)
  await expect(generalSwitch(page)).toBeChecked()
  await expect(contactForm(page).getByLabel('Full name')).toBeVisible()
  await shopSwitch(page).check()
  await expect(stockist(page).getByLabel('Business name')).toHaveValue('Ada Mart')
  for (const path of ['/contact?type=other', '/contact?type=shop']) {
    await page.goto(path)
    await expect(generalSwitch(page)).toBeChecked()
    await expect(contactForm(page).getByLabel('Full name')).toBeVisible()
  }
})

for (const [label, reply] of [['succeeds', '{"success":true}'], ['fails', '{"success":false}']] as const) {
  test(`a send in flight that ${label} keeps its result to its own choice and allows no second send`, async ({ page }) => {
    const sent: unknown[] = []
    const releases: (() => void)[] = []
    const held = new Promise<void>((resolve) => { releases.push(resolve) })
    await page.route('https://api.web3forms.com/submit', async (route) => {
      sent.push(route.request().postDataJSON())
      await held
      await route.fulfill({ status: 200, contentType: 'application/json', body: reply })
    })
    await fillStockist(page)
    await stockist(page).getByRole('button', { name: 'Send enquiry' }).click()
    await expect(stockist(page).getByRole('button', { name: 'Sending...' })).toBeDisabled()
    const link = page.getByRole('link', { name: 'Distributor' })
    await expect(link).toHaveAttribute('aria-disabled', 'true')
    await link.dispatchEvent('click')
    await expect(page).toHaveURL(/\/contact\?type=supermarket$/)
    await expect(stockist(page).getByRole('button', { name: 'Sending...' })).toBeDisabled()
    await getInTouch(page)
    await expect(page).toHaveURL(/\/contact$/)
    await expect(stockist(page).getByRole('button', { name: 'Sending...' })).toBeDisabled()
    await expect(generalSwitch(page)).toBeDisabled()
    await expect(shopSwitch(page)).toBeChecked()
    for (const release of releases) release()
    await expect(page).toHaveURL(/\/contact\?type=supermarket$/)
    await expect(shopSwitch(page)).toBeChecked()
    await expect(stockist(page).getByRole('button', { name: 'Send enquiry' })).toBeEnabled()
    await expect(link).not.toHaveAttribute('aria-disabled', 'true')
    await expect(page.getByText('Thanks for reaching out.', { exact: false })).toHaveCount(0)
    if (reply === '{"success":true}') {
      await expect(stockist(page).getByText('Thank you. We will contact you soon.')).toBeVisible()
      await expect(page.getByText('Something went wrong.', { exact: false })).toHaveCount(0)
      for (const field of Object.keys(typed)) await expect(stockist(page).getByLabel(field)).toHaveValue('')
    } else {
      await expect(stockist(page).getByText('Something went wrong.', { exact: false })).toBeVisible()
      await expect(page.getByText('Thank you. We will contact you soon.')).toHaveCount(0)
      for (const [field, value] of Object.entries(typed)) await expect(stockist(page).getByLabel(field)).toHaveValue(value)
    }
    expect(sent).toHaveLength(1)
    await getInTouch(page)
    await expect(page).toHaveURL(/\/contact$/)
    await expect(generalSwitch(page)).toBeChecked()
    for (const text of ['Thanks for reaching out.', 'Thank you. We will contact you soon.', 'Something went wrong.']) await expect(page.getByText(text, { exact: false })).toHaveCount(0)
  })
}

test('an enquiry still sends on a browser without AbortSignal.timeout', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(AbortSignal, 'timeout', { value: undefined, configurable: true }) })
  const sent: unknown[] = []
  await page.route('https://api.web3forms.com/submit', async (route) => {
    sent.push(route.request().postDataJSON())
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"success":true}' })
  })
  await fillContact(page)
  expect(await page.evaluate(() => typeof AbortSignal.timeout)).toBe('undefined')
  await page.getByRole('button', { name: 'Submit' }).click()
  await expect(page.getByText('Thanks for reaching out.', { exact: false })).toBeVisible()
  expect(sent).toHaveLength(1)
})

test('a send with no reply ends in the error after 15 seconds, keeping what was typed', async ({ page }) => {
  await page.clock.install()
  const sent: unknown[] = []
  await page.route('https://api.web3forms.com/submit', (route) => { sent.push(route.request().postDataJSON()) })
  await fillStockist(page)
  await stockist(page).getByRole('button', { name: 'Send enquiry' }).click()
  await expect(stockist(page).getByRole('button', { name: 'Sending...' })).toBeDisabled()
  await page.clock.runFor(14000)
  await expect(stockist(page).getByRole('button', { name: 'Sending...' })).toBeDisabled()
  await page.clock.runFor(2000)
  await expect(stockist(page).getByText('Something went wrong.', { exact: false })).toBeVisible()
  for (const [field, value] of Object.entries(typed)) await expect(stockist(page).getByLabel(field)).toHaveValue(value)
  await expect(stockist(page).getByRole('button', { name: 'Send enquiry' })).toBeEnabled()
  await expect(generalSwitch(page)).toBeEnabled()
  await expect(shopSwitch(page)).toBeEnabled()
  await expect(page.getByRole('link', { name: 'Distributor' })).not.toHaveAttribute('aria-disabled', 'true')
  expect(sent).toHaveLength(1)
  await page.unrouteAll({ behavior: 'ignoreErrors' })
})

for (const [phone, accepted] of [['123456', false], ['1234567890123456', false], ['1234567', true], ['123456789012345', true], [' +234 703-873 6024 ', true]] as const) {
  test(`the supermarket form ${accepted ? 'accepts' : 'refuses'} the phone "${phone.trim()}"`, async ({ page }) => {
    const sent: unknown[] = []
    await page.route('https://api.web3forms.com/submit', async (route) => {
      sent.push(route.request().postDataJSON())
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{"success":true}' })
    })
    await fillStockist(page)
    await stockist(page).getByLabel('Phone').fill(phone)
    await stockist(page).getByRole('button', { name: 'Send enquiry' }).click()
    if (accepted) {
      await expect(stockist(page).getByText('Thank you. We will contact you soon.')).toBeVisible()
      expect(sent).toEqual([expect.objectContaining({ phone: phone.trim() })])
    } else {
      await expect(stockist(page).getByLabel('Phone')).toHaveAccessibleDescription('Enter a phone number we can call')
      await expect(stockist(page).getByLabel('Phone')).toBeFocused()
      expect(sent).toEqual([])
    }
  })
}

test('what was typed in either choice survives switching back and forth', async ({ page }) => {
  await fillContact(page)
  await shopSwitch(page).check()
  const form = stockist(page)
  await form.getByLabel('Business name').fill(typed['Business name'])
  await form.getByLabel('Phone').fill(typed.Phone)
  await form.getByLabel('Business type').selectOption(typed['Business type'])
  await form.getByLabel('Message').fill(typed.Message)
  await form.getByRole('button', { name: 'Send enquiry' }).click()
  await expect(form.getByLabel('Your name')).toHaveAccessibleDescription('Enter your name')
  await generalSwitch(page).check()
  await expect(contactForm(page).getByLabel('Full name')).toHaveValue('Ada Test')
  await expect(contactForm(page).getByLabel('Email')).toHaveValue('ada@example.test')
  await expect(contactForm(page).getByLabel('Subject')).toHaveValue('Stock')
  await expect(contactForm(page).getByLabel('Message')).toHaveValue('Where can I buy oats?')
  await shopSwitch(page).check()
  await expect(form.getByLabel('Business name')).toHaveValue(typed['Business name'])
  await expect(form.getByLabel('Phone')).toHaveValue(typed.Phone)
  await expect(form.getByLabel('Business type')).toHaveValue(typed['Business type'])
  await expect(form.getByLabel('Message')).toHaveValue(typed.Message)
  await expect(form.getByLabel('Your name')).toHaveValue('')
  await generalSwitch(page).check()
  await expect(contactForm(page).getByLabel('Full name')).toHaveValue('Ada Test')
})

test('a success or error message clears on switching', async ({ page }) => {
  let reply = '{"success":true}'
  await page.route('https://api.web3forms.com/submit', async (route) => { await route.fulfill({ status: 200, contentType: 'application/json', body: reply }) })
  await fillContact(page)
  await page.getByRole('button', { name: 'Submit' }).click()
  await expect(page.getByText('Thanks for reaching out.', { exact: false })).toBeVisible()
  await shopSwitch(page).check()
  await expect(page.getByText('Thanks for reaching out.', { exact: false })).toHaveCount(0)
  await expect(page.getByText('Thank you. We will contact you soon.')).toHaveCount(0)
  await generalSwitch(page).check()
  await expect(page.getByText('Thanks for reaching out.', { exact: false })).toHaveCount(0)
  reply = '{"success":false}'
  await fillStockist(page)
  await stockist(page).getByRole('button', { name: 'Send enquiry' }).click()
  await expect(page.getByText('Something went wrong.', { exact: false })).toBeVisible()
  await generalSwitch(page).check()
  await expect(page.getByText('Something went wrong.', { exact: false })).toHaveCount(0)
  await shopSwitch(page).check()
  await expect(page.getByText('Something went wrong.', { exact: false })).toHaveCount(0)
  await expect(stockist(page).getByLabel('Business name')).toHaveValue(typed['Business name'])
})

test('the keyboard can operate the switch, with a visible focus', async ({ page }) => {
  await page.goto('/contact')
  await generalSwitch(page).focus()
  await page.keyboard.press('ArrowRight')
  await expect(shopSwitch(page)).toBeChecked()
  await expect(shopSwitch(page)).toBeFocused()
  await expect(stockist(page).getByLabel('Business name')).toBeVisible()
  expect(await page.locator('.contact__switchInput:focus-visible + .contact__switchText').evaluate((e) => getComputedStyle(e).outlineStyle)).toBe('solid')
  await page.keyboard.press('Tab')
  const link = page.getByRole('link', { name: 'Distributor' })
  await expect(link).toBeFocused()
  expect(await link.evaluate((e) => getComputedStyle(e).outlineStyle)).toBe('solid')
  await page.keyboard.press('Tab')
  await expect(stockist(page).getByLabel('Business name')).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Shift+Tab')
  await expect(shopSwitch(page)).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(generalSwitch(page)).toBeChecked()
  await expect(contactForm(page).getByLabel('Full name')).toBeVisible()
})

test('the contact page has no side scroll at phone width in either choice', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  for (const path of ['/contact', '/contact?type=supermarket']) {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    await expectNoSideScroll(page)
  }
})
