import { expect, type Locator, type Page } from '@playwright/test'
import { sql } from '../../auth/local'
import { type Distributor, newDistributor, placeOrder } from '../../auth/orders'
import { isPhone } from './checks'
import { remember } from './test'
import { distributorIn } from './world'

export const portal = 'http://localhost:4173'

export type Box = Readonly<{ x: number; y: number; width: number; height: number }>

export const box = async (item: Locator): Promise<Box> => {
  const found = await item.boundingBox()
  if (found === null) throw new Error('not shown')
  return found
}

export const buyer = async (page: Page): Promise<Distributor> => {
  const who = await newDistributor(remember)
  await distributorIn(page, who.email, who.password)
  return who
}

export const ordered = async (page: Page): Promise<Readonly<{ who: Distributor; id: string; number: string; dealer: string }>> => {
  const who = await buyer(page)
  const id = await placeOrder(who)
  await expect.poll(() => sql(`select pdf_status from public.invoices where order_id = '${id}'`), { timeout: 30_000 }).toBe('ready')
  return { who, id, number: sql(`select invoice_number from public.orders where id = '${id}'`), dealer: sql(`select dealer_ref from public.distributors where email = '${who.email}'`) }
}

export const beside = async (page: Page, left: Locator, right: Locator): Promise<void> => {
  const [a, b] = [await box(left), await box(right)]
  if (isPhone(page)) expect(b.y).toBeGreaterThanOrEqual(a.y + a.height)
  else expect(b.x).toBeGreaterThanOrEqual(a.x + a.width)
}
