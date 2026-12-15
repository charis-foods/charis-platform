import { expect, test } from '../framework/fixtures'
import { checkMenu, expectHeadless, expectNoSideScroll, expectNunito, isPhone, lowContrast, smallTargets, style, tabStops, watchProblems, watchRequests } from '../framework/layout'

const pages = [
  { path: '/sign-in', title: 'Sign in', heading: 'Welcome back', background: 'rgba(255, 246, 214, 0.3)' },
  { path: '/register', title: 'Become a distributor', heading: 'Become a Charis distributor', background: 'rgba(255, 246, 214, 0.3)' },
  { path: '/terms', title: 'Terms and privacy', heading: 'Distributor terms and privacy notice', background: 'rgba(0, 0, 0, 0)' },
  { path: '/reset-password', title: 'Reset your password', heading: 'Reset your password', background: 'rgba(255, 246, 214, 0.3)' },
  { path: '/nowhere', title: 'Page not found', heading: 'Page not found', background: 'rgba(0, 0, 0, 0)' },
] as const

test('the browser is headless', async ({ page }) => {
  await page.goto('/nowhere')
  await expectHeadless(page)
})

for (const { path, title, heading, background } of pages) {
  test(`${path} opens, fits, and loads only its own files`, async ({ page }) => {
    const [outside, problems] = [watchRequests(page), watchProblems(page)]
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading)
    await expect(page).toHaveTitle(`${title} | Charis distributor portal`)
    await expectNunito(page)
    await expectNoSideScroll(page)
    expect(await lowContrast(page)).toEqual([])
    expect(await smallTargets(page)).toEqual([])
    expect(await style(page, 'main', 'background-color')).toBe(background)
    expect(await style(page, 'body', 'background-color')).toBe('rgb(255, 255, 255)')
    expect(await page.locator('img').evaluateAll((images) => images.filter((i) => !(i instanceof HTMLImageElement) || i.naturalWidth === 0).length)).toBe(0)
    expect(outside).toEqual([])
    expect(problems).toEqual([])
  })
}

test('the Terms page uses the Phase 4 page top, type and spacing', async ({ page }) => {
  await page.goto('/terms')
  const phone = isPhone(page)
  expect(await style(page, 'main h1', 'font-size')).toBe(phone ? '40px' : '64px')
  expect(await style(page, 'main h1', 'font-weight')).toBe('900')
  expect(await style(page, 'main .terms-lead', 'font-size')).toBe('18px')
  expect(await style(page, 'main h2', 'font-size')).toBe(phone ? '30px' : '40px')
  expect(await page.locator('main .terms-section').evaluateAll((all) => all.map((s) => getComputedStyle(s).marginTop))).toEqual(phone ? ['140px', '140px'] : ['200px', '220px'])
  expect(await style(page, 'main', 'padding-bottom')).toBe('180px')
  expect(await page.locator('main .card').count()).toBe(0)
  await expectNoSideScroll(page)
})

test('every link goes where DESIGN.md says, and there are no others', async ({ page }) => {
  await page.goto('/nowhere')
  const links = await page.locator('a').evaluateAll((all) => all.map((a) => [a.getAttribute('aria-label') ?? (a.textContent.trim() || 'logo'), a.getAttribute('href')]))
  expect(links).toEqual([
    ['Home', 'https://foodsfromcharis.com/'], ['Our Products', 'https://foodsfromcharis.com/#products'], ['About Us', 'https://foodsfromcharis.com/about'], ['Where To Buy', 'https://foodsfromcharis.com/where'],
    ['Distributor portal', '/'], ['Sign in', '/sign-in'], ['Become a distributor', '/register'],
    ['Premium Date Fruit Syrup', 'https://foodsfromcharis.com/product/syrup'], ['Multi Grain Cereal', 'https://foodsfromcharis.com/product/grain'], ['Multi Grain Whole Meal', 'https://foodsfromcharis.com/product/meal'],
    ['Oats Cereal Mix', 'https://foodsfromcharis.com/product/oats'], ['Dates Seed Tea', 'https://foodsfromcharis.com/product/date'],
    ['About Us', 'https://foodsfromcharis.com/about'], ['Where To Buy', 'https://foodsfromcharis.com/where'], ['Distributors', 'https://foodsfromcharis.com/distributors'], ['Supermarkets', 'https://foodsfromcharis.com/supermarkets'],
    ['Become a distributor', '/register'], ['Distributor sign in', '/sign-in'], ['Contact Us', 'https://foodsfromcharis.com/contact'], ['Terms and privacy', '/terms'],
  ])
  await expect(page.locator('body')).not.toContainText(/Blog|Social|©|reserved|Designed by/)
  await expect(page.locator('.strip')).toHaveText('HomeOur ProductsAbout UsWhere To Buy')
})

test('the values match DESIGN.md', async ({ page }) => {
  await page.goto('/sign-in')
  const phone = isPhone(page)
  const expected: readonly (readonly [string, string, string])[] = [
    ['body', 'color', 'rgb(45, 45, 45)'], ['body', 'font-size', '16px'],
    ['.strip', 'background-color', 'rgb(248, 248, 248)'], ['.strip-links a', 'color', 'rgb(105, 102, 102)'], ['.strip-links a', 'font-size', '14px'],
    ['.header-logo', 'height', phone ? '48px' : '70px'], ['.header-bar', 'padding', phone ? '12px 20px' : '20px 144px 14px'],
    ['.header-badge', 'background-color', 'rgba(255, 211, 54, 0.176)'], ['.header-badge', 'color', 'rgb(77, 70, 55)'], ['.header-badge', 'font-size', '14px'], ['.header-badge', 'font-weight', '700'],
    ['h1', 'font-weight', '900'], ['h1', 'font-size', phone ? '34px' : '64px'],
    ['main', 'padding', phone ? '48px 20px 120px' : '48px 144px 120px'],
    ['.footer', 'background-color', 'rgb(248, 248, 248)'], ['.footer-logo', 'width', '150px'], ['.footer-name', 'font-size', '32px'], ['.footer-name', 'font-weight', '700'], ['.footer a', 'font-size', '16px'],
  ]
  for (const [selector, property, value] of expected) expect([selector, property, await style(page, selector, property)]).toEqual([selector, property, value])
  expect(await page.locator('.footer').evaluate((e) => e.getBoundingClientRect().height < innerHeight)).toBe(true)
})

