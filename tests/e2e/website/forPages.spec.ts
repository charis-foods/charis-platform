import type { Page } from '@playwright/test'
import { expect, test } from '../framework/fixtures'
import { expectHeadless, isPhone } from '../framework/layout'

const portal = 'https://distributors.foodsfromcharis.com'

const expectNoSideScroll = async (page: Page): Promise<void> => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => innerWidth))
  expect(await page.evaluate(() => Array.from(document.body.querySelectorAll('*:not(#slider):not(#slider *)')).filter((e) => Math.round(e.getBoundingClientRect().right) > innerWidth).map((e) => `${e.tagName.toLowerCase()}.${Array.from(e.classList).join('.')} ${String(Math.round(e.getBoundingClientRect().right))}`))).toEqual([])
}

const animated = (page: Page): Promise<string[]> =>
  page.locator('main [data-aos]').evaluateAll((all) => all.map((element) => {
    const name = element.classList.item(0) ?? element.tagName
    return element.matches('a.about__button, a.contact__button') ? `${name}: ${element.textContent.trim()}` : name
  }))

const pages = {
  '/distributors': {
    title: 'Become a Charis distributor | Charis Foods',
    h1: 'Become a Charis distributor',
    h2: ['Two ways to earn with Charis', 'How it works', 'Earn by introducing supermarkets', 'Who can apply', 'Questions', 'Ready to start?'],
    animated: [
      'about__button: Distributor sign in',
      'forPage__topPhoto',
      'forPage__iconCircle',
      'forPage__or',
      'forPage__iconCircle',
      'forPage__num', 'forPage__num', 'forPage__num', 'forPage__num', 'forPage__num', 'forPage__num',
      'forPage__formula',
      'contact__button: Become a distributor',
    ],
  },
  '/supermarkets': {
    title: 'Stock Charis Foods in your store | Charis Foods',
    h1: 'Stock Charis Foods in your store',
    h2: ['Our products', 'How supplying works', 'Already sold near you', 'Interested? Tell us about your store.'],
    animated: [
      'about__button: Contact us about stocking Charis',
      'forPage__topPhoto',
      ...Array.from({ length: 5 }, () => ['productsScrollerCard__imageMobile', 'productsScrollerCard__image']).flat(),
      'forPage__soldPicture',
      'about__button: Find shops on Where To Buy',
      'contact__button: Contact us about stocking Charis',
    ],
  },
} as const

for (const [path, expected] of Object.entries(pages)) {
  test(`${path} has its title, one h1, headings in order and only the agreed items animating`, async ({ page }) => {
    await expectHeadless(page)
    await page.goto(path)
    await expect(page).toHaveTitle(expected.title)
    await expect(page.locator('h1')).toHaveText([expected.h1])
    await expect(page.locator('main h2')).toHaveText([...expected.h2])
    const levels = await page.locator('main').locator('h1, h2, h3, h4, h5, h6').evaluateAll((all) => all.map((h) => Number(h.tagName.slice(1))))
    expect(levels[0]).toBe(1)
    expect(levels.every((level, i) => i === 0 || level <= (levels[i - 1] ?? 1) + 1)).toBe(true)
    expect(await animated(page)).toEqual([...expected.animated])
    const header = await page.locator('.header').boundingBox()
    const top = await page.locator('.forPage__topText').boundingBox()
    const photo = await page.locator('.forPage__ring').boundingBox()
    expect(top?.y).toBeGreaterThanOrEqual((header?.y ?? 0) + (header?.height ?? 0))
    expect(photo?.y).toBeGreaterThanOrEqual((header?.y ?? 0) + (header?.height ?? 0))
    expect(await page.locator('main [data-aos]').evaluateAll((all) => all.filter((element) => !element.matches('.forPage__formula') && element.querySelector('h1, h2, h3, h4, h5, h6, p') !== null).length)).toBe(0)
    expect(await page.locator('main').locator('h1, h2, h3, h4, h5, h6, p').evaluateAll((all) => all.filter((element) => element.hasAttribute('data-aos')).length)).toBe(0)
    await expect(page.locator('.forPage__top img')).toHaveCount(1)
    expect(await page.locator('.forPage__top').evaluate((top) => getComputedStyle(top).backgroundColor)).toBe('rgba(0, 0, 0, 0)')
    const text = await page.locator('main').innerText()
    expect(text).not.toMatch(/₦|naira/i)
    expect(text).not.toMatch(/\d[\d,.]*\s*(cartons?|packs?)\b/i)
    expect(text).not.toMatch(/[–—]/)
    await page.waitForLoadState('networkidle')
    await expectNoSideScroll(page)
    const small = await page.locator('main a, main button').evaluateAll((all) => all.filter((element) => {
      const box = element.getBoundingClientRect()
      return box.width > 0 && box.height < 44
    }).map((element) => element.textContent.trim()))
    expect(small).toEqual([])
  })

  test(`${path} shows everything with nothing moving when reduced motion is asked for`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(path)
    const hidden = await page.locator('main [data-aos]').evaluateAll((all) => all.filter((element) => {
      const style = getComputedStyle(element)
      return style.opacity !== '1' || style.transform !== 'none' || style.transitionDuration.split(',').some((part) => part.trim() !== '0s')
    }).length)
    expect(hidden).toBe(0)
  })

  for (const width of [768]) {
    test(`${path} has no side scroll at ${String(width)}px`, async ({ page }) => {
      test.skip(isPhone(page), 'a tablet width, checked once from the desktop project')
      await page.setViewportSize({ width, height: 900 })
      await page.goto(path)
      await page.waitForLoadState('networkidle')
      await expectNoSideScroll(page)
      const top = await page.locator('.forPage__top').evaluate((section) => getComputedStyle(section).flexDirection)
      expect(top).toBe('column-reverse')
    })
  }
}

