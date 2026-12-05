import fontkit from '@pdf-lib/fontkit/dist/fontkit.umd.min.js'
import type { PDFFont, PDFPage } from 'pdf-lib'
import lib from 'pdf-lib/dist/pdf-lib.min.js'
import { z } from 'zod'
import { cream, day, height, inner, line, margin, money, soft, strong, unitWord, width, wrap, type Assets } from './render.ts'

const { PDFDocument } = lib

const kobo = z.int()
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
  lines: z.array(z.object({ product_name: z.string(), variant_label: z.string(), ordering_unit: z.enum(['unit', 'pack', 'carton']), units_per_ordering_unit: z.int(), qty: z.int(), sm_unit_price_kobo: kobo, line_total_kobo: kobo })),
  total_kobo: kobo,
  received_kobo: kobo,
  due_kobo: kobo,
  bank: z.object({ bank_name: z.string(), account_name: z.string(), account_number: z.string() }).nullable(),
  delivered_on: z.iso.date().nullable(),
  pdf_status: z.enum(['pending', 'ready']),
})
export type Supermarket = z.infer<typeof supermarketSchema>

const text = (value: string | null | undefined): string => value ?? ''

export const renderSupermarket = async (invoice: Supermarket, assets: Assets): Promise<Uint8Array<ArrayBuffer>> => {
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
  block(invoice.cancelled ? 'Cancelled. Nothing is owed. Do not pay the earlier invoice.' : 'This invoice may have been replaced. Ask Charis before paying.', margin, inner, bold, 11)
  y -= 8
  rule()

  const pairs: readonly (readonly [string, string])[] = [
    ['Invoice number', invoice.invoice_number], ['Version', String(invoice.version_no)], ['Account reference', invoice.account.account_ref],
    ['Issued', day.format(new Date(invoice.issued_at))], ...(invoice.delivered_on === null ? [] : [['Delivered', day.format(new Date(`${invoice.delivered_on}T12:00:00Z`))] as const]),
  ]
  for (const [label, value] of pairs) {
    put(label, margin, regular, 10, soft)
    put(value, margin + 120, bold, 10)
    y -= 16
  }
  y -= 6
  rule()

  const top = y
  const columns: readonly (readonly [string, readonly string[]])[] = [
    ['Seller', [invoice.seller.legal_name, text(invoice.seller.rc_number), text(invoice.seller.address), text(invoice.seller.phone), text(invoice.seller.email)].filter((row) => row !== '')],
    ['Bill to', [invoice.account.name, invoice.account.contact_name, invoice.account.billing_address, invoice.account.state, invoice.account.phone, text(invoice.account.email)].filter((row) => row !== '')],
    ['Delivered to', [[invoice.branch.name, text(invoice.branch.branch_label)].filter((row) => row !== '').join(', '), invoice.branch.address, [text(invoice.branch.town), text(invoice.branch.state)].filter((row) => row !== '').join(', ')].filter((row) => row !== '')],
  ]
  const columnWidth = inner / 3
  let lowest = y
  columns.forEach(([title, rows], index) => {
    y = top
    const x = margin + columnWidth * index
    put(title, x, regular, 10, soft)
    y -= 16
    rows.forEach((row, at) => { block(row, x, columnWidth - 14, at === 0 ? bold : regular, 10) })
    lowest = Math.min(lowest, y)
  })
  y = lowest - 8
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
  block('Charis never sends account details by email. Ask Charis before paying if you are not sure this is the latest invoice.', margin, inner, regular, 10, soft)
  const bytes = await pdf.save({ useObjectStreams: false })
  return new Uint8Array(bytes)
}
