import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import type { Locator, Page } from '@playwright/test'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { sql } from '../../auth/local'
import { expect, test } from '../framework/fixtures'
import { outletsDb } from '../framework/outlets'
import { step } from '../framework/step'
import { smDb } from '../framework/supermarkets'
import { saveOutletPage } from '../pages/admin/billing'

// Owner, 29 December 2026: a new supermarket with only the details staff have (name, town, street address; no shop phone,
// no billing contact, no billing phone, no billing email) takes an order, and its invoice PDF is made and reads correctly.
// Before this, the shop was greyed out in Branch and Save and issue invoice did nothing, with no message.

const unique = (words: string): string => `${words} ${randomUUID().slice(0, 8)}`
const downloadButton = (page: Page): Locator => page.getByRole('button', { name: 'Download PDF', exact: true })
const waitForPdf = async (page: Page): Promise<void> => {
  await expect(async () => {
    await page.reload()
    const retry = page.getByRole('button', { name: 'Retry', exact: true })
    if (await retry.isVisible()) await retry.click()
    await expect(downloadButton(page)).toBeVisible({ timeout: 5000 })
  }).toPass({ timeout: 90_000 })
}
const saved = async (page: Page, click: () => Promise<void>): Promise<Buffer> => {
  const download = page.waitForEvent('download')
  await click()
  return readFileSync(await (await download).path())
}
const pdfText = async (bytes: Buffer): Promise<string> => {
  const document = await getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise
  const pages: string[] = []
  for (let n = 1; n <= document.numPages; n += 1) pages.push((await (await document.getPage(n)).getTextContent()).items.map((item) => ('str' in item ? item.str : '')).join(' '))
  return pages.join(' ').replace(/\s+/g, ' ')
}

