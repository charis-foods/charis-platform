import { expect, type Page } from '@playwright/test'
import { sql } from '../../auth/local'
import { newDistributor, placeOrder } from '../../auth/orders'
import { remember } from './test'
import { distributorIn } from './world'

export const portal = 'http://localhost:4173'

export const admin = 'http://localhost:4174'

export const badgesInside = async (page: Page): Promise<void> => {
  expect(await page.locator('.badge-status:visible').evaluateAll((badges) => badges.flatMap((b) => {
    const box = b.closest('.work-panel, .card')
    return box !== null && b.getBoundingClientRect().right > box.getBoundingClientRect().right - 10 ? [b.textContent] : []
  }))).toEqual([])
}

export const placed = async (page: Page): Promise<string> => {
  const who = await newDistributor(remember)
  const id = await placeOrder(who)
  await distributorIn(page, who.email, who.password)
  await expect.poll(() => sql(`select pdf_status from public.invoices where order_id = '${id}'`), { timeout: 30_000 }).toBe('ready')
  return id
}
