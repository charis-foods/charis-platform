import { type Page } from '@playwright/test'
import { expect, test } from '../framework/fixtures'
import { checkMenu, expectHeadless, expectNoSideScroll, expectNunito, isPhone, lowContrast, smallTargets, style, tabStops, watchProblems, watchRequests } from '../framework/layout'
import { adminApp } from '../pages/admin/app'

const enter = (page: Page): Promise<void> => adminApp(page).as()

const names = ['Queues', 'Orders', 'Applications', 'Distributors', 'Products', 'Outlets', 'Website answers', 'Help answers', 'Blog', 'Supermarkets', 'Business records', 'Notifications', 'Settings'] as const
const pages = [['/', 'Queues', 'Queues'], ['/orders', 'Orders', 'Orders'], ['/applications', 'Applications', 'Distributor applications'], ['/distributors', 'Distributors', 'Distributors'], ['/products', 'Products', 'Products'], ['/outlets', 'Outlets', 'Outlets'], ['/website-answers', 'Website answers', 'Website answers'], ['/help-answers', 'Help answers', 'Help answers'], ['/blog', 'Blog posts', 'Blog posts'], ['/supermarkets/orders', 'Supermarkets', 'Supermarket orders'], ['/records', 'Monthly report', 'Monthly report'], ['/notifications', 'Notifications', 'Notifications'], ['/settings', 'Settings', 'Settings'], ['/outlets/new', 'Add outlet', 'Add outlet'], ['/outlets/towns', 'Towns', 'Towns'], ['/outlets/types', 'Outlet types', 'Outlet types'], ['/website-answers/new', 'Add answer', 'Add answer'], ['/website-answers/unanswered', 'Questions with no answer', 'Questions with no answer'], ['/help-answers/questions', 'Help answers', 'Help answers'], ['/help-answers/new', 'Add answer', 'Add answer'], ['/blog/new', 'New post', 'New post'], ['/blog/profile', 'My blog profile', 'My blog profile'], ['/products/new', 'Add a product', 'Add a product'], ['/products/history', 'Price history', 'Price history'], ['/nowhere', 'Page not found', 'Page not found']] as const

test('the browser is headless', async ({ page }) => {
  await page.goto('/')
  await expectHeadless(page)
})

for (const [path, title, heading] of pages) {
  test(`${path} opens, fits, and loads only its own files`, async ({ page }) => {
    const [outside, problems] = [watchRequests(page), watchProblems(page)]
    await enter(page)
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading)
    await page.waitForLoadState('networkidle')
    await expect(page).toHaveTitle(`${title} | Charis staff admin`)
    await expect(page.getByText("CHARIS STAFF AREA: distributors can't see this")).toBeVisible()
    await expectNunito(page)
    await expectNoSideScroll(page)
    expect(await lowContrast(page)).toEqual([])
    expect(await smallTargets(page)).toEqual([])
    expect(outside).toEqual([])
    expect(problems).toEqual([])
  })
}

test('the values match DESIGN.md, and there is no footer', async ({ page }) => {
  await enter(page)
  const phone = isPhone(page)
  const expected: readonly (readonly [string, string, string])[] = [
    ['.staff-strip', 'background-color', 'rgb(255, 211, 54)'], ['.staff-strip', 'color', 'rgb(45, 45, 45)'], ['.staff-strip', 'font-size', '14px'], ['.staff-strip', 'font-weight', '700'],
    ['.bar', 'background-color', 'rgb(77, 70, 55)'], ['.bar', 'padding', phone ? '14px 20px' : '14px 86.3906px'], ['.bar-logo', 'height', '48px'], ['.bar-tile', 'background-color', 'rgb(255, 255, 255)'], ['.bar-tile', 'border-radius', '15px'],
    ['.bar-badge', 'background-color', 'rgb(255, 211, 54)'], ['.app', 'background-color', 'rgb(248, 248, 248)'], ['h1', 'font-size', '34px'], ['h1', 'font-weight', '900'],
    ['main', 'padding', phone ? '28px 20px 120px' : '28px 86.3906px 120px'], ['.work-panel', 'border-radius', '20px'], ['.work-panel', 'border', '1px solid rgb(220, 220, 220)'], ['.work-panel', 'background-color', 'rgb(255, 255, 255)'], ['.work-panel', 'box-shadow', 'none'],
  ]
  for (const [selector, property, value] of expected) expect([selector, property, await style(page, selector, property)]).toEqual([selector, property, value])
  await expect(page.locator('footer')).toHaveCount(0)
})

test('the bar links work and mark the current page', async ({ page }) => {
  test.skip(isPhone(page), 'the links are in the menu')
  await enter(page)
  const nav = page.getByRole('navigation', { name: 'Admin', exact: true })
  await expect(nav.getByRole('link')).toHaveText([...names])
  for (const [index, name] of names.entries()) {
    const path = pages[index]?.[0] ?? '/'
    await nav.getByRole('link', { name }).click()
    await expect(page).toHaveURL(path === '/settings' ? '/settings/general' : path)
    await page.mouse.move(0, 600)
    await expect(nav.locator('[aria-current="page"]')).toHaveText([name])
    await expect(nav.locator('[aria-current="page"]')).toHaveCSS('border-bottom', '3px solid rgb(255, 211, 54)')
    await expect(nav.locator('[aria-current="page"]')).toHaveCSS('color', 'rgb(255, 255, 255)')
  }
})

test('the phone menu works by keyboard', async ({ page }) => {
  test.skip(!isPhone(page), 'the menu is for phones')
  await enter(page)
  await expect(page.getByRole('navigation', { name: 'Admin', exact: true })).toBeHidden()
  await checkMenu(page, [...names, 'Sign out'], 'Admin')
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible()
})

test('every stop by keyboard is named and shows a white ring on brown', async ({ page }) => {
  await enter(page)
  await page.reload()
  await page.waitForLoadState('networkidle')
  const stops = (await tabStops(page)).filter(({ name }) => ['Charis Foods home', 'Open menu', ...names].some((n) => name.startsWith(n) || name === 'Staff admin'))
  expect(stops.length).toBeGreaterThanOrEqual(isPhone(page) ? 2 : 7)
  for (const stop of stops.slice(0, isPhone(page) ? 2 : 7)) expect(stop).toEqual({ name: expect.stringMatching(/\w/), outline: 'solid 2px', colour: 'rgb(255, 255, 255)' })
})

for (const width of [320, 649, 650, 768, 1024, 1920]) {
  test(`nothing spills over at ${String(width)} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await enter(page)
    await expectNoSideScroll(page)
    await expect(page.locator('.menu-button')).toBeVisible({ visible: width < 650 })
  })
}
