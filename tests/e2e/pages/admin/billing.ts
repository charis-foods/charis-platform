import { expect } from '@playwright/test'
import { type AdminApp } from './app'

// The outlet page has one Save for everything on it, billing included (owner, 31 December 2026).
export const saveOutletPage = async (admin: AdminApp): Promise<void> => {
  await admin.page.getByRole('button', { name: /^(Save changes|Save draft)$/ }).first().click()
}

export type Billing = Readonly<{ name: string; contact?: string; phone?: string; address?: string; state?: string }>

export const billShop = async (admin: AdminApp, shop: string, details: Billing): Promise<void> => {
  await admin.goto(`/outlets/${shop}`)
  await admin.field('This shop buys from Charis').check()
  await admin.field('It is a new supermarket and pays its own invoices').check()
  await admin.field('Name on invoices').fill(details.name)
  await admin.field('Billing contact').fill(details.contact ?? 'Mr Obi')
  if (details.phone !== undefined) await admin.field('Billing phone').fill(details.phone)
  if (details.address !== undefined) await admin.field('Billing address').fill(details.address)
  if (details.state !== undefined) await admin.field('Billing state').selectOption(details.state)
  await saveOutletPage(admin)
  await expect(admin.text('Saved. This shop now buys from Charis.')).toBeVisible()
}

export const billToHeadOffice = async (admin: AdminApp, shop: string, account: string): Promise<void> => {
  await admin.goto(`/outlets/${shop}`)
  await admin.field('This shop buys from Charis').check()
  await admin.field(/^Add it as a branch of a supermarket/).check()
  await admin.field('Supermarket it belongs to').selectOption(account)
  await saveOutletPage(admin)
  await expect(admin.text('Saved. This shop now buys from Charis.')).toBeVisible()
}

export const earnsFor = async (admin: AdminApp, account: string, shopName: string, distributorId: string): Promise<void> => {
  await admin.goto(`/supermarkets/accounts/${account}`)
  await admin.button(`Change who earns on ${shopName}`, true).click()
  const row = admin.main.locator('section.sm-action-panel', { has: admin.page.getByRole('heading', { name: 'Change', exact: true }) }).filter({ visible: true })
  await row.getByLabel('Earns on orders').selectOption(distributorId)
  await row.getByLabel('Reason').fill('Supplies this shop')
  await row.getByRole('button', { name: 'Change link' }).click()
  await admin.page.getByRole('button', { name: 'Yes, change it' }).click()
  await expect(admin.text('Link changed.')).toBeVisible()
}
