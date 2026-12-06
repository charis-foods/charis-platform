import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import type { Locator, Page } from '@playwright/test'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { sql } from '../../auth/local'
import { db } from '../framework/db'
import { expect, test } from '../framework/fixtures'
import { expectNoSideScroll } from '../framework/layout'
import { outletsDb } from '../framework/outlets'
import { step } from '../framework/step'
import { smDb } from '../framework/supermarkets'

const unique = (words: string): string => `${words} ${randomUUID().slice(0, 8)}`
const openPanel = async (page: Page, name: string): Promise<Locator> => {
  const found = page.locator('main details, main section.next-step', { has: page.locator('summary, h3', { hasText: new RegExp(`^(Next step: )?${name}$`) }) })
  await expect(async () => {
    await expect(found).toHaveCount(1)
    if (await found.evaluate((el) => el.tagName === 'DETAILS' && !el.hasAttribute('open'))) await found.locator('summary').click({ timeout: 2000 })
    await expect(found.locator('.form').first()).toBeVisible({ timeout: 2000 })
  }).toPass({ timeout: 20_000 })
  return found
}
const pdfText = async (bytes: Buffer): Promise<string> => {
  const document = await getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise
  const pages: string[] = []
  for (let n = 1; n <= document.numPages; n += 1) pages.push((await (await document.getPage(n)).getTextContent()).items.map((item) => ('str' in item ? item.str : '')).join(' '))
  return pages.join(' ').replace(/\s+/g, ' ')
}

