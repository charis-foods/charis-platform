import fontkit from '@pdf-lib/fontkit/dist/fontkit.umd.min.js'
import type { PDFFont, PDFPage } from 'pdf-lib'
import lib from 'pdf-lib/dist/pdf-lib.min.js'
import { z } from 'zod'
import { cream, day, height, inner, line, margin, money, soft, strong, unitWord, width, wrap, type Assets } from './render.ts'

const { PDFDocument } = lib

const kobo = z.int()
const lineSchema = z.object({ product_name: z.string(), variant_label: z.string(), ordering_unit: z.enum(['unit', 'pack', 'carton']), units_per_ordering_unit: z.int(), qty: z.int(), sm_unit_price_kobo: kobo })
export const supermarketSchema = z.object({
  id: z.uuid(),
  kind: z.literal('supermarket'),
  order_number: z.string(),
  invoice_number: z.string(),
  version_no: z.int().positive(),
  issued_at: z.iso.datetime({ offset: true }),
  cancelled: z.boolean(),
  account: z.object({ account_ref: z.string(), name: z.string(), contact_name: z.string(), phone: z.string(), email: z.string().nullable(), billing_address: z.string(), state: z.string() }),
  branch: z.object({ name: z.string(), branch_label: z.string().nullable(), address: z.string(), town: z.string().nullable(), state: z.string().nullable(), phone: z.string().nullable() }),
  seller: z.object({ legal_name: z.string(), rc_number: z.string().nullable(), address: z.string().nullable(), phone: z.string().nullable(), email: z.string().nullable() }),
  lines: z.array(lineSchema.extend({ line_total_kobo: kobo })),
  total_kobo: kobo,
  received_kobo: kobo,
  due_kobo: kobo,
  bank: z.object({ bank_name: z.string(), account_name: z.string(), account_number: z.string() }).nullable(),
  delivered_on: z.iso.date().nullable(),
  pdf_status: z.enum(['pending', 'ready']),
  lpo_number: z.string().nullable().default(null),
  charis_tin: z.string().nullable().default(null),
  first_issued_at: z.iso.datetime({ offset: true }).nullable().default(null),
  previous: z.object({ version_no: z.int().positive(), issued_at: z.iso.datetime({ offset: true }), cancelled: z.boolean(), total_kobo: kobo, received_kobo: kobo, lpo_number: z.string().nullable().default(null), lines: z.array(lineSchema) }).nullable().default(null),
})
export type Supermarket = z.input<typeof supermarketSchema>
type Line = z.infer<typeof lineSchema>

const text = (value: string | null | undefined): string => value ?? ''

export const phoneWords = (value: string | null | undefined): string => {
  const digits = text(value).replace(/[\s().-]/g, '')
  const local = /^\+234\d{10}$/.test(digits) ? `0${digits.slice(4)}` : digits
  return /^0\d{10}$/.test(local) ? `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}` : text(value)
}

export const tinWords = (tin: string | null): string => (tin === null ? '' : `TIN: ${tin}`)

const issuedOn = (at: string): string => day.format(new Date(at))
const unitOf = (item: Line): string => (item.units_per_ordering_unit > 1 ? `${unitWord[item.ordering_unit]} of ${String(item.units_per_ordering_unit)}` : unitWord[item.ordering_unit]).toLowerCase()
const keyOf = (item: Line): string => [item.product_name, item.variant_label, item.ordering_unit, String(item.units_per_ordering_unit)].join('|')

export const changesFrom = (invoice: z.infer<typeof supermarketSchema>): readonly string[] => {
  const before = invoice.previous
  if (before === null) return []
  const changes: string[] = []
  const was = new Map(before.lines.map((item) => [keyOf(item), item]))
  const now = new Map(invoice.lines.map((item) => [keyOf(item), item]))
  for (const item of invoice.lines) {
    const old = was.get(keyOf(item))
    const name = `${item.product_name}, ${item.variant_label} (${unitOf(item)})`
    if (old === undefined) changes.push(`${name}: added, quantity ${String(item.qty)}`)
    else if (old.qty !== item.qty) changes.push(`${name}: quantity ${String(old.qty)} to ${String(item.qty)}`)
    if (old !== undefined && old.sm_unit_price_kobo !== item.sm_unit_price_kobo) changes.push(`${name}: unit price ${money(old.sm_unit_price_kobo)} to ${money(item.sm_unit_price_kobo)}`)
  }
  for (const old of before.lines) {
    if (!now.has(keyOf(old))) changes.push(`${old.product_name}, ${old.variant_label} (${unitOf(old)}): removed`)
  }
  if (before.lpo_number !== invoice.lpo_number) changes.push(`LPO number: ${before.lpo_number ?? 'None'} to ${invoice.lpo_number ?? 'None'}`)
  if (before.total_kobo !== invoice.total_kobo) changes.push(`Invoice total: ${money(before.total_kobo)} to ${money(invoice.total_kobo)}`)
  if (before.received_kobo !== invoice.received_kobo) changes.push(`Received: ${money(before.received_kobo)} to ${money(invoice.received_kobo)}`)
  return changes
}

