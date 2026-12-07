import { expect, type Locator, type Page } from '@playwright/test'
import { local } from '../../auth/local'

export const isPhone = (page: Page): boolean => (page.viewportSize()?.width ?? 0) < 650

export const watchRequests = (page: Page): string[] => {
  const outside: string[] = []
  page.on('request', (request) => {
    const url = request.url()
    if (!/^(http:\/\/localhost:417[34]\/|data:)/.test(url) && !url.startsWith(`${local.apiUrl}/`)) outside.push(url)
  })
  return outside
}

export const watchProblems = (page: Page): string[] => {
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => { if (['error', 'warning'].includes(message.type())) problems.push(message.text()) })
  page.on('response', (response) => { if (response.status() >= 400) problems.push(`${String(response.status())} ${response.url()}`) })
  return problems
}

export const expectHeadless = async (page: Page): Promise<void> => {
  expect(page.context().browser()?.version()).toBeTruthy()
  expect(await page.evaluate(() => navigator.userAgent)).toContain('Headless')
}

export const expectNoSideScroll = async (page: Page): Promise<void> => {
  expect(await page.evaluate(() => [document.documentElement.scrollWidth, ...Array.from(document.body.querySelectorAll('*:not(.table-box *)'), (e) => Math.round(e.getBoundingClientRect().right))].filter((right) => right > innerWidth))).toEqual([])
}

export const expectNunito = async (page: Page): Promise<void> => {
  expect(await page.evaluate(async () => {
    const shown = new Set<string>()
    for (const weight of ['400', '600', '700', '900']) for (const letter of ['A', '₦']) for (const face of await document.fonts.load(`${weight} 16px Nunito`, letter)) shown.add(`${letter} ${face.weight} ${face.status}`)
    return [...shown].sort()
  })).toEqual(['A 400 loaded', 'A 600 loaded', 'A 700 loaded', 'A 900 loaded', '₦ 400 loaded', '₦ 600 loaded', '₦ 700 loaded', '₦ 900 loaded'])
  expect(await page.evaluate(() => [...new Set(Array.from(document.querySelectorAll('body, body *:not(script):not(.blog-body)'), (e) => getComputedStyle(e).fontFamily.split(',')[0]))])).toEqual(['Nunito'])
}

export const style = (page: Page, selector: string, property: string): Promise<string> =>
  page.locator(selector).first().evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property)

export const lowContrast = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    type Colour = readonly [number, number, number, number]
    const parse = (text: string): Colour => {
      const [r = 0, g = 0, b = 0, a = 1] = (text.match(/[\d.]+/g) ?? []).map(Number)
      return [r, g, b, a]
    }
    const mix = (top: number, under: number, alpha: number): number => top * alpha + under * (1 - alpha)
    const over = (top: Colour, under: Colour): Colour => [mix(top[0], under[0], top[3]), mix(top[1], under[1], top[3]), mix(top[2], under[2], top[3]), 1]
    const light = (c: Colour): number => {
      const [r = 0, g = 0, b = 0] = c.slice(0, 3).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const behind = (element: Element | null): Colour => {
      if (element === null) return [255, 255, 255, 1]
      const own = parse(getComputedStyle(element).backgroundColor)
      return own[3] === 1 ? own : over(own, behind(element.parentElement))
    }
    return Array.from(document.body.querySelectorAll('*')).flatMap((element) => {
      const text = Array.from(element.childNodes).filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent).join('').trim()
      if (text === '' || element.tagName === 'SCRIPT' || !element.checkVisibility()) return []
      const back = behind(element)
      const [high, low] = [light(over(parse(getComputedStyle(element).color), back)), light(back)].sort((a, b) => b - a)
      const ratio = ((high ?? 0) + 0.05) / ((low ?? 0) + 0.05)
      return ratio < 4.5 ? [`${text}: ${ratio.toFixed(2)}`] : []
    })
  })

