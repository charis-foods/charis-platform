import type { Locator, Page } from '@playwright/test'
import { expect, test } from '../framework/fixtures'
import { fromTop, tabTo } from '../framework/keyboard'
import { MENU_BREAKPOINT } from '../../../apps/website/src/components/Header/menuBreakpoint'
import { expectHeadless, expectNoSideScroll, isPhone } from '../framework/layout'

const pages = [
  { path: '/', text: 'Why people choose us?', title: 'Charis Foods | Functional and wholesome foods' },
  { path: '/about', text: 'Learn more about our products', title: 'About Us | Charis Foods' },
  { path: '/contact', text: 'Leave Us Your Info', title: 'Contact Us | Charis Foods' },
  { path: '/product/syrup', text: 'Premium Date Fruit Syrup', title: 'Premium Date Fruit Syrup | Charis Foods' },
  { path: '/product/grain', text: 'Multi Grain Cereal', title: 'Multi Grain Cereal | Charis Foods' },
  { path: '/product/meal', text: 'Multi Grain Whole Meal', title: 'Multi Grain Whole Meal | Charis Foods' },
  { path: '/product/oats', text: 'Oats Cereal Mix', title: 'Oats Cereal Mix | Charis Foods' },
  { path: '/product/date', text: 'Dates Seed Tea', title: 'Dates Seed Tea | Charis Foods' },
  { path: '/distributors', text: 'Become a Charis distributor', title: 'Become a Charis distributor | Charis Foods' },
  { path: '/supermarkets', text: 'Stock Charis Foods in your store', title: 'Stock Charis Foods in your store | Charis Foods' },
] as const

const products = [
  { path: '/product/syrup', name: 'Premium Date Fruit Syrup', image: 'Bottle of Charis Premium Date Fruit Syrup' },
  { path: '/product/grain', name: 'Multi Grain Cereal', image: 'Pack of Charis Multi Grain Cereal' },
  { path: '/product/meal', name: 'Multi Grain Whole Meal', image: 'Pack of Charis Multi Grain Whole Meal' },
  { path: '/product/oats', name: 'Oats Cereal Mix', image: 'Pack of Charis Oats Cereal Mix' },
  { path: '/product/date', name: 'Dates Seed Tea', image: 'Box of Charis Dates Seed Tea' },
] as const

const portalSignIn = 'https://distributors.foodsfromcharis.com/sign-in'

const brokenImages = (page: Page): Promise<string[]> =>
  page.locator('img:visible').evaluateAll((images) => images.flatMap((image) => image instanceof HTMLImageElement && image.complete && image.naturalWidth === 0 ? [image.src] : []))

for (const page of pages) {
  test(`the ${page.path} page opens with its own content, title, header and footer`, async ({ page: tab }) => {
    const problems: string[] = []
    tab.on('pageerror', (error) => { problems.push(error.message) })
    tab.on('response', (response) => { if (response.status() >= 400) problems.push(`${String(response.status())} ${response.url()}`) })
    await tab.goto(page.path)
    const own = page.path.startsWith('/product/') ? tab.locator('h1').filter({ hasText: page.text }) : tab.getByText(page.text, { exact: true }).filter({ visible: true }).first()
    await expect(own).toBeVisible()
    await expect(tab).toHaveTitle(page.title)
    await expect(tab.getByRole('main')).toHaveCount(1)
    await expect(tab.getByRole('heading', { level: 1 })).toHaveCount(1)
    await expect(tab.getByText('Functional and wholesome foods.')).toBeVisible()
    await expect(tab.locator('.header__logo')).toBeVisible()
    await tab.waitForLoadState('networkidle')
    expect(await brokenImages(tab)).toEqual([])
    expect(await tab.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    expect(problems).toEqual([])
    expect(await tab.locator('img').evaluateAll((images) => images.filter((image) => !image.hasAttribute('alt')).length)).toBe(0)
    await expect(tab.getByText(/heathy|About US/)).toHaveCount(0)
  })
}

test('the page keeps its home-screen icon and description', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', '/logo192.png')
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', 'Charis Foods Limited')
  await expect(page).toHaveTitle('Charis Foods | Functional and wholesome foods')
})