test('the current page is marked, and hovering shows yellow', async ({ page }) => {
  test.skip(isPhone(page), 'the links are in the menu')
  await page.goto('/sign-in')
  const link = page.getByRole('navigation', { name: 'Account' }).getByRole('link', { name: 'Sign in' })
  await expect(link).toHaveAttribute('aria-current', 'page')
  await expect(link).toHaveCSS('border-bottom', '3px solid rgb(77, 70, 55)')
  await page.goto('/nowhere')
  await expect(link).not.toHaveAttribute('aria-current')
  await link.hover()
  await expect(link).toHaveCSS('border-bottom', '3px solid rgb(255, 211, 54)')
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeHidden()
  const button = page.getByRole('navigation', { name: 'Account' }).getByRole('link', { name: 'Become a distributor' })
  for (const [property, value] of [['background-color', 'rgb(77, 70, 55)'], ['color', 'rgb(255, 255, 255)'], ['border-radius', '15px'], ['font-weight', '600'], ['padding', '10px 16px']] as const) await expect(button).toHaveCSS(property, value)
  await button.click()
  await expect(page).toHaveURL('/register')
  await page.goBack()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found')
})

test('the phone menu works by keyboard', async ({ page }) => {
  test.skip(!isPhone(page), 'the menu is for phones')
  await page.goto('/nowhere')
  await expect(page.getByRole('navigation', { name: 'Account' })).toBeHidden()
  await checkMenu(page, ['Sign in', 'Become a distributor'], 'Account')
  await expect(page).toHaveURL('/register')
})

test('every stop by keyboard is named and shows a brown ring', async ({ page }) => {
  await page.goto('/nowhere')
  const stops = await tabStops(page)
  expect(stops).toHaveLength(isPhone(page) ? 16 : 17)
  for (const stop of stops) expect(stop).toEqual({ name: expect.stringMatching(/\w/), outline: 'solid 2px', colour: 'rgb(77, 70, 55)' })
})

for (const width of [320, 649, 650, 768, 1024, 1920]) {
  test(`nothing spills over at ${String(width)} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/nowhere')
    await expectNoSideScroll(page)
    await expect(page.locator('.menu-button')).toBeVisible({ visible: width < 650 })
  })
}

test('the shared pieces for sign-up look right', async ({ page }) => {
  await page.goto('/nowhere')
  await page.locator('main').evaluate((main) => {
    main.innerHTML = `<button class="button" disabled>Off</button><button class="button button-secondary">Second</button><button class="button button-destructive">Remove</button>
      <div class="card">Card</div><div class="field"><label for="a">Name</label><input id="a"><span class="field-help">Help</span></div>
      <div class="field"><label for="b">Bad</label><input id="b" aria-invalid="true"><span class="field-error">Wrong</span></div>
      ${['neutral', 'success', 'error', 'waiting'].map((n) => `<div class="panel panel-${n}">Panel ${n}</div>`).join('')}`
  })
  const expected: readonly (readonly [string, string, string])[] = [
    ['.button:disabled', 'background-color', 'rgb(248, 248, 248)'], ['.button:disabled', 'color', 'rgb(105, 102, 102)'],
    ['.button-secondary', 'color', 'rgb(77, 70, 55)'], ['.button-secondary', 'border', '1px solid rgb(77, 70, 55)'], ['.button-destructive', 'border', '1px solid rgb(198, 40, 40)'],
    ['.card', 'border-radius', isPhone(page) ? '20px' : '40px'], ['.card', 'box-shadow', 'rgba(212, 212, 212, 0.69) 0px 10px 30px 5px'],
    ['#a', 'border', '1px solid rgb(105, 102, 102)'], ['#a', 'border-radius', '15px'], ['#a', 'font-size', '16px'], ['#a', 'min-height', '48px'], ['#b', 'border', '2px solid rgb(198, 40, 40)'],
    ['.field label', 'font-size', '14px'], ['.field label', 'font-weight', '700'], ['.field-error', 'color', 'rgb(198, 40, 40)'], ['.field-error', 'font-weight', '700'],
    ['.panel-neutral', 'background-color', 'rgb(248, 248, 248)'], ['.panel-success', 'background-color', 'rgb(233, 244, 234)'], ['.panel-error', 'background-color', 'rgb(253, 236, 236)'], ['.panel-waiting', 'border-color', 'rgb(201, 159, 10)'],
  ]
  for (const [selector, property, value] of expected) expect([selector, property, await style(page, selector, property)]).toEqual([selector, property, value])
  expect(await lowContrast(page)).toEqual([])
  expect(await smallTargets(page)).toEqual([])
  await expectNoSideScroll(page)
})

test('nothing spills over at 320 wide in a wider font, before Nunito has loaded', async ({ page }) => {
  await page.route(/\.woff2?(\?|$)/, (route) => route.abort())
  await page.setViewportSize({ width: 320, height: 900 })
  await page.goto('/nowhere')
  await page.addStyleTag({ content: '* { font-family: Verdana, "DejaVu Sans", sans-serif !important; }' })
  await expectNoSideScroll(page)
})