export const renderSupermarket = async (given: Supermarket, assets: Assets): Promise<Uint8Array<ArrayBuffer>> => {
  const invoice = supermarketSchema.parse(given)
  const pdf = await PDFDocument.create()
  pdf.registerFontkit(fontkit)
  const regular = await pdf.embedFont(assets.regular, { subset: true })
  const bold = await pdf.embedFont(assets.bold, { subset: true })
  const logo = await pdf.embedPng(assets.logo)
  pdf.setTitle(`Invoice ${invoice.invoice_number}`)
  pdf.setProducer('Charis platform')
  pdf.setCreator('Charis platform')
  pdf.setCreationDate(new Date(invoice.issued_at))
  pdf.setModificationDate(new Date(invoice.issued_at))

  let page: PDFPage = pdf.addPage([width, height])
  let y = height - margin
  const room = (needed: number): void => {
    if (y - needed >= margin) return
    page = pdf.addPage([width, height])
    y = height - margin
  }
  const put = (value: string, x: number, font: PDFFont, size: number, color = strong): void => { page.drawText(value, { x, y, size, font, color }) }
  const right = (value: string, edge: number, font: PDFFont, size: number): void => { put(value, edge - font.widthOfTextAtSize(value, size), font, size) }
  const block = (value: string, x: number, max: number, font: PDFFont, size: number, color = strong): void => {
    for (const row of wrap(value, font, size, max)) {
      room(size + 4)
      put(row, x, font, size, color)
      y -= size + 4
    }
  }
  const rule = (): void => {
    page.drawLine({ start: { x: margin, y }, end: { x: width - margin, y }, thickness: 0.75, color: line })
    y -= 16
  }

  const logoHeight = 48
  page.drawImage(logo, { x: margin, y: y - logoHeight, width: (logo.width / logo.height) * logoHeight, height: logoHeight })
  y -= 24
  right('INVOICE', width - margin, bold, 24)
  y -= 40
  const status = invoice.cancelled ? 'Cancelled' : invoice.due_kobo === 0 ? 'Paid' : invoice.received_kobo > 0 ? 'Part paid' : 'Unpaid'
  right(status, width - margin, bold, 14)
  y -= 20
  block(invoice.cancelled ? 'Cancelled. Nothing is owed. Do not pay the earlier invoice.'
    : invoice.due_kobo === 0 ? 'Paid in full. Nothing is owed on this invoice.'
      : `This copy shows payments received up to ${issuedOn(invoice.issued_at)}. If you have paid since then, ask Charis for an updated copy before paying.`, margin, inner, bold, 11)
  y -= 8
  rule()

  const pairs: readonly (readonly [string, string])[] = [
    ['Invoice number', invoice.invoice_number], ...(invoice.lpo_number === null ? [] : [['LPO number', invoice.lpo_number] as const]), ['Version', String(invoice.version_no)], ['Account reference', invoice.account.account_ref],
    ...(invoice.version_no > 1 && invoice.first_issued_at !== null ? [['First issued', issuedOn(invoice.first_issued_at)] as const, ['This version issued', issuedOn(invoice.issued_at)] as const] : [['Issued', issuedOn(invoice.issued_at)] as const]),
    ...(invoice.delivered_on === null ? [] : [['Delivered', day.format(new Date(`${invoice.delivered_on}T12:00:00Z`))] as const]),
  ]
  for (const [label, value] of pairs) {
    put(label, margin, regular, 10, soft)
    block(value, margin + 120, inner - 120, bold, 10)
    y -= 2
  }
  y -= 6
  if (invoice.previous !== null) {
    block(`This version replaces version ${String(invoice.previous.version_no)}, issued ${issuedOn(invoice.previous.issued_at)}. Do not pay version ${String(invoice.previous.version_no)}.`, margin, inner, bold, 10)
    y -= 2
    const changes = changesFrom(invoice)
    if (changes.length === 0) block(`What changed: nothing in the lines or amounts since version ${String(invoice.previous.version_no)}.`, margin, inner, regular, 10)
    else {
      block('What changed:', margin, inner, regular, 10, soft)
      for (const change of changes) block(`• ${change}`, margin + 8, inner - 8, regular, 10)
    }
    y -= 6
  }
  rule()

  const columns: readonly (readonly [string, readonly string[]])[] = [
    ['Seller', [invoice.seller.legal_name, text(invoice.seller.rc_number), tinWords(invoice.charis_tin), text(invoice.seller.address), phoneWords(invoice.seller.phone), text(invoice.seller.email)].filter((row) => row !== '')],
    ['Bill to', [invoice.account.name, invoice.account.contact_name, invoice.account.billing_address, invoice.account.state, phoneWords(invoice.account.phone), text(invoice.account.email)].filter((row) => row !== '')],
    [invoice.delivered_on === null ? 'Deliver to' : 'Delivered to', [[invoice.branch.name, text(invoice.branch.branch_label)].filter((row) => row !== '').join(', '), invoice.branch.address, [text(invoice.branch.town), text(invoice.branch.state)].filter((row) => row !== '').join(', ')].filter((row) => row !== '')],
  ]
  const columnWidth = inner / 3
  const wrapped = columns.map(([title, fields]) => ({
    title,
    rows: fields.flatMap((field, index) => {
      const font = index === 0 ? bold : regular
      return wrap(field, font, 10, columnWidth - 14).map((value) => ({ value, font }))
    }),
  }))
  const rowCount = Math.max(...wrapped.map(({ rows }) => rows.length))
  room(Math.min(16 + rowCount * 14 + 24, height - 2 * margin))
  wrapped.forEach(({ title }, index) => {
    put(title, margin + columnWidth * index, regular, 10, soft)
  })
  y -= 16
  for (let row = 0; row < rowCount; row += 1) {
    room(14)
    wrapped.forEach(({ rows }, index) => {
      const entry = rows[row]
      if (entry !== undefined) put(entry.value, margin + columnWidth * index, entry.font, 10)
    })
    y -= 14
  }
  room(24)
  y -= 8
  rule()

  const edges = { qty: margin + 310, price: margin + 405, total: width - margin }
  const heading = (): void => {
    put('Item', margin, regular, 10, soft)
    right('Quantity', edges.qty, regular, 10)
    right('Unit price', edges.price, regular, 10)
    right('Line total', edges.total, regular, 10)
    y -= 18
  }
  heading()
  for (const item of invoice.lines) {
    const name = wrap(`${item.product_name}, ${item.variant_label}`, bold, 10, 235)
    const unit = item.units_per_ordering_unit > 1 ? `${unitWord[item.ordering_unit]} of ${String(item.units_per_ordering_unit)}` : unitWord[item.ordering_unit]
    if (y - (name.length * 14 + 22) < margin) {
      room(height)
      heading()
    }
    right(String(item.qty), edges.qty, regular, 10)
    right(money(item.sm_unit_price_kobo), edges.price, regular, 10)
    right(money(item.line_total_kobo), edges.total, regular, 10)
    for (const row of name) {
      put(row, margin, bold, 10)
      y -= 14
    }
    put(unit, margin, regular, 9, soft)
    y -= 18
  }
  room(120)
  rule()
  const amount = (label: string, value: string, font: PDFFont, size: number): void => {
    room(size + 8)
    put(label, margin + 260, font, size)
    right(value, edges.total, font, size)
    y -= size + 8
  }
  amount('Invoice total', money(invoice.total_kobo), bold, 12)
  amount('Received when issued', money(invoice.received_kobo), regular, 10)
  amount('Amount due', money(invoice.due_kobo), bold, 14)
  y -= 8
  if (invoice.due_kobo > 0 && invoice.bank !== null && !invoice.cancelled) {
    room(140)
    page.drawRectangle({ x: margin, y: y - 112, width: inner, height: 124, color: cream })
    const rows: readonly (readonly [string, string])[] = [
      ['Bank', invoice.bank.bank_name], ['Account name', invoice.bank.account_name], ['Account number', invoice.bank.account_number],
      ['Transfer narration', `${invoice.account.account_ref} ${invoice.invoice_number}`],
    ]
    y -= 8
    put('Pay this exact account by bank transfer', margin + 14, bold, 11)
    y -= 20
    for (const [label, value] of rows) {
      put(label, margin + 14, regular, 10, soft)
      const size = Math.min(11, (11 * (inner - 150)) / Math.max(bold.widthOfTextAtSize(value, 11), 1))
      put(value, margin + 130, bold, size)
      y -= 18
    }
    y -= 20
  }
  room(40)
  const call = phoneWords(invoice.seller.phone)
  block(`Pay only into the account printed on this invoice. If anyone asks you to pay into a different account, do not pay: call Charis${call === '' ? '' : ` on ${call}`} first.`, margin, inner, regular, 10, soft)
  const bytes = await pdf.save({ useObjectStreams: false })
  return new Uint8Array(bytes)
}
