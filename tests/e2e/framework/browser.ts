import { type Page } from '@playwright/test'

export const storedKeys = (page: Page): Promise<readonly string[]> => page.evaluate(() => [...Object.keys(localStorage).map((k) => `local ${k}`), ...Object.keys(sessionStorage).map((k) => `session ${k}`)].sort())

export const holdRequests = async (page: Page, url: string, ms: number): Promise<void> => {
  await page.route(url, async (route) => { await new Promise((resolve) => setTimeout(resolve, ms)); await route.continue() })
}

export const loseReply = async (page: Page, url: string, times?: number): Promise<void> => {
  await page.route(url, async (route) => { await route.fetch(); await route.abort() }, times === undefined ? undefined : { times })
}

export const cutOff = async (page: Page, url: string): Promise<void> => { await page.route(url, (route) => route.abort()) }