export const tabStops = async (page: Page): Promise<readonly Readonly<{ name: string; outline: string; colour: string }>[]> => {
  const stops: { name: string; outline: string; colour: string }[] = []
  await page.locator('body').evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur() })
  for (let i = 0; i < 40; i += 1) {
    await page.keyboard.press('Tab')
    const stop = await page.evaluate(() => {
      const e = document.activeElement
      if (e === null || e === document.body) return null
      const s = getComputedStyle(e)
      const name = e.getAttribute('aria-label') ?? (e.textContent.trim() || (e.querySelector('img')?.alt ?? ''))
      return { name, outline: `${s.outlineStyle} ${s.outlineWidth}`, colour: s.outlineColor }
    })
    if (stop === null) break
    stops.push(stop)
  }
  return stops
}

export const smallTargets = (page: Page): Promise<string[]> =>
  page.locator('button:visible, .button:visible, .header-link:visible, .bar-link:visible, .menu a:visible, .header-brand:visible, .bar-brand:visible').evaluateAll((elements) =>
    elements.filter((e) => e.isConnected && e.getBoundingClientRect().height < 44).map((e) => `${e.textContent} ${String(e.getBoundingClientRect().height)}`))

export const checkMenu = async (page: Page, names: readonly string[], nav: string): Promise<void> => {
  const menu = page.getByRole('navigation', { name: `${nav} menu` })
  const button = page.getByRole('button', { name: 'Open menu' })
  await expect(menu).toHaveCount(0)
  await button.focus()
  await page.keyboard.press('Enter')
  const close = page.getByRole('button', { name: 'Close menu' })
  await expect(close).toHaveAttribute('aria-expanded', 'true')
  await expect(menu.locator('a, button')).toHaveText([...names])
  expect(await close.getAttribute('aria-controls')).toBe(await menu.getAttribute('id'))
  expect(await smallTargets(page)).toEqual([])
  expect(await lowContrast(page)).toEqual([])
  await expectNoSideScroll(page)
  await page.keyboard.press('Tab')
  await expect(menu.getByRole('link').first()).toBeFocused()
  expect(await style(page, '.menu a:focus', 'outline-style')).toBe('solid')
  await page.keyboard.press('Escape')
  await expect(menu).toHaveCount(0)
  await expect(button).toBeFocused()
  await expect(button).toHaveAttribute('aria-expanded', 'false')
  await button.click()
  await menu.getByRole('link').last().click()
  await expect(menu).toHaveCount(0)
}

export const fits = async (page: Page): Promise<void> => {
  await expectNoSideScroll(page)
  expect(await lowContrast(page)).toEqual([])
  expect(await smallTargets(page)).toEqual([])
}

export const badgesInside = async (page: Page): Promise<void> => {
  expect(await page.locator('.badge-status:visible').evaluateAll((badges) => badges.flatMap((b) => {
    const box = b.closest('.work-panel, .card')
    return box !== null && b.getBoundingClientRect().right > box.getBoundingClientRect().right - 10 ? [b.textContent] : []
  }))).toEqual([])
}

export type Box = Readonly<{ x: number; y: number; width: number; height: number }>

export const box = async (item: Locator): Promise<Box> => {
  const found = await item.boundingBox()
  if (found === null) throw new Error('not shown')
  return found
}

export const beside = async (page: Page, left: Locator, right: Locator): Promise<void> => {
  const [a, b] = [await box(left), await box(right)]
  if (isPhone(page)) expect(b.y).toBeGreaterThanOrEqual(a.y + a.height)
  else expect(b.x).toBeGreaterThanOrEqual(a.x + a.width)
}

export const photoLoaded = (photo: Locator): Promise<boolean> => photo.evaluate((e) => e instanceof HTMLImageElement && e.complete && e.naturalWidth > 0)

export const expectPhoto = async (frame: Locator, file: RegExp): Promise<void> => {
  const photo = frame.locator('img')
  await expect(photo).toHaveAttribute('src', file)
  await expect.poll(() => photoLoaded(photo)).toBe(true)
  expect(await photo.evaluate((e) => getComputedStyle(e).objectFit)).toBe('contain')
  const [inside, outside] = [await box(photo), await box(frame)]
  expect(inside.width).toBeGreaterThan(20)
  expect(inside.height).toBeGreaterThan(20)
  expect(inside.x).toBeGreaterThanOrEqual(outside.x)
  expect(inside.x + inside.width).toBeLessThanOrEqual(outside.x + outside.width)
  expect(inside.y).toBeGreaterThanOrEqual(outside.y)
  expect(inside.y + inside.height).toBeLessThanOrEqual(outside.y + outside.height)
}
