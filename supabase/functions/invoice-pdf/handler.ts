import { z } from 'zod'
import { callDatabase, download, parseJson, readServer, readToken, reply, sameSecret, upload, type Env, type Server } from '../_shared/server.ts'
import { receiptSchema, renderReceipt } from './receipt.ts'
import { render, snapshotSchema, type Assets } from './render.ts'
import { renderSupermarket, supermarketSchema } from './supermarket.ts'

export type Dependencies = Readonly<{ env: Env; timeoutMs: number; assets: () => Promise<Assets> }>

const requestSchema = z.object({ id: z.uuid(), action: z.enum(['make', 'download', 'remake', 'receipt']).default('make'), kind: z.enum(['distributor', 'supermarket']).default('distributor') })

type Kind = 'distributor' | 'supermarket'

const names = {
  distributor: { read: 'invoice_for_pdf', finish: 'finish_invoice_pdf', make: 'can_make_invoice_pdf', download: 'can_read_invoice', path: (id: string): string => `${id}.pdf` },
  supermarket: { read: 'sm_invoice_for_pdf', finish: 'finish_sm_invoice_pdf', make: 'can_make_sm_invoice_pdf', download: 'can_read_sm_invoice', path: (id: string): string => `sm/${id}.pdf` },
} as const

const hex = (bytes: Uint8Array): string => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')

const draw = (kind: Kind, saved: unknown, assets: Assets): { ready: boolean; bytes: () => Promise<Uint8Array<ArrayBuffer>> } => {
  if (kind === 'supermarket') {
    const invoice = supermarketSchema.parse(saved)
    return { ready: invoice.pdf_status === 'ready', bytes: () => renderSupermarket(invoice, assets) }
  }
  const invoice = snapshotSchema.parse(saved)
  return { ready: invoice.pdf_status === 'ready', bytes: () => render(invoice, assets) }
}

const receipt = async (server: Server, id: string, token: string, { timeoutMs, assets }: Dependencies): Promise<Uint8Array<ArrayBuffer> | number> => {
  if (await callDatabase(server, { name: 'can_read_sm_receipt', args: { id }, token }, timeoutMs) !== true) return 403
  const saved = await callDatabase(server, { name: 'sm_receipt_for_pdf', args: { id } }, timeoutMs)
  if (saved === null || saved === undefined) return 409
  return renderReceipt(receiptSchema.parse(saved), await assets())
}

const make = async (server: Server, kind: Kind, id: string, { timeoutMs, assets }: Dependencies, remake = false): Promise<number> => {
  const saved = await callDatabase(server, { name: names[kind].read, args: { id } }, timeoutMs)
  if (saved === null || saved === undefined) return 404
  const drawing = draw(kind, saved, await assets())
  if (drawing.ready !== remake) return remake ? 409 : 204
  const path = names[kind].path(id)
  if (await download(server, 'invoices', path, timeoutMs) === null) {
    await upload(server, 'invoices', path, await drawing.bytes(), 'application/pdf', timeoutMs)
  }
  const stored = await download(server, 'invoices', path, timeoutMs)
  if (stored === null) throw new Error('the stored PDF was not found')
  const sha256 = hex(new Uint8Array(await crypto.subtle.digest('SHA-256', stored)))
  await callDatabase(server, { name: remake ? 'finish_sm_invoice_remake' : names[kind].finish, args: { id, sha256 } }, timeoutMs)
  return 204
}

export const handle = async (request: Request, dependencies: Dependencies): Promise<Response> => {
  const server = readServer(dependencies.env)
  if (server === null) return reply(request, null, 500)
  if (request.method === 'OPTIONS') return reply(request, server, 204)
  if (request.method !== 'POST') return reply(request, server, 401)
  const fromDatabase = await sameSecret(request.headers.get('x-webhook-secret') ?? '', server.WEBHOOK_SECRET)
  const token = readToken(request)
  if (!fromDatabase && token === null) return reply(request, server, 401)
  const body = requestSchema.safeParse(parseJson(await request.text()))
  if (!body.success) return reply(request, server, 400)
  const { id, action, kind } = body.data
  try {
    if (action === 'receipt') {
      if (fromDatabase || token === null || kind !== 'supermarket') return reply(request, server, 403)
      const made = await receipt(server, id, token, dependencies)
      return typeof made === 'number' ? reply(request, server, made) : reply(request, server, 200, made, { 'content-type': 'application/pdf', 'content-disposition': 'attachment; filename="receipt.pdf"' })
    }
    if (action === 'remake') return fromDatabase && kind === 'supermarket' ? reply(request, server, await make(server, kind, id, dependencies, true)) : reply(request, server, 403)
    if (!fromDatabase) {
      const allowed = await callDatabase(server, { name: action === 'make' ? names[kind].make : names[kind].download, args: { id }, ...(token === null ? {} : { token }) }, dependencies.timeoutMs)
      if (allowed !== true) return reply(request, server, 403)
      if (action === 'download') {
        const bytes = await download(server, 'invoices', names[kind].path(id), dependencies.timeoutMs)
        return bytes === null ? reply(request, server, 404) : reply(request, server, 200, bytes, { 'content-type': 'application/pdf', 'content-disposition': 'attachment; filename="invoice.pdf"' })
      }
    } else if (action !== 'make') return reply(request, server, 403)
    return reply(request, server, await make(server, kind, id, dependencies))
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'invoice-pdf stopped')
    return reply(request, server, 500)
  }
}
