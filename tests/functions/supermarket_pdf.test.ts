import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { expect, test } from 'vitest'
import type { Assets } from '../../supabase/functions/invoice-pdf/render.ts'
import { changesFrom, phoneWords, renderSupermarket, supermarketSchema, type Supermarket } from '../../supabase/functions/invoice-pdf/supermarket.ts'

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
  bank: { bank_name: 'TEST BANK', account_name: 'TEST Charis account', account_number: '0123456789' }, delivered_on: '2026-12-02', pdf_status: 'pending', lpo_number: null, charis_tin: null,
  first_issued_at: '2026-11-30T09:00:00+00:00',
  previous: { version_no: 1, issued_at: '2026-11-30T09:00:00+00:00', cancelled: false, total_kobo: 24000000, received_kobo: 0, lpo_number: null,
    lines: [{ product_name: 'Oats Cereal Mix', variant_label: '1 kg', ordering_unit: 'carton', units_per_ordering_unit: 12, qty: 10, sm_unit_price_kobo: 2400000 }] },
}
const first: Partial<Supermarket> = { version_no: 1, issued_at: '2026-11-30T09:00:00+00:00', previous: null, delivered_on: null }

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
  for (const part of ['INVOICE', 'Part paid', 'This copy shows payments received up to 2 December 2026. If you have paid since then, ask Charis for an updated copy before paying.', 'CHR-INV-00456', 'Version 2', 'CHR-S-00012', '2 December 2026',
    'Wide Choice Supermarket', 'Wide Choice, Ada-George', '1 Ada-George Road', 'Port Harcourt, Rivers', 'Oats Cereal Mix, 1 kg', 'Carton of 12', '₦24,000.00', '₦192,000.00',
    'Invoice total ₦192,000.00', 'Received when issued ₦100,000.00', 'Amount due ₦92,000.00', 'TEST BANK', '0123456789', 'CHR-S-00012 CHR-INV-00456']) expect(text).toContain(part)
  expect(text).not.toMatch(/Delivery charge|lead time|Dealer reference|VAT|discount|never sends account details by email|may have been replaced/i)
})

test('phones print the way the screens show them', async () => {
  expect(phoneWords('+2348031234599')).toBe('0803 123 4599')
  expect(phoneWords('08031234599')).toBe('0803 123 4599')
  expect(phoneWords('0800 CHARIS')).toBe('0800 CHARIS')
  expect(phoneWords(null)).toBe('')
  const text = await textOf({ seller: { ...sample.seller, phone: '+2348031234599' } })
  expect(text).toContain('0801 000 0009')
  expect(text).toContain('0803 123 4599')
  expect(text).not.toContain('+234')
})

test('a supermarket with no billing contact or phone gets an invoice without them', async () => {
  expect(supermarketSchema.safeParse({ ...sample, account: { ...sample.account, contact_name: null, phone: null } }).success).toBe(true)
  const text = await textOf({ account: { ...sample.account, contact_name: null, phone: null } })
  for (const part of ['Bill to', 'Wide Choice Supermarket', '5 Trans Amadi', 'Rivers', 'Amount due ₦92,000.00']) expect(text).toContain(part)
  expect(text).not.toContain('Mr Obi')
  expect(text).not.toContain('0801 000 0009')
  expect(text).not.toMatch(/null|undefined/)
})

test('the closing line suits a PDF that staff email or WhatsApp', async () => {
  const text = await textOf({ seller: { ...sample.seller, phone: '+2348031234599' } })
  expect(text).toContain('Pay only into the account printed on this invoice. If anyone asks you to pay into a different account, do not pay: call Charis on 0803 123 4599 first.')
})

test('the branch is "Deliver to" before delivery and "Delivered to" after', async () => {
  expect(await textOf(first)).toContain('Deliver to')
  expect(await textOf(first)).not.toContain('Delivered to')
  expect(await textOf()).toContain('Delivered to')
})

test('a revised invoice names the version it replaces, what changed and the first issue date', async () => {
  const text = await textOf()
  for (const part of ['First issued 30 November 2026', 'This version issued 2 December 2026', 'This version replaces version 1, issued 30 November 2026. Do not pay version 1.',
    'What changed:', 'Oats Cereal Mix, 1 kg (carton of 12): quantity 10 to 8', 'Invoice total: ₦240,000.00 to ₦192,000.00', 'Received: ₦0.00 to ₦100,000.00']) expect(text).toContain(part)
  const plain = await textOf(first)
  expect(plain).toContain('Issued 30 November 2026')
  expect(plain).not.toMatch(/First issued|replaces version|What changed/)
})