test('a product card on the home page opens its product page', async ({ page }) => {
  await page.goto('/')
  await page.locator('#products').getByText('Oats Cereal Mix', { exact: true }).first().click()
  await expect(page).toHaveURL(/\/product\/oats$/)
  await expect(page.locator('h1').filter({ hasText: 'Oats Cereal Mix' })).toBeVisible()
})

const productMenu = [
  ['Premium Date Fruit Syrup', '/product/syrup'],
  ['Multi Grain Cereal', '/product/grain'],
  ['Multi Grain Whole Meal', '/product/meal'],
  ['Oats Cereal Mix', '/product/oats'],
  ['Dates Seed Tea', '/product/date'],
] as const

const menuLinks = ['Home', 'Our Products', ...productMenu.map(([name]) => name), 'Where To Buy', 'Distributors', 'Supermarkets', 'About Us', 'Blog', 'Get in Touch']

const menuGroup: Readonly<Record<string, string>> = {
  'Our Products': 'Products',
  ...Object.fromEntries(productMenu.map(([name]) => [name, 'Products'])),
  'Where To Buy': 'Products',
  Distributors: 'Work with us',
  Supermarkets: 'Work with us',
  'About Us': 'About',
  Blog: 'About',
}

const openFromMain = async (page: Page, label: string): Promise<void> => {
  const nav = page.getByRole('navigation', { name: 'Main' })
  const group = menuGroup[label]
  if (group !== undefined) await nav.getByRole('button', { name: group }).click()
  await nav.getByRole('link', { name: label, exact: label !== 'Get in Touch' }).click()
}

test('the menu reaches every main page', async ({ page }) => {
  for (const [label, path] of [['Where To Buy', '/where'], ['About Us', '/about'], ['Distributors', '/distributors'], ['Supermarkets', '/supermarkets'], ['Get in Touch', '/contact']] as const) {
    await page.goto('/')
    if (isPhone(page)) {
      await page.getByRole('button', { name: 'Menu' }).click()
      await page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: label, exact: true }).click()
    } else {
      await openFromMain(page, label)
    }
    await expect(page).toHaveURL(new RegExp(`${path}$`))
  }
})

test('the Products menu opens each product page', async ({ page }) => {
  for (const [label, path] of productMenu) {
    await page.goto('/about')
    if (isPhone(page)) {
      await page.getByRole('button', { name: 'Menu' }).click()
      await page.getByRole('navigation', { name: 'Menu' }).getByRole('group', { name: 'Products' }).getByRole('link', { name: label, exact: true }).click()
    } else {
      await openFromMain(page, label)
    }
    await expect(page).toHaveURL(new RegExp(`${path}$`))
  }
})

