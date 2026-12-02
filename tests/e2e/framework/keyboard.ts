import { expect, type Locator, type Page } from '@playwright/test'

const ringShown = (page: Page): Promise<boolean> => page.evaluate(() => {
  const shown = (e: Element | null, depth: number): boolean => {
    if (e === null || depth > 2) return false
    const s = getComputedStyle(e)
    return (s.outlineStyle !== 'none' && s.outlineWidth !== '0px') || shown(e.parentElement, depth + 1)
  }
  return shown(document.activeElement, 0)
})

export const fromTop = (page: Page): Promise<void> => page.locator('body').evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur() })

export const tabTo = async (page: Page, target: Locator, limit = 80): Promise<void> => {
  const key = page.context().browser()?.browserType().name() === 'webkit' ? 'Alt+Tab' : 'Tab'
  for (let i = 0; i < limit; i += 1) {
    await page.keyboard.press(key)
    if (await target.evaluate((e) => e === document.activeElement, undefined, { timeout: 5000 })) {
      expect(await ringShown(page)).toBe(true)
      return
    }
  }
  throw new Error(`Tab did not reach ${String(target)} in ${String(limit)} presses`)
}

export const typeInto = async (page: Page, target: Locator, text: string): Promise<void> => {
  await tabTo(page, target)
  await page.keyboard.type(text)
}
