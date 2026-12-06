import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { expect, test } from 'vitest'
import { receiptSchema, receiptTitle, renderReceipt, type Receipt } from '../../supabase/functions/invoice-pdf/receipt.ts'
import type { Assets } from '../../supabase/functions/invoice-pdf/render.ts'

const folder = new URL('../../supabase/functions/invoice-pdf/', import.meta.url)
const file = (name: string): Uint8Array => new Uint8Array(readFileSync(new URL(name, folder)))
const assets: Assets = { regular: file('Nunito-Regular.ttf'), bold: file('Nunito-Bold.ttf'), logo: file('CharisLogo.png') }

const sample: Receipt = {
  id: randomUUID(), kind: 'supermarket_receipt', order_number: 'CHR-ORD-00456', invoice_number: 'CHR-INV-00456', version_no: 3, lpo_number: 'LPO/PH/2026/0457', charis_tin: '12345678-0001',
  account: { account_ref: 'CHR-S-00012', name: 'Wide Choice Supermarket', contact_name: 'Mr Obi', phone: '+2348010000009', email: 'accounts@widechoice.test', billing_address: '5 Trans Amadi', state: 'Rivers' },
  branch: { name: 'Wide Choice', branch_label: 'Ada-George', address: '1 Ada-George Road', town: 'Port Harcourt', state: 'Rivers' },
  seller: { legal_name: 'TEST SELLER', rc_number: 'TEST-RC', address: 'TEST address', phone: '+2348031234599', email: 'c@example.test' },
  total_kobo: 19200000, paid_kobo: 19200000,
  payments: [
    { on: '2026-12-01', method: 'transfer', reference: 'FT2026120100123', amount_kobo: 10000000 },
    { on: '2026-12-03', method: 'cheque', reference: 'GTBank 004512', amount_kobo: 5000000 },
    { on: '2026-12-04', method: 'cash', reference: null, amount_kobo: 2000000 },
    { on: '2026-12-05', method: 'credit', reference: 'CHR-INV-00450', amount_kobo: 2200000 },
  ],
  paid_in_full_on: '2026-12-05', made_at: '2026-12-06T09:00:00+00:00',
}

const textOf = async (changes: Partial<Receipt> = {}): Promise<string> => {
  const document = await getDocument({ data: new Uint8Array(await renderReceipt({ ...sample, ...changes }, assets)), verbosity: 0 }).promise
  const pages: string[] = []
  for (let n = 1; n <= document.numPages; n += 1) {
    const content = await (await document.getPage(n)).getTextContent()
    pages.push(content.items.map((item) => ('str' in item ? item.str : '')).join(' ').replace(/\s+/g, ' '))
  }
  return pages.join(' ')
}

test('a receipt is numbered from the invoice and says paid in full, with the date', async () => {
  const text = await textOf()
  expect(receiptTitle('CHR-INV-00456')).toBe('Receipt for CHR-INV-00456')
  for (const part of ['RECEIPT', 'Paid in full', 'Receipt for CHR-INV-00456. Paid in full on 5 December 2026. Nothing is owed on this invoice.', 'Invoice number CHR-INV-00456',
    'LPO number LPO/PH/2026/0457', 'Account reference CHR-S-00012', 'Paid in full on 5 December 2026', 'Receipt date 6 December 2026']) expect(text).toContain(part)
})

test('it shows Charis, the TIN, the supermarket account and the branch', async () => {
  const text = await textOf()
  for (const part of ['From', 'TEST SELLER', 'TEST-RC', 'TIN: 12345678-0001', 'TEST address', '0803 123 4599', 'c@example.test', 'Received from', 'Wide Choice Supermarket', 'Mr Obi',
    '0801 000 0009', 'Branch', 'Wide Choice, Ada-George', '1 Ada-George Road', 'Port Harcourt, Rivers']) expect(text).toContain(part)
})

test('it lists each payment with date, method, reference and amount, and the total paid', async () => {
  const text = await textOf()
  for (const part of ['Payments received', 'Date', 'Method', 'Reference', 'Amount',
    '1 December 2026 Bank transfer ₦100,000.00 FT2026120100123', '3 December 2026 Cheque ₦50,000.00 GTBank 004512', '4 December 2026 Cash ₦20,000.00 None',
    '5 December 2026 Credit ₦22,000.00 From CHR-INV-00450', 'Invoice total ₦192,000.00', 'Total paid ₦192,000.00', 'Amount due ₦0.00',
    'Charis received ₦192,000.00 for invoice CHR-INV-00456. Paid in full on 5 December 2026. Thank you.']) expect(text).toContain(part)
})

test('with no LPO number or TIN saved, neither line is printed', async () => {
  const text = await textOf({ lpo_number: null, charis_tin: null })
  expect(text).not.toMatch(/LPO|TIN/)
  expect(text).not.toMatch(/[–—]/)
})

test('no bank account, delivery charge or margin is ever printed', async () => {
  expect(await textOf()).not.toMatch(/Account number|Pay this exact|Delivery charge|margin|share|VAT/i)
})

test('a long list of payments runs onto a second page', async () => {
  const payments = Array.from({ length: 60 }, (_, n) => ({ on: '2026-12-01', method: 'transfer' as const, reference: `FT${String(n).padStart(4, '0')}`, amount_kobo: 320000 }))
  const text = await textOf({ payments })
  expect(text).toContain('FT0000')
  expect(text).toContain('FT0059')
  expect(text).toContain('Total paid ₦192,000.00')
})

test('the database shape is accepted, and a receipt needs at least one payment', () => {
  expect(receiptSchema.parse(JSON.parse(JSON.stringify(sample)))).toEqual(sample)
  expect(() => receiptSchema.parse({ ...sample, payments: [] })).toThrow()
  expect(() => receiptSchema.parse({ ...sample, kind: 'supermarket' })).toThrow()
})
