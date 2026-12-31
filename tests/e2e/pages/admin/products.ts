import { type Locator, type Page } from '@playwright/test'
import { type Screen, screen } from '../../components/screen'
import { step } from '../../framework/step'
import { adminUrl } from '../../framework/urls'

// Products › a product's page (Part P, DESIGN §P2): one block per size, one Save product.
export type Products = Screen & Readonly<{
  open: () => Promise<void>
  openProduct: (name: string) => Promise<void>
  history: () => Promise<void>
  row: (name: string) => Locator
  size: (name: string | RegExp) => Locator
  save: Locator
  confirm: Locator
}>

export const products = (page: Page): Products => {
  const base = screen(page)
  return {
    ...base,
    open: () => step('Open Products', async () => { await page.goto(`${adminUrl}/products`) }),
    openProduct: (name) => step(`Open the product ${name}`, async () => {
      await page.goto(`${adminUrl}/products`)
      await page.getByRole('region', { name: 'Products table' }).getByRole('link', { name, exact: true }).click()
    }),
    history: () => step('Open Price history', async () => { await page.goto(`${adminUrl}/products/history`) }),
    row: (name) => page.getByRole('region', { name: 'Products table' }).getByRole('row').filter({ has: page.getByRole('rowheader').getByRole('link', { name, exact: true }) }),
    size: (name) => page.locator('fieldset.size-block').filter({ has: page.getByRole('heading', { level: 3, name: typeof name === 'string' ? new RegExp(`^${name}$`) : name }) }),
    save: page.getByRole('button', { name: 'Save product', exact: true }),
    confirm: page.locator('.confirm-prices'),
  }
}
