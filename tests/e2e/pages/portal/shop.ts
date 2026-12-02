import { expect, type Locator, type Page } from '@playwright/test'
import { type Screen, screen } from '../../components/screen'
import { syrup } from '../../framework/data'
import { step } from '../../framework/step'
import { portalUrl } from '../../framework/urls'

export type Products = Screen & Readonly<{
  open: () => Promise<void>
  addButton: (item?: string) => Locator
  add: (item?: string) => Promise<void>
  search: (text: string) => Promise<void>
  list: Locator
  photo: (name: string) => Locator
  variant: (label: string) => Locator
}>

export const products = (page: Page): Products => {
  const base = screen(page)
  const addButton = (item = syrup): Locator => base.button(`Add ${item} to cart`)
  const list = page.getByRole('list', { name: 'Products' })
  return {
    ...base,
    open: () => step('Open the products', async () => { await page.goto(`${portalUrl}/products`) }),
    addButton,
    add: (item = syrup) => step(`Add ${item} to the cart`, async () => {
      await addButton(item).click()
      await expect(base.text('Added to your cart.')).toBeVisible()
    }),
    search: (text) => step(`Search the products for "${text}"`, async () => { await base.field('Search products').fill(text) }),
    list,
    photo: (name) => list.getByRole('listitem').filter({ has: page.getByRole('heading', { name, exact: true }) }).locator('.photo'),
    variant: (label) => page.locator('.variant').filter({ hasText: label }).first(),
  }
}

export type Cart = Screen & Readonly<{
  open: () => Promise<void>
  quantity: (item?: string) => Locator
  more: (item?: string) => Locator
  fewer: (item?: string) => Locator
  remove: (item?: string) => Locator
  place: Locator
  lines: Locator
  summary: Locator
  placeOrder: () => Promise<string>
}>

export const cart = (page: Page): Cart => {
  const base = screen(page)
  const place = base.button('Place order')
  return {
    ...base,
    open: () => step('Open the cart', async () => { await page.goto(`${portalUrl}/cart`) }),
    quantity: (item = syrup) => base.field(`Quantity of ${item}`),
    more: (item = syrup) => base.button(`More ${item}`),
    fewer: (item = syrup) => base.button(`Fewer ${item}`),
    remove: (item = syrup) => base.button(`Remove ${item}`),
    place,
    lines: page.getByRole('list', { name: 'Cart' }),
    summary: page.locator('.cart-summary'),
    placeOrder: () => step('Place the order', async () => {
      await place.click()
      await base.expectTitle(/^Invoice CHR-INV-/)
      return new URL(page.url()).pathname.split('/')[2] ?? ''
    }),
  }
}