test('the For distributors page has every section, its buttons and the agreed links', async ({ page }) => {
  await page.goto('/distributors')
  const main = page.locator('main')
  await expect(main.getByText('Buy Charis Foods in bulk at distributor prices and resell in your area, or earn by bringing Charis to supermarkets. Do either, or both.')).toBeVisible()
  await expect(main.getByRole('link', { name: 'Become a distributor' })).toHaveCount(2)
  for (const link of await main.getByRole('link', { name: 'Become a distributor' }).all()) await expect(link).toHaveAttribute('href', `${portal}/register`)
  await expect(main.getByRole('link', { name: 'Distributor sign in' })).toHaveAttribute('href', `${portal}/sign-in`)
  await expect(main.getByRole('link', { name: 'Call or message Charis' })).toHaveAttribute('href', '/contact')
  await expect(main.getByRole('heading', { level: 3 })).toHaveText(['Buy in bulk and resell', 'Bring Charis to supermarkets', 'Apply online', 'We review it', 'Order in your account', 'Pay by bank transfer', 'We deliver', 'Resell'])
  await expect(main.getByText('Do one, or do both. It\'s up to you.')).toBeVisible()
  await expect(main.getByText('The supermarket pays more than you would. You keep the difference on every item.')).toBeVisible()
  await expect(main.getByText(/[×−=]/)).toHaveCount(0)
  await expect(main.getByText('Anyone can become a Charis distributor. Apply, and once Charis approves you, all you need to do is order and pay, or introduce us to a supermarket.')).toBeVisible()
  await expect(main.getByRole('link', { name: 'Read more' })).toHaveCount(2)
  await expect(main.locator('[data-bottom-cta]')).toHaveCount(4)
  await expect(main.getByRole('heading', { name: 'Questions', exact: true })).toBeVisible()
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.distributorsPage') ?? document.body).getPropertyValue('--charis-brown').trim())).toBe('#4d4637')
  const sides = await page.locator('.forPage__ways').evaluate((ways) => getComputedStyle(ways).flexDirection)
  expect(sides).toBe(isPhone(page) ? 'column' : 'row')
})

test('the For supermarkets page has every section and every Contact button opens the Supermarket form', async ({ page }) => {
  await page.goto('/supermarkets')
  const main = page.locator('main')
  await expect(main.getByText('Wholesome breakfast and family foods from Charis Foods.')).toBeVisible()
  await expect(main.getByRole('heading', { level: 3 })).toHaveText(['Tell us about your store', 'We call you', 'We deliver', 'You pay'])
  for (const [name, href] of [['Premium Date Fruit Syrup', '/product/syrup'], ['Multi Grain Cereal', '/product/grain'], ['Multi Grain Whole Meal', '/product/meal'], ['Oats Cereal Mix', '/product/oats'], ['Dates Seed Tea', '/product/date']] as const) {
    await expect(main.getByRole('link', { name: new RegExp(name) })).toHaveAttribute('href', href)
  }
  await expect(main.getByRole('link', { name: 'Find shops on Where To Buy' })).toHaveAttribute('href', '/where')
  const contacts = main.getByRole('link', { name: 'Contact us about stocking Charis' })
  await expect(contacts).toHaveCount(2)
  for (const index of [0, 1]) {
    await expect(contacts.nth(index)).toHaveAttribute('href', '/contact?type=supermarket')
  }
  await contacts.nth(1).click()
  await expect(page).toHaveURL(/\/contact\?type=supermarket$/)
  await expect(page.getByRole('radio', { name: 'Supermarket' })).toBeChecked()
  await page.goto('/supermarkets')
  await expect(page.locator('main [data-bottom-cta]')).toHaveCount(3)
  if (!isPhone(page)) expect(await page.locator('#slider').evaluate((row) => row.scrollWidth > row.clientWidth && getComputedStyle(row).overflowX !== 'visible')).toBe(true)
})

test('on phones the closing blocks leave room under their button', async ({ page }) => {
  test.skip(!isPhone(page), 'a phone layout')
  for (const path of ['/distributors', '/supermarkets']) {
    await page.goto(path)
    const room = await page.locator('.forPage__closing').evaluate((block) => {
      const button = block.querySelector('a')
      return button === null ? 0 : block.getBoundingClientRect().bottom - button.getBoundingClientRect().bottom
    })
    expect(room).toBeGreaterThanOrEqual(96)
  }
})

test('the Contact page links new visitors to the For distributors page', async ({ page }) => {
  await page.goto('/contact')
  const line = page.getByRole('link', { name: 'Read about becoming a distributor' })
  await expect(line).toHaveAttribute('href', '/distributors')
  await expect(page.getByText('New to Charis?')).toBeVisible()
  await line.click()
  await expect(page).toHaveURL(/\/distributors$/)
  await expect(page.locator('h1')).toHaveText('Become a Charis distributor')
})
