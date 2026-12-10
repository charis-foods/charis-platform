import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import type { Locator, Page } from '@playwright/test'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { sql } from '../../auth/local'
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
const downloadButton = (page: Page): Locator => page.getByRole('button', { name: 'Download PDF', exact: true })
const waitForPdf = async (page: Page): Promise<void> => {
  await expect(async () => {
    await page.reload()
    const retry = page.getByRole('button', { name: 'Retry', exact: true })
    if (await retry.isVisible()) await retry.click()
    await expect(downloadButton(page)).toBeVisible({ timeout: 5000 })
  }).toPass({ timeout: 90_000 })
}

test('a payment makes the invoice copy out of date until staff issue a new one; the PDF, the queue, a lost file and the statement', async ({ admin }) => {
  test.setTimeout(180_000)
  const [account, shopName] = [unique('E2E Copy Supermarket'), unique('E2E Copy Shop')]
  const syrup = smDb.setPrices()
  const town = outletsDb.town('Rivers', unique('Copytown'))
  smDb.forget(account)
  const shop = smDb.shop(town, shopName)
  sql(`update public.outlets set branch_label = 'Ada-George' where id = '${shop}'`)
  const phone = `080${String(Math.floor(10000000 + Math.random() * 89999999))}`
  const reference = unique('FT-COPY').replace(' ', '-')
  await admin.as()

  await step('Create the account, its branch and an order', async () => {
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
    await admin.field('Quantity').fill('10')
    await admin.field('Delivery charge (Charis\'s cost, not on the invoice)').fill('0')
    await admin.confirm('Save and issue invoice', 'Yes, issue the invoice')
    await expect(admin.page).toHaveURL(/\/supermarkets\/orders\/[0-9a-f-]{36}$/)
  })
  const order = smDb.order(account)
  const invoiceNumber = sql(`select invoice_number from public.sm_orders where id = '${order}'`)

  await step('Items 7, 8 and 11: the first copy says "Deliver to", shows phones as on screen and has the new closing line', async () => {
    await waitForPdf(admin.page)
    const text = await pdfText(await saved(admin.page, () => downloadButton(admin.page).click()))
    expect(text).toContain('Unpaid')
    expect(text).toContain('Deliver to')
    expect(text).not.toContain('Delivered to')
    expect(text).toContain(`${phone.slice(0, 4)} ${phone.slice(4, 7)} ${phone.slice(7)}`)
    expect(text).not.toMatch(/\+234|never sends account details by email|may have been replaced/)
    expect(text).toContain('Pay only into the account printed on this invoice.')
  })

  await step('Item 1: after a payment the old copy cannot be downloaded and staff are told to issue a new one', async () => {
    const pay = await openPanel(admin.page, 'Record payment')
    await pay.getByLabel('Amount', { exact: true }).fill('50000')
    await pay.getByLabel('Bank reference').fill(reference)
    await pay.getByLabel('I checked the bank and this money has arrived').check()
    await pay.getByRole('button', { name: 'Record payment', exact: true }).click()
    await pay.getByRole('button', { name: 'Yes, record it', exact: true }).click()
    await expect(admin.text('Payment recorded.')).toBeVisible()
    await expect(admin.text('Issue an updated copy before sending: this one shows ₦0.00 received, and ₦50,000.00 has been received now.')).toBeVisible()
    await expect(downloadButton(admin.page)).toHaveCount(0)
    await expect(admin.page.getByRole('heading', { name: 'Next step: Issue updated copy' })).toBeVisible()
  })

  await step('Item 1: the queue lists the order', async () => {
    await admin.goto('/')
    const queue = admin.page.getByRole('link', { name: /Supermarket invoices needing a new version/ })
    await expect(queue.locator('.tile-count')).not.toHaveText('0')
    await expect(queue).toContainText('Money still owed with old payment or bank details, or an LPO change (paid or not). Update the copy before sending.')
    await expect(queue).not.toContainText('Oldest')
    await admin.goto('/supermarkets/orders?tab=q_new_version')
    await expect(admin.main).toContainText('Fully paid orders are left out unless their LPO number changed')
    await expect(admin.main.getByText(invoiceNumber).first()).toBeVisible()
  })

  await step('Item 10: the updated copy says which version it replaces and what changed', async () => {
    await admin.goto(`/supermarkets/orders/${order}`)
    const copy = await openPanel(admin.page, 'Issue updated copy')
    await copy.getByLabel('Reason (staff only)').fill('Payment received')
    await admin.confirm('Issue updated copy', 'Yes, issue it')
    await expect(admin.text('Updated copy issued.')).toBeVisible()
    await waitForPdf(admin.page)
    const text = await pdfText(await saved(admin.page, () => downloadButton(admin.page).click()))
    for (const part of ['Part paid', 'First issued', 'This version issued', 'This version replaces version 1', 'Do not pay version 1.', 'Received: ₦0.00 to ₦50,000.00', 'If you have paid since then, ask Charis for an updated copy before paying.']) expect(text).toContain(part)
    expect(text).not.toContain('Payment received')
    await admin.goto('/supermarkets/orders?tab=q_new_version')
    await expect(admin.main.getByText('No orders here.').or(admin.main.locator('a.row-link')).first()).toBeVisible()
    await expect(admin.main.getByText(invoiceNumber)).toHaveCount(0)
  })

  await step('S12: a lost PDF file is made again from the saved version, with a reason', async () => {
    await admin.goto(`/supermarkets/orders/${order}`)
    const invoice = sql(`select id from public.sm_invoices where order_id = '${order}' and superseded_at is null`)
    sql(`begin; set local storage.allow_delete_query = 'true'; delete from storage.objects where bucket_id = 'invoices' and name = 'sm/${invoice}.pdf'; commit;`)
    await downloadButton(admin.page).click()
    await expect(admin.text('This PDF file is missing. Use PDF file missing below to make it again.')).toBeVisible()
    const missing = await openPanel(admin.page, 'PDF file missing')
    await missing.getByLabel('Reason (staff only)').fill('Restored from backup')
    await admin.confirm('Make the PDF again', 'Yes, make it again')
    await expect(admin.text('Asked for the PDF to be made again. Try Download PDF in a minute. If Download still fails after a few minutes, press Make the PDF again.')).toBeVisible()
    await expect.poll(() => sql(`select count(*) from storage.objects where bucket_id = 'invoices' and name = 'sm/${invoice}.pdf'`), { timeout: 40_000 }).toBe('1')
    await expect.poll(() => sql(`select count(*) from public.sm_events where order_id = '${order}' and type = 'invoice_pdf_remade'`), { timeout: 20_000 }).toBe('1')
    const text = await pdfText(await saved(admin.page, () => downloadButton(admin.page).click()))
    expect(text).toContain('This version replaces version 1')
  })

  await step('A second order is entered and cancelled', async () => {
    await admin.goto('/supermarkets/orders/new')
    await admin.field('Account', true).selectOption(sql(`select id from public.sm_accounts where name = '${account}'`))
    await admin.field('Branch', true).selectOption(shop)
    await admin.field('Product and size').selectOption(syrup)
    await admin.field('Quantity').fill('2')
    await admin.field('Delivery charge (Charis\'s cost, not on the invoice)').fill('0')
    await admin.confirm('Save and issue invoice', 'Yes, issue the invoice')
    await expect(admin.page).toHaveURL(/\/supermarkets\/orders\/[0-9a-f-]{36}$/)
    const cancel = await openPanel(admin.page, 'Cancel')
    await cancel.getByLabel('Reason (staff only)').fill('Ordered by mistake')
    await admin.confirm('Cancel order', 'Yes, cancel it')
    await expect(admin.text('Order cancelled.')).toBeVisible()
  })

  await step('Item 12: the statement shows references and the branch, says owed in words, hides staff reasons, and can be printed and downloaded', async () => {
    await admin.goto(`/supermarkets/accounts/${sql(`select id from public.sm_accounts where name = '${account}'`)}`)
    await admin.button('Statement', true).click()
    const table = admin.main.getByRole('table')
    await expect(table.locator('td[data-label="Reference"]', { hasText: `Transfer ${reference}` })).toBeVisible()
    await expect(table.locator('td[data-label="Branch"]').first()).toHaveText('Ada-George')
    await expect(table.locator('td[data-label="Invoice"]').first()).toHaveText(invoiceNumber)
    await expect(table.locator('td[data-label="Balance"]')).toHaveText(['₦140,000.00 owed', '₦90,000.00 owed', '₦90,000.00 owed', '₦118,000.00 owed', '₦90,000.00 owed'])
    await expect(table.locator('td[data-label="Charge"]', { hasText: 'Credit ₦28,000.00' })).toBeVisible()
    await expect(table).toContainText('cancelled, nothing owed')
    await expect(table).not.toContainText('-₦')
    await expect(table).not.toContainText('Payment received')
    await expect(table).toContainText(`Invoice ${invoiceNumber} revised (version 2)`)
    await admin.page.evaluate(() => { window.print = () => { document.body.dataset['printed'] = 'yes' } })
    await admin.button('Print statement').click()
    await expect(admin.page.locator('body')).toHaveAttribute('data-printed', 'yes')
    const csv = (await saved(admin.page, () => admin.button('Download statement (CSV)').click())).toString('utf8')
    expect(csv).toContain('"Date","What","Invoice","Branch","Reference","Charge","Payment","Balance"')
    expect(csv).toContain(`"Transfer ${reference}"`)
    expect(csv).toContain('"₦90,000.00 owed"')
    expect(csv).toContain('"Credit ₦28,000.00"')
    expect(csv).not.toContain('-₦')
    await expectNoSideScroll(admin.page)
  })

  await step('Owner, 10 December 2026: a fully paid order leaves the new-version queue, and its page still offers an updated copy', async () => {
    await admin.goto(`/supermarkets/orders/${order}`)
    const pay = await openPanel(admin.page, 'Record payment')
    await pay.getByLabel('Amount', { exact: true }).fill('90000')
    await pay.getByLabel('Bank reference').fill(unique('FT-PAID').replace(' ', '-'))
    await pay.getByLabel('I checked the bank and this money has arrived').check()
    await pay.getByRole('button', { name: 'Record payment', exact: true }).click()
    await expect(admin.text('Payment recorded.')).toBeVisible()
    await expect(admin.page.getByText(/^Issue an updated copy before sending/).first()).toBeVisible()
    await admin.goto('/supermarkets/orders?tab=q_new_version')
    await expect(admin.main).toContainText('Fully paid orders are left out unless their LPO number changed')
    await expect(admin.main.getByText('No orders here.').or(admin.main.locator('a.row-link')).first()).toBeVisible()
    await expect(admin.main.getByText(invoiceNumber)).toHaveCount(0)
  })
})