test('the home page ends with Why, Work with Charis, Where To Buy and Contact Us, each opening its page', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('main .about')).toHaveCount(0)
  const order = await page.evaluate(() => ['.why__header', '#home-work', '#home-where', '.homeContact .contact', 'footer'].map((selector) => document.querySelector(selector)?.getBoundingClientRect().top ?? -1))
  expect(order.every((top, index) => top >= 0 && (index === 0 || top > (order[index - 1] ?? 0)))).toBe(true)
  await expect(page.locator('.why .contact')).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 2, name: 'Find Charis near you' })).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: 'Work with Charis' })).toBeVisible()
  await expect(page.getByRole('heading', { level: 3, name: 'Become a Charis distributor' })).toBeVisible()
  await expect(page.getByRole('heading', { level: 3, name: 'Stock Charis Foods in your store' })).toBeVisible()
  expect(await page.locator('.homeSection').locator('h2, h3, p').evaluateAll((all) => all.filter((element) => element.hasAttribute('data-aos') || element.closest('[data-aos]') !== null).length)).toBe(0)
  for (const [scope, name, path] of [['#home-where', 'Find a shop', '/where'], ['#home-work', 'For distributors', '/distributors'], ['#home-work', 'For supermarkets', '/supermarkets'], ['.homeContact', 'Contact Us', '/contact']] as const) {
    await page.goto('/')
    const area = scope.startsWith('#') ? page.locator(`section[aria-labelledby="${scope.slice(1)}"]`) : page.locator(scope)
    const link = area.getByRole('link', { name, exact: true })
    expect((await link.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44)
    await link.click()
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
    await page.getByRole('button', { name: 'Menu' }).click()
    await page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: 'Get in Touch', exact: true }).click()
  } else {
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Get in Touch' }).click()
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
  expect(sent).toEqual([{ access_key: 'ceabcdae-91e6-4f29-8935-ef48c511e1a1', name: 'Ada Test', email: 'ada@example.test', subject: 'Stock', message: 'Where can I buy oats?' }])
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
  expect(sent).toEqual([{ access_key: 'ceabcdae-91e6-4f29-8935-ef48c511e1a1', name: 'Ada Test', email: 'ada@example.test', subject: 'New message from Charis Foods website', message: 'Where can I buy oats?' }])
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
  await expect(page.locator('.contactUs__items').getByRole('link')).toHaveCount(2)
  await expect(page.locator('.contactUs__items').getByText('Become a distributor')).toHaveCount(0)
  await expect(page.getByText('Sell Charis products in your area')).toHaveCount(0)
  const switchGroup = page.getByRole('group', { name: 'What is your message about?' })
  await expect(switchGroup.getByRole('radio')).toHaveCount(2)
  await expect(contactForm(page).getByText('Want to sell Charis in your area?')).toHaveCount(0)
  await expect(contactForm(page).getByText('All fields are required unless marked optional.', { exact: true })).toBeVisible()
  const link = switchGroup.getByRole('link', { name: 'Distributor', exact: true })
  await expect(link).toHaveAttribute('href', 'https://distributors.foodsfromcharis.com/register')
  await expect(link).not.toHaveAttribute('target')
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
  await expect(page.locator('.contactUs__items').getByRole('link', { name: '+234 703 873 6024' })).toHaveAttribute('href', 'tel:+2347038736024')
  await expect(page.locator('.contactUs__items').getByRole('link', { name: 'enquiries@foodsfromcharis.com' })).toHaveAttribute('href', 'mailto:enquiries@foodsfromcharis.com')
  for (const link of await page.locator('.contactUs__items').getByRole('link').all()) expect((await link.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44)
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
    access_key: 'ceabcdae-91e6-4f29-8935-ef48c511e1a1',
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
    await expect(stockist(page).getByText('Something went wrong. Please try again, or email us directly at enquiries@foodsfromcharis.com.')).toBeVisible()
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
    const link = contactForm(page).getByRole('link', { name: 'Distributor', exact: true })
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
  await expect(contactForm(page).getByRole('link', { name: 'Distributor', exact: true })).not.toHaveAttribute('aria-disabled', 'true')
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

for (const [label, reply] of [['succeeds', '{"success":true}'], ['fails', '{"success":false}']] as const) {
  test(`the fields cannot be changed while a message is sending, so a send that ${label} loses no typing, and focus moves to the result`, async ({ page }) => {
    let release = (): void => undefined
    const held = new Promise<void>((resolve) => { release = resolve })
    await page.route('https://api.web3forms.com/submit', async (route) => {
      await held
      await route.fulfill({ status: 200, contentType: 'application/json', body: reply })
    })
    await fillContact(page)
    await contactForm(page).getByRole('button', { name: 'Submit' }).click()
    await expect(contactForm(page).getByRole('button', { name: 'Sending...' })).toBeDisabled()
    for (const field of Object.keys(general)) await expect(contactForm(page).getByLabel(field)).toBeDisabled()
    await contactForm(page).getByLabel('Message').fill('Typed while sending', { force: true, timeout: 1000 }).catch(() => undefined)
    await expect(contactForm(page).getByLabel('Message')).toHaveValue(general.Message)
    release()
    if (label === 'succeeds') {
      await expect(page.getByText('Thanks for reaching out.', { exact: false })).toBeFocused()
      for (const field of Object.keys(general)) await expect(contactForm(page).getByLabel(field)).toHaveValue('')
    } else {
      await expect(page.getByText('Something went wrong.', { exact: false })).toBeFocused()
      for (const [field, value] of Object.entries(general)) await expect(contactForm(page).getByLabel(field)).toHaveValue(value)
    }
    for (const field of Object.keys(general)) await expect(contactForm(page).getByLabel(field)).toBeEnabled()
    await page.unrouteAll({ behavior: 'ignoreErrors' })
  })
}

test('what was typed survives a visit to the Distributor page and Back, and a successful send clears it', async ({ page }) => {
  await page.route('https://distributors.foodsfromcharis.com/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>Register</title><h1>Register</h1>' })
  })
  await page.route('https://api.web3forms.com/submit', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"success":true}' })
  })
  await fillContact(page)
  await shopSwitch(page).check()
  const form = stockist(page)
  await form.getByLabel('Business name').fill(typed['Business name'])
  await form.getByLabel('Your name').fill(typed['Your name'])
  await form.getByLabel('Phone').fill(typed.Phone)
  await form.getByLabel('Email').fill(typed.Email)
  await form.getByLabel('Business type').selectOption(typed['Business type'])
  await form.getByLabel('Town and state').fill(typed['Town and state'])
  await form.getByLabel('Message').fill(typed.Message)
  await contactForm(page).getByRole('link', { name: 'Distributor', exact: true }).click()
  await expect(page).toHaveURL('https://distributors.foodsfromcharis.com/register')
  await expect(page.getByRole('heading', { name: 'Register' })).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL(/\/contact\?type=supermarket$/)
  await expect(shopSwitch(page)).toBeChecked()
  for (const [label, value] of Object.entries(typed)) await expect(stockist(page).getByLabel(label)).toHaveValue(value)
  await generalSwitch(page).check()
  for (const [label, value] of Object.entries(general)) await expect(contactForm(page).getByLabel(label)).toHaveValue(value)
  await contactForm(page).getByRole('link', { name: 'Distributor', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Register' })).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL(/\/contact$/)
  await expect(generalSwitch(page)).toBeChecked()
  for (const [label, value] of Object.entries(general)) await expect(contactForm(page).getByLabel(label)).toHaveValue(value)
  await contactForm(page).getByRole('button', { name: 'Submit' }).click()
  await expect(page.getByText('Thanks for reaching out.', { exact: false })).toBeVisible()
  await page.reload()
  for (const label of Object.keys(general)) await expect(contactForm(page).getByLabel(label)).toHaveValue('')
  await shopSwitch(page).check()
  for (const [label, value] of Object.entries(typed)) await expect(stockist(page).getByLabel(label)).toHaveValue(value)
  await stockist(page).getByRole('button', { name: 'Send enquiry' }).click()
  await expect(page.getByText('Thank you. We will contact you soon.')).toBeVisible()
  await page.reload()
  for (const label of Object.keys(typed)) await expect(stockist(page).getByLabel(label)).toHaveValue('')
  expect(await page.evaluate(() => window.sessionStorage.length)).toBe(0)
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
  const link = contactForm(page).getByRole('link', { name: 'Distributor', exact: true })
  await expect(link).toBeFocused()
  expect(await link.evaluate((e) => getComputedStyle(e).outlineStyle)).toBe('solid')
  await page.keyboard.press('Tab')
  await expect(stockist(page).getByLabel('Business name')).toBeFocused()
  await expect(page.getByRole('link', { name: 'Read about becoming a distributor' })).toHaveCount(0)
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

test('the header, footer, logo and product cards are real links the keyboard can follow', async ({ page }) => {
  await page.goto('/about')
  const logo = page.locator('header').getByRole('link', { name: 'Charis Foods home' })
  await expect(logo).toHaveAttribute('href', '/')
  if (isPhone(page)) {
    const menu = page.getByRole('button', { name: 'Menu' })
    await expect(menu).toHaveAttribute('aria-expanded', 'false')
    await fromTop(page)
    await tabTo(page, menu)
    await page.keyboard.press('Enter')
    await expect(menu).toHaveAttribute('aria-expanded', 'true')
    const nav = page.getByRole('navigation', { name: 'Menu' })
    await expect(nav.getByRole('link')).toHaveText(menuLinks)
    await tabTo(page, nav.getByRole('link', { name: 'Where To Buy' }))
  } else {
    const nav = page.getByRole('navigation', { name: 'Main' })
    await expect(nav.getByRole('link')).toHaveText(['Home', 'Get In Touch'])
    await expect(nav.getByRole('button')).toHaveText(['Products', 'Work with us', 'About'])
    await fromTop(page)
    await tabTo(page, logo)
    const products = nav.getByRole('button', { name: 'Products' })
    await tabTo(page, products)
    await page.keyboard.press('Enter')
    await expect(products).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Escape')
    await expect(products).toHaveAttribute('aria-expanded', 'false')
    await expect(products).toBeFocused()
    await page.keyboard.press('Enter')
    await tabTo(page, nav.getByRole('link', { name: 'Where To Buy' }))
  }
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/where$/)
  const footer = page.locator('footer')
  for (const [name, href] of [['Our Products', '/#products'], ['Where To Buy', '/where'], ['About Us', '/about'], ['Blog', '/blog'], ['Contact Us', '/contact'], ['Distributors', '/distributors'], ['Supermarkets', '/supermarkets'], ['Distributor sign in', portalSignIn]] as const) {
    await expect(footer.getByRole('link', { name, exact: true })).toHaveAttribute('href', href)
  }
  await expect(footer.getByRole('navigation', { name: 'Explore' }).getByRole('link')).toHaveText(['Our Products', 'Where To Buy', 'About Us', 'Blog', 'Contact Us'])
  await expect(footer.getByRole('navigation', { name: 'Work with us' }).getByRole('link')).toHaveText(['Distributors', 'Supermarkets', 'Distributor sign in'])
  await expect(footer.getByRole('link', { name: 'Become a distributor' })).toHaveCount(0)
  await expect(footer.getByRole('link', { name: 'Blog', exact: true })).not.toHaveAttribute('target', /.+/)
  await expect(footer.getByRole('link', { name: 'Charis Foods home' })).toHaveAttribute('href', '/')
  for (const social of ['Instagram', 'Facebook', 'Twitter', 'LinkedIn']) await expect(footer.getByRole('link', { name: `Charis Foods on ${social}` })).toBeVisible()
  const year = new Intl.DateTimeFormat('en-NG', { year: 'numeric', timeZone: 'Africa/Lagos' }).format(new Date())
  await expect(footer.getByText(`Charis Foods © ${year}. All rights reserved.`, { exact: true })).toBeVisible()
  await expect(footer.getByText('Charis Foods is a registered trade mark of Pisonville Resources Ltd.', { exact: true })).toBeVisible()
  await expect(footer.getByText('Touchcore')).toHaveCount(0)
  await page.goto('/')
  const card = page.locator('#products').getByRole('link', { name: /Oats Cereal Mix/ })
  await expect(card).toHaveAttribute('href', '/product/oats')
  await card.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/product\/oats$/)
  await expect(page.getByRole('link', { name: /Premium Date Fruit Syrup/ }).first()).toHaveAttribute('href', '/product/syrup')
})

