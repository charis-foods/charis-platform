import fontkit from '@pdf-lib/fontkit/dist/fontkit.umd.min.js'
import type { PDFDocument as Document, PDFFont, PDFPage } from 'pdf-lib'
import lib from 'pdf-lib/dist/pdf-lib.min.js'
import { z } from 'zod'

const { PDFDocument, rgb } = lib

const kobo = z.int()
export const snapshotSchema = z.object({
  id: z.uuid(),
  order_number: z.string(),
  invoice_number: z.string(),
  version_no: z.int().positive(),
  issued_at: z.iso.datetime({ offset: true }),
  buyer: z.object({ dealer_ref: z.string(), contact_name: z.string(), business_name: z.string(), email: z.string(), phone: z.string() }),
  seller: z.object({ legal_name: z.string(), rc_number: z.string(), address: z.string(), phone: z.string(), email: z.string() }),
  address: z.object({ delivery_address: z.string(), city_lga: z.string(), state: z.string() }),
  lead_time_days: z.int(),
  subtotal_kobo: kobo,
  delivery_charge_kobo: kobo,
  total_kobo: kobo,
  adjustment_kobo: kobo,
  adjustment_reason: z.string().nullable(),
  received_kobo: kobo,
  bank: z.object({ bank_name: z.string(), account_name: z.string(), account_number: z.string() }),
  pdf_status: z.enum(['pending', 'ready']),
  items: z.array(z.object({ product_name: z.string(), variant_label: z.string(), ordering_unit: z.enum(['unit', 'pack', 'carton', 'box', 'bag', 'crate']), units_per_ordering_unit: z.int(), unit_price_kobo: kobo, qty: z.int(), line_total_kobo: kobo })).min(1),
})
export type Snapshot = z.infer<typeof snapshotSchema>

export type Assets = Readonly<{ regular: Uint8Array; bold: Uint8Array; logo: Uint8Array }>

export const naira = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' })
export const money = (value: number): string => naira.format(value / 100)
export const day = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', day: 'numeric', month: 'long', year: 'numeric' })
export const unitWord = { unit: 'Unit', pack: 'Pack', carton: 'Carton', box: 'Box', bag: 'Bag', crate: 'Crate' } as const

export const strong = rgb(0.176, 0.176, 0.176)
export const soft = rgb(0.412, 0.4, 0.4)
export const line = rgb(0.863, 0.863, 0.863)
export const cream = rgb(1, 0.965, 0.839)

export const width = 595.28
export const height = 841.89
export const margin = 48
export const inner = width - margin * 2

export const wrap = (text: string, font: PDFFont, size: number, max: number): readonly string[] => {
  const lines: string[] = []
  for (const paragraph of text.split(/\r?\n/)) {
    let current = ''
    for (const word of paragraph.split(/\s+/)) {
      let rest = word
      while (font.widthOfTextAtSize(rest, size) > max) {
        const letters = Array.from(rest)
        let count = letters.length - 1
        while (count > 1 && font.widthOfTextAtSize(letters.slice(0, count).join(''), size) > max) count -= 1
        if (current !== '') lines.push(current)
        current = ''
        lines.push(letters.slice(0, count).join(''))
        rest = letters.slice(count).join('')
      }
      const next = current === '' ? rest : `${current} ${rest}`
      if (font.widthOfTextAtSize(next, size) > max) {
        lines.push(current)
        current = rest
      } else current = next
    }
    lines.push(current)
  }
  return lines
}

export const drawPartyColumns = (
  pdf: Document,
  page: PDFPage,
  y: number,
  columns: readonly (readonly [string, readonly string[]])[],
  regular: PDFFont,
  bold: PDFFont,
): { page: PDFPage; y: number } => {
  const columnWidth = inner / columns.length
  const rowHeight = 14
  const titleHeight = 16
  const wrapped = columns.map(([title, fields]) => ({
    title,
    rows: fields.flatMap((field, index) => {
      const font = index === 0 ? bold : regular
      return wrap(field, font, 10, columnWidth - 14).map((value) => ({ value, font }))
    }),
  }))
  const rowCount = Math.max(...wrapped.map(({ rows }) => rows.length))
  const pageSpace = height - 2 * margin
  if (y - margin < Math.min(titleHeight + rowCount * rowHeight + 24, pageSpace)) {
    page = pdf.addPage([width, height])
    y = height - margin
  }

  let start = 0
  do {
    const rowTop = y - (start === 0 ? titleHeight : 0)
    const end = Math.min(rowCount, start + Math.floor((rowTop - margin) / rowHeight))
    wrapped.forEach(({ title, rows }, index) => {
      const x = margin + columnWidth * index
      if (start === 0) page.drawText(title, { x, y, font: regular, size: 10, color: soft })
      rows.slice(start, end).forEach(({ value, font }, row) => {
        page.drawText(value, { x, y: rowTop - row * rowHeight, font, size: 10, color: strong })
      })
    })
    y = rowTop - (end - start) * rowHeight
    start = end
    if (start < rowCount) {
      page = pdf.addPage([width, height])
      y = height - margin
    }
  } while (start < rowCount)

  return { page, y }
}