test('changes list added, removed and repriced lines, and says so when nothing changed', () => {
  const base = supermarketSchema.parse(sample)
  const before = { version_no: 1, issued_at: '2026-11-30T09:00:00+00:00', cancelled: false, total_kobo: 24000000, received_kobo: 0, lpo_number: null, lines: base.lines.map((line) => ({ product_name: line.product_name, variant_label: line.variant_label, ordering_unit: line.ordering_unit, units_per_ordering_unit: line.units_per_ordering_unit, sm_unit_price_kobo: line.sm_unit_price_kobo, qty: 10 })) }
  const extra = { product_name: 'Corn Flakes', variant_label: '500 g', ordering_unit: 'pack' as const, units_per_ordering_unit: 1, qty: 3, sm_unit_price_kobo: 150000 }
  const changed = changesFrom({ ...base, lines: [{ ...extra, line_total_kobo: 450000 }], previous: { ...before, lines: [...before.lines.map((l) => ({ ...l, qty: 8, sm_unit_price_kobo: 2500000 }))] } })
  expect(changed).toContain('Corn Flakes, 500 g (pack): added, quantity 3')
  expect(changed).toContain('Oats Cereal Mix, 1 kg (carton of 12): removed')
  expect(changesFrom({ ...base, previous: { ...before, lines: before.lines.map((l) => ({ ...l, qty: 8, sm_unit_price_kobo: 2500000 })) } })).toContain('Oats Cereal Mix, 1 kg (carton of 12): unit price ₦25,000.00 to ₦24,000.00')
  expect(changesFrom({ ...base, previous: { ...before, total_kobo: base.total_kobo, received_kobo: base.received_kobo, lines: base.lines } })).toEqual([])
})

test('with nothing due it says Paid and shows no bank account', async () => {
  const text = await textOf({ received_kobo: 19200000, due_kobo: 0, bank: null })
  for (const part of ['Paid', 'Paid in full. Nothing is owed on this invoice.', 'Amount due ₦0.00']) expect(text).toContain(part)
  expect(text).not.toMatch(/0123456789|TEST BANK|Pay this exact|may have been replaced|If you have paid since/)
})

test('a cancelled version says nothing is owed', async () => {
  const text = await textOf({ cancelled: true, lines: [], total_kobo: 0, received_kobo: 0, due_kobo: 0, bank: null, delivered_on: null })
  for (const part of ['Cancelled', 'Cancelled. Nothing is owed. Do not pay the earlier invoice.', 'Invoice total ₦0.00']) expect(text).toContain(part)
  expect(text).not.toMatch(/0123456789|Pay this exact|may have been replaced|Paid in full/)
})

test('the bank account never shows on a cancelled version, even if one is given', async () => {
  const text = await textOf({ cancelled: true, due_kobo: 100 })
  expect(text).not.toContain('0123456789')
})

test('the database snapshot shape is accepted', () => {
  expect(supermarketSchema.parse(JSON.parse(JSON.stringify(sample)))).toEqual(sample)
  expect(supermarketSchema.parse({ ...sample, first_issued_at: undefined, previous: undefined })).toMatchObject({ first_issued_at: null, previous: null })
  expect(() => supermarketSchema.parse({ ...sample, kind: 'distributor' })).toThrow()
  expect(supermarketSchema.parse({ ...sample, lpo_number: undefined, charis_tin: undefined })).toMatchObject({ lpo_number: null, charis_tin: null })
})

test('the LPO number prints when set, and not at all when empty', async () => {
  const text = await textOf({ lpo_number: 'LPO/PH/2026/0457' })
  expect(text).toContain('LPO number LPO/PH/2026/0457')
  expect(await textOf()).not.toMatch(/LPO/)
})

test('Charis TIN prints with the seller only when it is saved', async () => {
  const text = await textOf({ charis_tin: '12345678-0001' })
  expect(text).toContain('TIN: 12345678-0001')
  expect(text.indexOf('TEST-RC')).toBeLessThan(text.indexOf('TIN: 12345678-0001'))
  expect(await textOf()).not.toMatch(/TIN/)
})

test('a later version lists a changed LPO number', () => {
  const base = supermarketSchema.parse({ ...sample, lpo_number: 'LPO-2' })
  const previous = base.previous === null ? null : { ...base.previous, lpo_number: 'LPO-1' }
  expect(changesFrom({ ...base, previous })).toContain('LPO number: LPO-1 to LPO-2')
  expect(changesFrom({ ...base, previous: previous === null ? null : { ...previous, lpo_number: null } })).toContain('LPO number: None to LPO-2')
  expect(changesFrom({ ...base, lpo_number: null, previous: previous === null ? null : { ...previous, lpo_number: null } }).join(' ')).not.toMatch(/LPO/)
})