test('Our Products in the menu opens the products on the home page from another page', async ({ page }) => {
  await page.goto('/about')
  if (isPhone(page)) {
    await page.getByRole('button', { name: 'Menu' }).click()
    await page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: 'Our Products' }).click()
  } else {
    await openFromMain(page, 'Our Products')
  }
  await expect(page).toHaveURL(/\/#products$/)
  await expect(page.locator('#products')).toBeInViewport()
})

for (const product of products) {
  test(`the ${product.path} page describes its picture and links to Where To Buy`, async ({ page }) => {
    await page.goto(product.path)
    await expect(page.getByRole('img', { name: product.image }).filter({ visible: true })).toHaveCount(1)
    const where = page.getByRole('link', { name: 'Where to buy', exact: true })
    await expect(page.getByText('Find a shop near you that sells Charis Foods.', { exact: true })).toBeVisible()
    expect((await where.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44)
    await where.click()
    await expect(page).toHaveURL(/\/where$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Where To Buy' })).toBeVisible()
  })
}

test('the pictures with meaning are described and the decorative ones are left out', async ({ page }) => {
  await page.goto('/')
  if (isPhone(page)) await expect(page.getByRole('img', { name: 'A smiling mother holding her young son' }).filter({ visible: true })).toHaveCount(1)
  else {
    await expect(page.getByRole('img', { name: 'A girl smiling over a bowl of cereal at breakfast' })).toBeVisible()
    await page.getByRole('button', { name: 'Next picture' }).click()
    await expect(page.getByRole('img', { name: 'A father and his young son eating breakfast together' })).toBeVisible()
    await expect(page.getByRole('img', { name: 'A girl smiling over a bowl of cereal at breakfast' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Next picture' }).click()
    await expect(page.getByRole('img', { name: 'A smiling mother holding her young son' })).toBeVisible()
    await page.getByRole('button', { name: 'Previous picture' }).click()
    await expect(page.getByRole('img', { name: 'A father and his young son eating breakfast together' })).toBeVisible()
  }
  await expect(page.locator('img[alt="A pack of Charis Oats Cereal Mix"]')).toHaveCount(0)
  await expect(page.locator('.card img')).toHaveCount(5)
  for (const alt of await page.locator('.card img, .whyCard img').evaluateAll((images) => images.map((image) => image.getAttribute('alt')))) expect(alt).toBe('')
  await page.goto('/about')
  await expect(page.locator('img[alt="A man smiling over a bowl of cereal and fruit"]')).toHaveCount(1)
})

test('an unknown address says the page was not found and offers a way on', async ({ page }) => {
  const problems: string[] = []
  page.on('pageerror', (error) => { problems.push(error.message) })
  await page.goto('/no-such-page')
  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible()
  await expect(page).toHaveTitle('Page not found | Charis Foods')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex')
  await expect(page.locator('.header__logo')).toBeVisible()
  await expect(page.getByText('Functional and wholesome foods.')).toBeVisible()
  await expectNoSideScroll(page)
  await page.getByRole('main').getByRole('link', { name: 'Go to the home page' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page).toHaveTitle('Charis Foods | Functional and wholesome foods')
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0)
  expect(problems).toEqual([])
})

test('the home page always has its heading, and Tab never reaches a hidden picture', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Charis Foods: functional and wholesome foods')
  await expect(page.locator('h1')).toHaveCount(1)
  await fromTop(page)
  for (let i = 0; i < 20; i += 1) {
    await page.keyboard.press('Tab')
    expect(await page.evaluate(() => document.activeElement?.closest('.slide:not(.active), [inert]') === null)).toBe(true)
  }
  expect(await page.locator('.slide:not(.active)').evaluateAll((slides) => slides.every((slide) => slide.hasAttribute('inert')))).toBe(true)
})

test('when an arrow has nowhere to go, focus moves to the other arrow', async ({ page }) => {
  test.skip(isPhone(page), 'the picture arrows are not shown on a phone')
  await page.clock.install({ time: new Date('2026-12-06T08:00:00Z') })
  await page.clock.pauseAt(new Date('2026-12-06T08:00:01Z'))
  await page.goto('/')
  const previous = page.getByRole('button', { name: 'Previous picture', includeHidden: true })
  const next = page.getByRole('button', { name: 'Next picture', includeHidden: true })
  await expect(previous).toBeDisabled()
  await next.focus()
  await page.keyboard.press('Enter')
  await expect(next).toBeFocused()
  await expect(previous).toBeEnabled()
  await page.keyboard.press('Enter')
  await expect(next).toBeDisabled()
  await expect(previous).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  await expect(previous).toBeDisabled()
  await expect(next).toBeFocused()
})

const pausedClock = async (page: Page): Promise<void> => {
  await page.clock.install({ time: new Date('2026-12-06T08:00:00Z') })
  await page.clock.pauseAt(new Date('2026-12-06T08:00:01Z'))
}

const activeSlide = (page: Page): Promise<number> => page.locator('.slide').evaluateAll((slides) => slides.findIndex((slide) => slide.classList.contains('active')) + 1)

test('focus on "View our products" is not lost while the pictures would rotate', async ({ page }) => {
  await pausedClock(page)
  await page.goto('/')
  if (isPhone(page)) {
    const view = page.locator('.home__mobile').getByRole('link', { name: 'View our products' })
    await view.focus()
    await page.clock.runFor(6000)
    await expect(view).toBeFocused()
    return
  }
  for (const slide of [2, 3]) {
    await page.clock.runFor(5100)
    await expect.poll(() => activeSlide(page)).toBe(slide)
  }
  const view = page.locator('.slide.active').getByRole('link', { name: 'View our products' })
  await expect(page.locator('.slide.active')).toHaveCSS('transition-duration', '0s')
  await expect(page.locator('.slide.active')).toHaveCSS('opacity', '1')
  await view.focus()
  await page.clock.runFor(6000)
  await expect(view).toBeFocused()
  expect(await activeSlide(page)).toBe(3)
})

test('the pictures do not rotate while the pointer is over them', async ({ page }) => {
  test.skip(isPhone(page), 'the rotating pictures are not shown on a phone')
  await pausedClock(page)
  await page.goto('/')
  await page.locator('.home__imageContainer').hover()
  await page.clock.runFor(6000)
  expect(await activeSlide(page)).toBe(1)
  await page.locator('footer').hover()
  await page.clock.runFor(5100)
  await expect.poll(() => activeSlide(page)).toBe(2)
})

test('at desktop width Full name and Email sit side by side in two equal columns', async ({ page }) => {
  test.skip(isPhone(page), 'a desktop layout')
  await page.goto('/contact')
  const [name, email] = await Promise.all([contactForm(page).getByLabel('Full name').boundingBox(), contactForm(page).getByLabel('Email').boundingBox()])
  if (name === null || email === null) throw new Error('Full name or Email is missing')
  expect(Math.abs(name.y - email.y)).toBeLessThan(2)
  expect(Math.abs(name.width - email.width)).toBeLessThan(2)
  expect(email.x).toBeGreaterThan(name.x + name.width)
})

test('the pictures stop rotating after an arrow is pressed, and never rotate with reduced motion', async ({ page }) => {
  test.skip(isPhone(page), 'the picture arrows are not shown on a phone')
  await pausedClock(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Next picture' }).click()
  await page.locator('body').evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur() })
  await page.clock.runFor(16_000)
  expect(await activeSlide(page)).toBe(2)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.clock.runFor(16_000)
  expect(await activeSlide(page)).toBe(1)
})

for (const width of [800, 1024, MENU_BREAKPOINT - 1]) {
  test(`at ${String(width)}px the header shows the phone menu with every item in its group and no side scroll`, async ({ page }) => {
    test.skip(isPhone(page), 'a tablet width, checked once from the desktop project')
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/about')
    await page.waitForLoadState('networkidle')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    expect(await page.locator('header').evaluate((header) => Array.from(header.querySelectorAll('*'), (e) => e.getBoundingClientRect()).filter((box) => box.width > 0 && (box.left < 0 || box.right > window.innerWidth)).length)).toBe(0)
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden()
    if (width === 800) {
      expect(await page.locator('.header__logo').evaluate((logo) => logo instanceof HTMLImageElement ? logo.offsetHeight : 0)).toBe(50)
    }
    await page.getByRole('button', { name: 'Menu' }).click()
    const items = page.getByRole('navigation', { name: 'Menu' }).getByRole('link')
    await expect(items).toHaveText(menuLinks)
    for (const group of ['Products', 'Work with us', 'About']) await expect(page.getByRole('navigation', { name: 'Menu' }).getByRole('group', { name: group })).toBeVisible()
    for (const item of await items.all()) {
      const box = await item.boundingBox()
      expect(box === null ? false : box.x >= 0 && box.x + box.width <= width).toBe(true)
    }
  })
}

for (const width of [MENU_BREAKPOINT, 1280, 1440, 1920]) {
  test(`at ${String(width)}px the header shows its five items on one line, and a dropdown opens inside the page`, async ({ page }) => {
    test.skip(isPhone(page), 'a desktop width, checked once from the desktop project')
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/about')
    await page.waitForLoadState('networkidle')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden()
    const nav = page.getByRole('navigation', { name: 'Main' })
    const items = nav.locator(':scope > a, :scope > .header__group > button')
    await expect(items).toHaveText(['Home', 'Products', 'Work with us', 'About', 'Get In Touch'])
    const boxes = await items.evaluateAll((all) => all.map((item) => { const box = item.getBoundingClientRect(); return { left: box.left, right: box.right, top: box.top, height: box.height } }))
    expect(boxes.every((box) => box.left >= 0 && box.right <= width)).toBe(true)
    expect(new Set(boxes.slice(0, 4).map((box) => Math.round(box.top))).size).toBe(1)
    expect(boxes.slice(0, 4).every((box) => box.height < 44)).toBe(true)
    await nav.getByRole('button', { name: 'About' }).click()
    const dropdown = nav.locator('.header__dropdown')
    await expect(dropdown.getByRole('link')).toHaveText(['About Us', 'Blog'])
    const drop = await dropdown.boundingBox()
    expect(drop === null ? false : drop.x >= 0 && drop.x + drop.width <= width).toBe(true)
    await page.mouse.click(5, 800)
    await expect(dropdown).toHaveCount(0)
  })
}

test('the phone menu leaves its toggle usable and closes with Escape or a tap outside', async ({ page }) => {
  test.skip(!isPhone(page), 'phone menu')
  await page.goto('/')
  const menu = page.getByRole('button', { name: 'Menu', exact: true })
  await menu.click()
  await expect(menu).toHaveAttribute('aria-expanded', 'true')
  expect(await menu.evaluate((element) => {
    const box = element.getBoundingClientRect()
    return element.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2))
  })).toBe(true)
  await page.keyboard.press('Escape')
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await expect(menu).toBeFocused()
  await menu.click()
  expect(await page.evaluate(() => document.elementFromPoint(5, 500)?.closest('#header-menu') === null)).toBe(true)
  await page.mouse.click(5, 500)
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
})

test('cereal pages show their own introduction', async ({ page }) => {
  await page.goto('/product/oats')
  await expect(page.locator('.oats__headerContentText')).toHaveText('A breakfast cereal made with oats, nuts, seeds and dried fruits.')
  await page.goto('/product/grain')
  await expect(page.locator('.grain__headerContentText')).toHaveText('A cereal made with a blend of grains, nuts and green banana.')
})

test('legacy page text stays still and reduced motion removes picture transitions', async ({ page }) => {
  for (const path of ['/', '/about', ...products.map((product) => product.path)]) {
    await page.goto(path)
    expect(await page.locator('main h1, main h2, main h3, main p, .card__description, .whyCard__description, .productsScrollerCard__description').evaluateAll((elements) => elements.filter((element) => element.closest('[data-aos]') !== null).map((element) => element.textContent))).toEqual([])
    await page.emulateMedia({ reducedMotion: 'reduce' })
    expect(await page.locator('main [data-aos]').evaluateAll((elements) => elements.filter((element) => {
      const style = getComputedStyle(element)
      return style.transitionDuration !== '0s' || style.animationName !== 'none' || style.opacity !== '1' || style.transform !== 'none'
    }).map((element) => element.getAttribute('class')))).toEqual([])
  }
})

test('on a phone, product pages keep every product card inside the screen and show the Contact Us button (owner, 15 December 2026)', async ({ page }) => {
  test.skip(!isPhone(page), 'on desktop the products row scrolls sideways')
  for (const product of products) {
    await page.goto(product.path)
    const width = await page.evaluate(() => document.documentElement.clientWidth)
    const cards = page.locator('.productsSroller__content .productsScrollerCard')
    await expect(cards).toHaveCount(4)
    for (const box of await cards.evaluateAll((all) => all.map((card) => card.getBoundingClientRect()).map(({ left, right }) => ({ left, right })))) {
      expect(box.left).toBeGreaterThanOrEqual(0)
      expect(box.right).toBeLessThanOrEqual(width)
    }
    const contact = page.locator('.contact .contact__button')
    await contact.scrollIntoViewIfNeeded()
    await expect(contact).toBeVisible()
    expect(await contact.evaluate((link) => getComputedStyle(link).opacity)).toBe('1')
    await expect(contact).not.toHaveAttribute('data-aos', /.*/)
  }
})