test('a new supermarket with no phone and no billing contact takes an order with no delivery charge typed, and its invoice PDF works', async ({ admin }) => {
  test.setTimeout(180_000)
  const [account, shopName] = [unique('E2E No Phone Cash and Carry'), unique('E2E No Phone Shop')]
  const syrup = smDb.setPrices()
  const town = outletsDb.town('Rivers', unique('Nophonetown'))
  smDb.forget(account)
  const shop = outletsDb.outlet(town, shopName, 'published')
  expect(sql(`select coalesce(phone_e164, 'none') from public.outlets where id = '${shop}'`)).toBe('none')
  await admin.as()

  await step('The shop starts buying from Charis with no billing contact, phone or email', async () => {
    await admin.goto(`/outlets/${shop}`)
    await admin.field('This shop buys from Charis').check()
    await admin.field('It is a new supermarket and pays its own invoices').check()
    await admin.field('Name on invoices').fill(account)
    await expect(admin.field('Billing contact (optional)')).toHaveValue('')
    await expect(admin.field('Billing phone (optional)')).toHaveValue('')
    await expect(admin.field('Billing email (optional)')).toHaveValue('')
    await admin.field('Billing address').fill('Behind Pabod Brewery, Oginigba')
    await admin.field('Billing state').selectOption('Rivers')
    await saveOutletPage(admin)
    await expect(admin.text('Saved. This shop now buys from Charis.')).toBeVisible()
    // A success message goes away by itself after 8 seconds, so the next save's message is clearly new.
    await expect(admin.text('Saved. This shop now buys from Charis.')).toBeHidden({ timeout: 12_000 })
  })
  const accountId = sql(`select id from public.sm_accounts where name = '${account}'`)
  expect(sql(`select coalesce(contact_name, 'none') || ' ' || coalesce(phone_e164, 'none') from public.sm_accounts where id = '${accountId}'`)).toBe('none none')

  await step('Pressing Save and issue invoice with nothing chosen says what is missing', async () => {
    await admin.goto('/supermarkets/orders/new')
    await admin.button('Save and issue invoice').click()
    await expect(admin.page.getByRole('alert').filter({ hasText: 'Not saved yet. Fix the fields marked in red above, then press Save and issue invoice again.' })).toBeVisible()
    await expect(admin.text('Choose an account.')).toBeVisible()
    expect(sql(`select count(*) from public.sm_orders where account_id = '${accountId}'`)).toBe('0')
  })

  await step('The shop with no phone can be chosen as the branch, and the order is saved with its invoice', async () => {
    await admin.field('Account', true).selectOption(accountId)
    await admin.button('Save and issue invoice').click()
    await expect(admin.text('Choose a branch.')).toBeVisible()
    const option = admin.field('Branch', true).locator(`option[value="${shop}"]`)
    await expect(option).toBeEnabled()
    await expect(option).not.toContainText('needs')
    await admin.field('Branch', true).selectOption(shop)
    await admin.field('Product and size').selectOption(syrup)
    await admin.field('Quantity').fill('3')
    await admin.field("Supermarket's order number (LPO)").fill('LPO-77')
  })

  await step('Leaving the page and coming back keeps the unsaved order', async () => {
    await admin.goto('/supermarkets/orders')
    await admin.goto('/supermarkets/orders/new')
    await expect(admin.text(/^Your unsaved order from .+ is back\./)).toBeVisible()
    await expect(admin.field('Account', true)).toHaveValue(accountId)
    await expect(admin.field('Branch', true)).toHaveValue(shop)
    await expect(admin.field('Product and size')).toHaveValue(syrup)
    await expect(admin.field('Quantity')).toHaveValue('3')
    await expect(admin.field("Supermarket's order number (LPO)")).toHaveValue('LPO-77')
    await admin.page.reload()
    await expect(admin.field('Quantity')).toHaveValue('3')
  })

  await step('The kept order is saved with its invoice and no delivery charge typed', async () => {
    await expect(admin.field('Delivery charge (₦)')).toHaveValue('')
    await admin.confirm('Save and issue invoice', 'Yes, issue the invoice')
    await expect(admin.page).toHaveURL(/\/supermarkets\/orders\/[0-9a-f-]{36}$/)
  })
  const order = smDb.order(account)

  await step('After the invoice is issued, a new order starts empty; Start again clears a half-typed one', async () => {
    await admin.goto('/supermarkets/orders/new')
    await expect(admin.field('Account', true)).toHaveValue('')
    await expect(admin.field('Quantity')).toHaveValue('')
    await admin.field('Quantity').fill('5')
    await admin.page.reload()
    await expect(admin.field('Quantity')).toHaveValue('5')
    await admin.button('Start again', true).click()
    await expect(admin.field('Quantity')).toHaveValue('')
    await admin.page.reload()
    await expect(admin.field('Quantity')).toHaveValue('')
  })

  await step('An empty tab says where the order is', async () => {
    await admin.goto(`/supermarkets/orders?tab=unpaid&q=${encodeURIComponent(account)}`)
    await expect(admin.text('No orders here. Other orders are in To deliver (1).')).toBeVisible()
    await admin.button('To deliver (1)', true).click()
    await expect(admin.main.getByText(account).filter({ visible: true }).first()).toBeVisible()
    await admin.goto(`/supermarkets/orders/${order}`)
  })
  const invoiceNumber = sql(`select invoice_number from public.sm_orders where id = '${order}'`)
  expect(sql(`select count(*) from public.sm_invoices where order_id = '${order}'`)).toBe('1')
  expect(sql(`select delivery_charge_kobo || ' ' || distributor_part_kobo || ' ' || coalesce(lpo_number, '') from public.sm_orders where id = '${order}'`)).toBe('0 0 LPO-77')

  await step('The invoice PDF is made and reads correctly without a contact or phone', async () => {
    await waitForPdf(admin.page)
    const text = await pdfText(await saved(admin.page, () => downloadButton(admin.page).click()))
    for (const part of ['INVOICE', invoiceNumber, 'Bill to', account, 'Behind Pabod Brewery, Oginigba', shopName, 'Deliver to', '1 Test Road']) expect(text).toContain(part)
    expect(text).not.toMatch(/\bnull\b|\bundefined\b|\+234/)
  })
})
