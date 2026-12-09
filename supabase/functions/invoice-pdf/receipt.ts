import fontkit from '@pdf-lib/fontkit/dist/fontkit.umd.min.js'
import type { PDFFont, PDFPage } from 'pdf-lib'
import lib from 'pdf-lib/dist/pdf-lib.min.js'
import { z } from 'zod'
import { day, height, inner, line, margin, money, soft, strong, width, wrap, type Assets } from './render.ts'
import { phoneWords, tinWords } from './supermarket.ts'

const { PDFDocument } = lib

const kobo = z.int()
export const receiptSchema = z.object({
  id: z.uuid(),
  kind: z.literal('supermarket_receipt'),
  order_number: z.string(),
  invoice_number: z.string(),
  version_no: z.int().positive(),
  lpo_number: z.string().nullable(),
  charis_tin: z.string().nullable(),
  account: z.object({ account_ref: z.string(), name: z.string(), contact_name: z.string(), phone: z.string(), email: z.string().nullable(), billing_address: z.string(), state: z.string() }),
  branch: z.object({ name: z.string(), branch_label: z.string().nullable(), address: z.string(), town: z.string().nullable(), state: z.string().nullable() }),
  seller: z.object({ legal_name: z.string(), rc_number: z.string().nullable(), address: z.string().nullable(), phone: z.string().nullable(), email: z.string().nullable() }),
  total_kobo: kobo,
  paid_kobo: kobo,
  payments: z.array(z.object({ on: z.iso.date(), method: z.enum(['transfer', 'cash', 'cheque', 'credit']), reference: z.string().nullable(), amount_kobo: kobo })).min(1),
  paid_in_full_on: z.iso.date(),
  made_at: z.iso.datetime({ offset: true }),
})
export type Receipt = z.input<typeof receiptSchema>

const methodWords = { transfer: 'Bank transfer', cash: 'Cash', cheque: 'Cheque', credit: 'Credit' } as const
const text = (value: string | null | undefined): string => value ?? ''
const onDay = (date: string): string => day.format(new Date(`${date}T12:00:00Z`))

export const receiptTitle = (invoiceNumber: string): string => `Receipt for ${invoiceNumber}`

export const renderReceipt = async (given: Receipt, assets: Assets): Promise<Uint8Array<ArrayBuffer>> => {
  const receipt = receiptSchema.parse(given)
  const pdf = await PDFDocument.create()
  pdf.registerFontkit(fontkit)
  const regular = await pdf.embedFont(assets.regular, { subset: true })
  const bold = await pdf.embedFont(assets.bold, { subset: true })
  const logo = await pdf.embedPng(assets.logo)
  pdf.setTitle(receiptTitle(receipt.invoice_number))
  pdf.setProducer('Charis platform')
  pdf.setCreator('Charis platform')
  pdf.setCreationDate(new Date(receipt.made_at))
  pdf.setModificationDate(new Date(receipt.made_at))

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
  right('RECEIPT', width - margin, bold, 24)
  y -= 40
  right('Paid in full', width - margin, bold, 14)
  y -= 20
  block(`${receiptTitle(receipt.invoice_number)}. Paid in full on ${onDay(receipt.paid_in_full_on)}. Nothing is owed on this invoice.`, margin, inner, bold, 11)
  y -= 8
  rule()

  const pairs: readonly (readonly [string, string])[] = [
    ['Invoice number', receipt.invoice_number], ...(receipt.lpo_number === null ? [] : [['LPO number', receipt.lpo_number] as const]),
    ['Account reference', receipt.account.account_ref], ['Paid in full on', onDay(receipt.paid_in_full_on)], ['Receipt date', day.format(new Date(receipt.made_at))],
  ]
  for (const [label, value] of pairs) {
    put(label, margin, regular, 10, soft)
    block(value, margin + 120, inner - 120, bold, 10)
    y -= 2
  }
  y -= 6
  rule()

  const columns: readonly (readonly [string, readonly string[]])[] = [
    ['From', [receipt.seller.legal_name, text(receipt.seller.rc_number), tinWords(receipt.charis_tin), text(receipt.seller.address), phoneWords(receipt.seller.phone), text(receipt.seller.email)].filter((row) => row !== '')],
    ['Received from', [receipt.account.name, receipt.account.contact_name, receipt.account.billing_address, receipt.account.state, phoneWords(receipt.account.phone), text(receipt.account.email)].filter((row) => row !== '')],
    ['Branch', [[receipt.branch.name, text(receipt.branch.branch_label)].filter((row) => row !== '').join(', '), receipt.branch.address, [text(receipt.branch.town), text(receipt.branch.state)].filter((row) => row !== '').join(', ')].filter((row) => row !== '')],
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

  const edges = { method: margin + 100, reference: margin + 250, amount: width - margin }
  const heading = (): void => {
    put('Date', margin, regular, 10, soft)
    put('Method', edges.method, regular, 10, soft)
    put('Reference', edges.reference, regular, 10, soft)
    right('Amount', edges.amount, regular, 10)
    y -= 18
  }
  block('Payments received', margin, inner, bold, 11)
  y -= 4
  heading()
  for (const payment of receipt.payments) {
    const reference = wrap(payment.method === 'credit' ? `From ${text(payment.reference)}` : payment.reference ?? 'None', regular, 10, edges.amount - edges.reference - 110)
    if (y - reference.length * 14 - 4 < margin) {
      room(height)
      heading()
    }
    put(onDay(payment.on), margin, regular, 10)
    put(methodWords[payment.method], edges.method, regular, 10)
    right(money(payment.amount_kobo), edges.amount, regular, 10)
    for (const row of reference) {
      put(row, edges.reference, regular, 10)
      y -= 14
    }
    y -= 4
  }
  room(100)
  rule()
  const amount = (label: string, value: string, font: PDFFont, size: number): void => {
    room(size + 8)
    put(label, margin + 260, font, size)
    right(value, edges.amount, font, size)
    y -= size + 8
  }
  amount('Invoice total', money(receipt.total_kobo), regular, 10)
  amount('Total paid', money(receipt.paid_kobo), bold, 14)
  amount('Amount due', money(0), regular, 10)
  y -= 12
  room(40)
  block(`Charis received ${money(receipt.paid_kobo)} for invoice ${receipt.invoice_number}. Paid in full on ${onDay(receipt.paid_in_full_on)}. Thank you.`, margin, inner, regular, 10, soft)
  const bytes = await pdf.save({ useObjectStreams: false })
  return new Uint8Array(bytes)
}
