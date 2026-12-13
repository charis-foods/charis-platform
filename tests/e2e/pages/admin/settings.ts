import { type Locator, type Page } from '@playwright/test'
import { type Screen, screen } from '../../components/screen'
import { step } from '../../framework/step'
import { adminUrl } from '../../framework/urls'

export type Section = 'general' | 'products' | 'prices' | 'zones' | 'places' | 'bank' | 'admins' | 'history'

export type Settings = Screen & Readonly<{
  open: (section: Section) => Promise<void>
  save: Locator
  panel: (title: string) => Locator
  product: (name: string) => Locator
  variant: (product: Locator, label: string) => Locator
  zone: (name: string) => Locator
  price: (product: string, size: string) => Locator
  bankAccount: (bank: string, name: string, number: string) => Promise<void>
}>

export const settings = (page: Page): Settings => {
  const base = screen(page)
  return {
    ...base,
    open: (section) => step(`Open ${section} settings`, async () => { await page.goto(`${adminUrl}/settings/${section}`) }),
    save: base.button('Save', true),
    panel: (title) => page.locator('.work-panel').filter({ has: page.getByRole('heading', { name: title }) }),
    product: (name) => page.locator('details').filter({ hasText: name }),
    variant: (product, label) => product.locator('fieldset.variant').filter({ has: page.locator('legend', { hasText: new RegExp(`^${label}$`) }) }),
    zone: (name) => page.getByRole('row').filter({ has: page.getByRole('cell', { name, exact: true }) }),
    price: (product, size) => page.getByRole('region', { name: 'Prices table' }).getByRole('row').filter({ has: page.getByRole('rowheader', { name: new RegExp(`^${product}, ${size}`) }) }),
    bankAccount: (bank, name, number) => step(`Save the bank account ${bank}, ${name}, ${number}`, async () => {
      await base.field('Bank', true).fill(bank)
      await base.field('Account name').fill(name)
      await base.field('Account number').fill(number)
      await base.button('Save account').click()
    }),
  }
}
