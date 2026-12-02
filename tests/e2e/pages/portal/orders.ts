import { expect, type Locator, type Page } from '@playwright/test'
import { type Screen, screen } from '../../components/screen'
import { lagosToday, receipt, type UploadFile } from '../../framework/data'
import { step } from '../../framework/step'
import { portalUrl } from '../../framework/urls'

export type Orders = Screen & Readonly<{ open: () => Promise<void> }>

export const orders = (page: Page): Orders => ({ ...screen(page), open: () => step('Open my orders', async () => { await page.goto(`${portalUrl}/orders`) }) })

export type Order = Screen & Readonly<{ id: string; open: () => Promise<void>; expectHere: () => Promise<void> }>

export const order = (page: Page, id: string): Order => ({
  ...screen(page),
  id,
  open: () => step('Open the order', async () => { await page.goto(`${portalUrl}/orders/${id}`) }),
  expectHere: async () => { await expect(page).toHaveURL(`${portalUrl}/orders/${id}`) },
})

export type Invoice = Screen & Readonly<{
  id: string
  open: () => Promise<void>
  download: Locator
  waitForPdf: () => Promise<void>
  howToPay: Locator
  article: Locator
  number: () => Promise<string>
}>

export const invoice = (page: Page, id: string): Invoice => {
  const base = screen(page)
  const download = base.button('Download invoice (PDF)')
  return {
    ...base,
    id,
    open: () => step('Open the invoice', async () => { await page.goto(`${portalUrl}/orders/${id}/invoice`) }),
    download,
    waitForPdf: () => step('Wait for the invoice PDF', async () => { await expect(download).toBeVisible({ timeout: 30_000 }) }),
    howToPay: page.getByRole('region', { name: 'How to pay' }),
    article: page.getByRole('article', { name: /^Invoice CHR-INV-/ }),
    number: async () => (await base.title.textContent() ?? '').replace('Invoice ', ''),
  }
}

export type Report = Readonly<{ amount: string; payer?: string; date?: string; files?: readonly UploadFile[] }>

export type Pay = Screen & Readonly<{
  id: string
  open: () => Promise<void>
  picker: Locator
  receiptInput: Locator
  files: Locator
  uploaded: Locator
  amount: Locator
  date: Locator
  payer: Locator
  submit: Locator
  howToPay: Locator
  attach: (...files: readonly UploadFile[]) => Promise<void>
  fill: (report: Report) => Promise<void>
  report: (report: Report) => Promise<void>
}>

export const pay = (page: Page, id: string): Pay => {
  const base = screen(page)
  const fields = {
    picker: page.locator('.picker'),
    receiptInput: base.field('Receipt or proof of transfer'),
    files: page.getByRole('list', { name: 'Your files' }),
    uploaded: base.text('Uploaded', true),
    amount: base.field('Amount you paid (₦)'),
    date: base.field('Date of payment'),
    payer: base.field('Payer name'),
    submit: base.button('Submit payment'),
    howToPay: page.getByRole('region', { name: 'How to pay' }),
  }
  const attach = (...files: readonly UploadFile[]): Promise<void> => step(`Attach ${files.map((f) => f.name).join(', ')}`, async () => { await fields.receiptInput.setInputFiles([...files]) })
  const fill = ({ amount, payer = 'Ada Test', date = lagosToday(), files = [receipt()] }: Report): Promise<void> => step(`Fill in a payment of ₦${amount} by ${payer} on ${date}`, async () => {
    await attach(...files)
    await expect(fields.files.getByText('Uploaded', { exact: true })).toHaveCount(files.length)
    await fields.amount.fill(amount)
    await fields.date.fill(date)
    await fields.payer.fill(payer)
  })
  return {
    ...base,
    ...fields,
    id,
    open: () => step('Open "Tell us you\'ve paid"', async () => { await page.goto(`${portalUrl}/orders/${id}/pay`) }),
    attach,
    fill,
    report: (details) => step(`Report a payment of ₦${details.amount}`, async () => {
      await fill(details)
      await fields.submit.click()
    }),
  }
}

export type Profile = Screen & Readonly<{
  open: () => Promise<void>
  reference: Locator
  changePassword: (current: string, next: string) => Promise<void>
}>

export const profile = (page: Page): Profile => {
  const base = screen(page)
  return {
    ...base,
    open: () => step('Open the profile', async () => { await page.goto(`${portalUrl}/profile`) }),
    reference: page.locator('.reference'),
    changePassword: (current, next) => step('Change the password', async () => {
      await base.field('Current password').fill(current)
      await base.field(/^New password$/).fill(next)
      await base.field(/^Confirm/).fill(next)
      await base.button('Change password').click()
    }),
  }
}
