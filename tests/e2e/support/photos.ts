import { expect, type Locator, type Page } from '@playwright/test'
import { sql } from '../../auth/local'
import { newDistributor } from '../../auth/orders'
import { remember } from './test'
import { distributorIn } from './world'

export const portal = 'http://localhost:4173'

export const loaded = (photo: Locator): Promise<boolean> => photo.evaluate((e) => e instanceof HTMLImageElement && e.complete && e.naturalWidth > 0)

export const shows = async (box: Locator, file: RegExp): Promise<void> => {
  const photo = box.locator('img')
  await expect(photo).toHaveAttribute('src', file)
  await expect.poll(() => loaded(photo)).toBe(true)
  expect(await photo.evaluate((e) => getComputedStyle(e).objectFit)).toBe('contain')
  const inside = await photo.boundingBox()
  const frame = await box.boundingBox()
  if (inside === null || frame === null) throw new Error('the photo is not shown')
  expect(inside.width).toBeGreaterThan(20)
  expect(inside.height).toBeGreaterThan(20)
  expect(inside.x).toBeGreaterThanOrEqual(frame.x)
  expect(inside.x + inside.width).toBeLessThanOrEqual(frame.x + frame.width)
  expect(inside.y).toBeGreaterThanOrEqual(frame.y)
  expect(inside.y + inside.height).toBeLessThanOrEqual(frame.y + frame.height)
}

export const card = (page: Page, name: string): Locator => page.getByRole('list', { name: 'Products' }).getByRole('listitem').filter({ has: page.getByRole('heading', { name, exact: true }) }).locator('.photo')

export const buyer = async (page: Page): Promise<string> => {
  const who = await newDistributor(remember)
  await distributorIn(page, who.email, who.password)
  return who.distributorId
}

export const add = (distributor: string, variant: string, qty: number): void => { sql(`insert into public.carts (distributor_id) values ('${distributor}') on conflict do nothing; insert into public.cart_items (cart_id, variant_id, qty) select id, '${variant}', ${String(qty)} from public.carts where distributor_id = '${distributor}'`) }