test('the LPO number on an order, the Charis TIN in Settings, and a receipt only for a paid order', async ({ admin }) => {
  test.setTimeout(180_000)
  db.keepSettings()
  const [account, shopName] = [unique('E2E Docs Supermarket'), unique('E2E Docs Shop')]
  const syrup = smDb.setPrices()
  const town = outletsDb.town('Rivers', unique('Docstown'))
  smDb.forget(account)
  const shop = smDb.shop(town, shopName)
  const phone = `080${String(Math.floor(10000000 + Math.random() * 89999999))}`
  const lpo = unique('LPO/E2E').replace(' ', '-')
  const tin = `TIN-${randomUUID().slice(0, 8)}`
  const reference = unique('FT-DOCS').replace(' ', '-')
  await admin.as()

  await step('A TIN with no letter or number is refused with a clear message', async () => {
    await admin.settings.open('general')
    await admin.field('Charis TIN (optional)').fill('-')
    await admin.settings.save.click()
    await expect(admin.text('Enter the TIN with letters or numbers, up to 40 characters.', true)).toBeVisible()
  })

  await step('Save the Charis TIN in Settings', async () => {
    await admin.settings.open('general')
    await admin.field('Charis TIN (optional)').fill(tin)
    await admin.settings.save.click()
    await expect(admin.text('Saved.', true)).toBeVisible()
    await admin.settings.open('history')
    await expect(admin.page.getByRole('row').filter({ hasText: `Charis TIN: ${tin}` }).first()).toBeVisible()
  })

  await step('Create an account, a branch and an order with an LPO number', async () => {
    await admin.goto('/supermarkets/accounts/new')
    await admin.field('Business name').fill(account)
    await admin.field('Billing contact').fill('Mr Obi')
    await admin.field('Phone', true).fill(phone)
    await admin.field('Billing address').fill('5 Trans Amadi')
    await admin.field('State').selectOption('Rivers')
    await admin.button('Save and add branches').click()
    await expect(admin.title).toHaveText(account)
    await admin.page.locator('summary', { hasText: '+ Add branch' }).click()
    await admin.field('Shop', true).selectOption(shop)
    await admin.button('Add branch', true).click()
    await expect(admin.text('Branch added.')).toBeVisible()
    await admin.goto('/supermarkets/orders/new')
    await admin.field('Account', true).selectOption(sql(`select id from public.sm_accounts where name = '${account}'`))
    await admin.field('Branch', true).selectOption(shop)
    await admin.field('Product and size').selectOption(syrup)
    await admin.field('Quantity').fill('1')
    await admin.field("Supermarket's order number (LPO)").fill('x'.repeat(61))
    await expect(admin.text('No more than 60 characters.')).toBeVisible()
    await admin.field("Supermarket's order number (LPO)").fill(` ${lpo} `)
    await admin.field('Delivery charge (Charis\'s cost, not on the invoice)').fill('0')
    await admin.confirm('Save and issue invoice', 'Yes, issue the invoice')
    await expect(admin.page).toHaveURL(/\/supermarkets\/orders\/[0-9a-f-]{36}$/)
    await expect(admin.text(`LPO number: ${lpo}`)).toBeVisible()
  })
  const order = smDb.order(account)
  const invoiceNumber = sql(`select invoice_number from public.sm_orders where id = '${order}'`)
  const total = Number(sql(`select total_kobo from public.sm_invoices where order_id = '${order}' and superseded_at is null`))

  await step('The order list shows the LPO number and finds the order by it', async () => {
    await admin.goto(`/supermarkets/orders?tab=all&q=${encodeURIComponent(lpo)}`)
    const row = admin.main.getByRole('link').filter({ hasText: invoiceNumber })
    await expect(row).toHaveCount(1)
    await expect(row).toContainText(`LPO ${lpo}`)
    await expectNoSideScroll(admin.page)
  })

  await step('No receipt is offered while the order is unpaid', async () => {
    await admin.goto(`/supermarkets/orders/${order}`)
    await expect(admin.text(`LPO number: ${lpo}`)).toBeVisible()
    await expect(admin.page.getByRole('button', { name: 'Download receipt', exact: true })).toHaveCount(0)
  })

  await step('Record the full payment, then download the receipt', async () => {
    const pay = await openPanel(admin.page, 'Record payment')
    await pay.getByLabel('Amount', { exact: true }).fill(String(total / 100))
    await pay.getByLabel('Bank reference').fill(reference)
    await pay.getByLabel('I checked the bank and this money has arrived').check()
    await pay.getByRole('button', { name: 'Record payment', exact: true }).click()
    await expect(admin.text('Payment recorded.')).toBeVisible()
    const button = admin.page.getByRole('button', { name: 'Download receipt', exact: true })
    await expect(button).toBeVisible()
    const download = admin.page.waitForEvent('download')
    await button.click()
    const file = await download
    expect(file.suggestedFilename()).toBe(`Receipt-${invoiceNumber}.pdf`)
    const text = await pdfText(readFileSync(await file.path()))
    for (const part of ['RECEIPT', `Receipt for ${invoiceNumber}`, 'Paid in full', `LPO number ${lpo}`, `TIN: ${tin}`, reference, 'Bank transfer', account]) expect(text).toContain(part)
    expect(text).toMatch(/Total paid ₦[\d,]+\.\d{2}/)
    await expectNoSideScroll(admin.page)
  })

  await step('After the LPO number changes, the receipt waits for an updated invoice copy', async () => {
    const panel = await openPanel(admin.page, 'Change LPO number')
    await panel.getByLabel("Supermarket's order number (LPO)").fill(`${lpo}-B`)
    await panel.getByRole('button', { name: 'Save LPO number', exact: true }).click()
    await expect(admin.text('LPO number saved.')).toBeVisible()
    await expect(admin.text(`LPO number: ${lpo}-B`)).toBeVisible()
    await expect(admin.page.getByRole('button', { name: 'Download receipt', exact: true })).toHaveCount(0)
    await expect(admin.text('Issue an updated copy first: the LPO number changed since this invoice was issued.')).toBeVisible()
    const copy = await openPanel(admin.page, 'Issue updated copy')
    await copy.getByLabel('Reason (staff only)').fill('New LPO number')
    await admin.confirm('Issue updated copy', 'Yes, issue it')
    await expect(admin.text('Updated copy issued.')).toBeVisible()
    await expect(admin.page.getByRole('button', { name: 'Download receipt', exact: true })).toBeVisible()
  })
})