export const render = async (invoice: Snapshot, assets: Assets): Promise<Uint8Array<ArrayBuffer>> => {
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
  const put = (text: string, x: number, font: PDFFont, size: number, color = strong): void => { page.drawText(text, { x, y, size, font, color }) }
  const right = (text: string, edge: number, font: PDFFont, size: number): void => { put(text, edge - font.widthOfTextAtSize(text, size), font, size) }
  const block = (text: string, x: number, max: number, font: PDFFont, size: number, color = strong): void => {
    for (const row of wrap(text, font, size, max)) {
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

  const due = Math.max(invoice.total_kobo - invoice.received_kobo, 0)
  const status = due === 0 ? 'Paid' : invoice.received_kobo > 0 ? 'Part paid' : 'Unpaid'
  right(status, width - margin, bold, 14)
  y -= 20
  block('Check the portal before paying. This invoice may have been replaced.', margin, inner, bold, 11)
  y -= 8
  rule()

  const pairs: readonly (readonly [string, string])[] = [
    ['Invoice number', invoice.invoice_number], ['Version', String(invoice.version_no)], ['Order number', invoice.order_number],
    ['Dealer reference', invoice.buyer.dealer_ref], ['Issued', day.format(new Date(invoice.issued_at))],
  ]
  for (const [label, value] of pairs) {
    put(label, margin, regular, 10, soft)
    put(value, margin + 120, bold, 10)
    y -= 16
  }
  y -= 6
  rule()

  const columns: readonly (readonly [string, readonly string[]])[] = [
    ['Seller', [invoice.seller.legal_name, invoice.seller.rc_number, invoice.seller.address, invoice.seller.phone, invoice.seller.email]],
    ['Buyer', [invoice.buyer.business_name, invoice.buyer.contact_name, invoice.buyer.phone, invoice.buyer.email]],
    ['Deliver to', [invoice.address.delivery_address, `${invoice.address.city_lga}, ${invoice.address.state}`]],
  ]
  const section = drawPartyColumns(pdf, page, y, columns, regular, bold)
  page = section.page
  y = section.y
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
  for (const item of invoice.items) {
    const name = wrap(`${item.product_name}, ${item.variant_label}`, bold, 10, 235)
    const unit = item.units_per_ordering_unit > 1 ? `${unitWord[item.ordering_unit]} of ${String(item.units_per_ordering_unit)}` : unitWord[item.ordering_unit]
    if (y - (name.length * 14 + 22) < margin) {
      room(height)
      heading()
    }
    right(String(item.qty), edges.qty, regular, 10)
    right(money(item.unit_price_kobo), edges.price, regular, 10)
    right(money(item.line_total_kobo), edges.total, regular, 10)
    for (const row of name) {
      put(row, margin, bold, 10)
      y -= 14
    }
    put(unit, margin, regular, 9, soft)
    y -= 18
  }
  room(150)
  rule()

  const amount = (label: string, value: string, font: PDFFont, size: number): void => {
    room(size + 8)
    put(label, margin + 260, font, size)
    right(value, edges.total, font, size)
    y -= size + 8
  }
  amount('Subtotal', money(invoice.subtotal_kobo), regular, 10)
  amount('Delivery', money(invoice.delivery_charge_kobo), regular, 10)
  if (invoice.adjustment_kobo !== 0) {
    amount('Agreed adjustment', money(invoice.adjustment_kobo), regular, 10)
    block(invoice.adjustment_reason ?? '', margin + 260, inner - 260, regular, 9, soft)
    y -= 4
  }
  amount('Invoice total', money(invoice.total_kobo), bold, 12)
  if (invoice.received_kobo > 0) amount('Received', money(invoice.received_kobo), regular, 10)
  amount('Amount due', money(due), bold, 14)
  y -= 8

  if (due > 0) {
    room(140)
    page.drawRectangle({ x: margin, y: y - 112, width: inner, height: 124, color: cream })
    const rows: readonly (readonly [string, string])[] = [
      ['Bank', invoice.bank.bank_name], ['Account name', invoice.bank.account_name], ['Account number', invoice.bank.account_number],
      ['Transfer narration', `${invoice.buyer.dealer_ref} ${invoice.invoice_number}`],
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
  room(60)
  block(`Delivery is at least ${String(invoice.lead_time_days)} days after Charis confirms payment. The lead time in force when payment is confirmed applies.`, margin, inner, regular, 10, soft)
  block('Charis never sends account details by email. A receipt is not proof of payment. An order is paid when Charis confirms the money in its bank.', margin, inner, regular, 10, soft)
  const bytes = await pdf.save({ useObjectStreams: false })
  return new Uint8Array(bytes)
}
