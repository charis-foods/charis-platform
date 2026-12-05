import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { expect, test } from 'vitest'
import type { Assets } from '../../supabase/functions/invoice-pdf/render.ts'
import { renderSupermarket, supermarketSchema, type Supermarket } from '../../supabase/functions/invoice-pdf/supermarket.ts'

const folder = new URL('../../supabase/functions/invoice-pdf/', import.meta.url)
const file = (name: string): Uint8Array => new Uint8Array(readFileSync(new URL(name, folder)))
const assets: Assets = { regular: file('Nunito-Regular.ttf'), bold: file('Nunito-Bold.ttf'), logo: file('CharisLogo.png') }

const sample: Supermarket = {
  id: randomUUID(), kind: 'supermarket', order_number: 'CHR-ORD-00456', invoice_number: 'CHR-INV-00456', version_no: 2, issued_at: '2026-12-02T10:00:00+00:00', cancelled: false,
  account: { account_ref: 'CHR-S-00012', name: 'Wide Choice Supermarket', contact_name: 'Mr Obi', phone: '+2348010000009', email: null, billing_address: '5 Trans Amadi', state: 'Rivers' },
  branch: { name: 'Wide Choice', branch_label: 'Ada-George', address: '1 Ada-George Road', town: 'Port Harcourt', state: 'Rivers', phone: '+2348010000001' },
  seller: { legal_name: 'TEST SELLER', rc_number: 'TEST-RC', address: 'TEST address', phone: '08000000000', email: 'c@example.test' },
  lines: [{ product_name: 'Oats Cereal Mix', variant_label: '1 kg', ordering_unit: 'carton', units_per_ordering_unit: 12, qty: 8, sm_unit_price_kobo: 2400000, line_total_kobo: 19200000 }],
  total_kobo: 19200000, received_kobo: 10000000, due_kobo: 9200000,
  bank: { bank_name: 'TEST BANK', account_name: 'TEST Charis account', account_number: '0123456789' }, delivered_on: '2026-12-02', pdf_status: 'pending',
}

const textOf = async (changes: Partial<Supermarket> = {}): Promise<string> => {
  const document = await getDocument({ data: new Uint8Array(await renderSupermarket({ ...sample, ...changes }, assets)), verbosity: 0 }).promise
  const pages: string[] = []
  for (let n = 1; n <= document.numPages; n += 1) {
    const content = await (await document.getPage(n)).getTextContent()
    pages.push(content.items.map((item) => ('str' in item ? item.str : '')).join(' ').replace(/\s+/g, ' '))
  }
  return pages.join(' ')
}

test('a supermarket invoice shows the account, branch, version and what is due', async () => {
  const text = await textOf()
  for (const part of ['INVOICE', 'Part paid', 'This invoice may have been replaced. Ask Charis before paying.', 'CHR-INV-00456', 'Version 2', 'CHR-S-00012', '2 December 2026',
    'Wide Choice Supermarket', 'Wide Choice, Ada-George', '1 Ada-George Road', 'Port Harcourt, Rivers', 'Oats Cereal Mix, 1 kg', 'Carton of 12', '₦24,000.00', '₦192,000.00',
    'Invoice total ₦192,000.00', 'Received when issued ₦100,000.00', 'Amount due ₦92,000.00', 'TEST BANK', '0123456789', 'CHR-S-00012 CHR-INV-00456']) expect(text).toContain(part)
  expect(text).not.toMatch(/Delivery charge|lead time|Dealer reference|VAT|discount/i)
})

test('with nothing due it says Paid and shows no bank account', async () => {
  const text = await textOf({ received_kobo: 19200000, due_kobo: 0, bank: null })
  for (const part of ['Paid', 'Amount due ₦0.00']) expect(text).toContain(part)
  expect(text).not.toMatch(/0123456789|TEST BANK|Pay this exact/)
})

test('a cancelled version says nothing is owed', async () => {
  const text = await textOf({ cancelled: true, lines: [], total_kobo: 0, received_kobo: 0, due_kobo: 0, bank: null, delivered_on: null })
  for (const part of ['Cancelled', 'Cancelled. Nothing is owed. Do not pay the earlier invoice.', 'Invoice total ₦0.00']) expect(text).toContain(part)
  expect(text).not.toMatch(/0123456789|Pay this exact|may have been replaced/)
})

test('the bank account never shows on a cancelled version, even if one is given', async () => {
  const text = await textOf({ cancelled: true, due_kobo: 100 })
  expect(text).not.toContain('0123456789')
})

test('the database snapshot shape is accepted', () => {
  expect(supermarketSchema.parse(JSON.parse(JSON.stringify(sample)))).toEqual(sample)
  expect(() => supermarketSchema.parse({ ...sample, kind: 'distributor' })).toThrow()
})
