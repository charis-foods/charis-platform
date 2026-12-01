import { type Browser, expect, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { sql } from '../../auth/local'
import { type Distributor, newDistributor } from '../../auth/orders'
import { remember } from './test'
import { confirmWith, credit, distributorIn, heading, report } from './world'

export const portal = 'http://localhost:4173'

export const admin = 'http://localhost:4174'

export const second = async (browser: Browser, page: Page): Promise<Page> => {
  const context = await browser.newContext({ viewport: page.viewportSize(), acceptDownloads: true })
  return context.newPage()
}

export const addAndPlace = async (page: Page): Promise<string> => {
  await page.goto(`${portal}/products`)
  await page.getByRole('button', { name: 'Add Premium Date Fruit Syrup, TEST 500 ml to cart' }).click()
  await expect(page.getByText('Added to your cart.')).toBeVisible()
  await page.goto(`${portal}/cart`)
  await page.getByRole('button', { name: 'Place order' }).click()
  await heading(page, /^Invoice CHR-INV-/)
  return new URL(page.url()).pathname.split('/')[2] ?? ''
}

export const ready = async (page: Page): Promise<void> => { await expect(page.getByRole('button', { name: 'Download invoice (PDF)' })).toBeVisible({ timeout: 30_000 }) }

export const buyer = async (page: Page): Promise<Distributor> => {
  const who = await newDistributor(remember)
  await distributorIn(page, who.email, who.password)
  return who
}

export const placed = async (page: Page): Promise<Readonly<{ who: Distributor; id: string }>> => {
  const who = await buyer(page)
  const id = await addAndPlace(page)
  await ready(page)
  return { who, id }
}

export const pay = async (page: Page, id: string, amount = '102,500'): Promise<void> => {
  await page.goto(`${portal}/orders/${id}/pay`)
  await report(page, amount)
  await expect(page).toHaveURL(`${portal}/orders/${id}`)
}

export const review = async (page: Page, id: string): Promise<void> => { await page.goto(`${admin}/orders/${id}/review`); await heading(page, /^Review payment/) }

export const accept = async (page: Page, id: string): Promise<void> => {
  await review(page, id)
  await credit(page, randomUUID(), '102500')
  await page.getByRole('button', { name: 'Record payment', exact: true }).last().click()
  await expect(page.getByText('Saved. Payment confirmed.')).toBeVisible()
}

export const two = async (page: Page, title: string, yes: string, message = 'Message to you', reason = 'Reason for staff'): Promise<void> => {
  await page.getByText(title, { exact: true }).first().click()
  await page.locator('details[open]').getByLabel('Message to distributor (they will see this)').fill(message)
  await page.locator('details[open]').getByLabel('Reason (admin only)').fill(reason)
  await confirmWith(page, title, yes)
}

export const startCart = async (page: Page): Promise<Distributor> => {
  const who = await buyer(page)
  await page.goto(`${portal}/products`)
  await page.getByRole('button', { name: 'Add Premium Date Fruit Syrup, TEST 500 ml to cart' }).click()
  await expect(page.getByText('Added to your cart.')).toBeVisible()
  await page.goto(`${portal}/cart`)
  return who
}

export const orderCount = (who: Distributor): string => sql(`select count(*) from public.orders where distributor_id = '${who.distributorId}'`)
