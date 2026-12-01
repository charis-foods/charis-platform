import { createHash, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from 'vitest'
import { z } from 'zod'
import { handle } from '../../supabase/functions/invoice-pdf/handler.ts'
import { render, type Assets, type Snapshot } from '../../supabase/functions/invoice-pdf/render.ts'
import { createUser, local, makeStaff, newEmail, removeEverythingFor, signIn, sql, type TestUser } from '../auth/local'
import { placeOrder, newDistributor } from '../auth/orders'

const folder = new URL('../../supabase/functions/invoice-pdf/', import.meta.url)
const file = (name: string): Uint8Array => new Uint8Array(readFileSync(new URL(name, folder)))
const assets: Assets = { regular: file('Nunito-Regular.ttf'), bold: file('Nunito-Bold.ttf'), logo: file('CharisLogo.png') }

const readText = async (bytes: Uint8Array): Promise<readonly string[]> => {
  const document = await getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise
  const pages: string[] = []
  for (let n = 1; n <= document.numPages; n += 1) {
    const content = await (await document.getPage(n)).getTextContent()
    pages.push(content.items.map((item) => ('str' in item ? item.str : '')).join(' ').replace(/\s+/g, ' '))
  }
  return pages
}

const sample: Snapshot = {
  id: randomUUID(), order_number: 'CHR-ORD-00456', invoice_number: 'CHR-INV-00456', version_no: 1, issued_at: '2026-09-30T23:30:00+00:00',
  buyer: { dealer_ref: 'CHR-D-00123', contact_name: 'Ọlúfẹ́mi Adé', business_name: 'Adé & Sons', email: 'a@example.test', phone: '08031234567' },
  seller: { legal_name: 'TEST SELLER', rc_number: 'TEST-RC', address: 'TEST address', phone: '08000000000', email: 'c@example.test' },
  address: { delivery_address: '14 Test Street', city_lga: 'Ikeja', state: 'Lagos' }, lead_time_days: 7,
  subtotal_kobo: 162000000, delivery_charge_kobo: 2500000, total_kobo: 164500000, adjustment_kobo: 0, adjustment_reason: null, received_kobo: 0,
  bank: { bank_name: 'TEST BANK', account_name: 'TEST Charis account', account_number: '0123456789' }, pdf_status: 'pending',
  items: [{ product_name: 'Syrup', variant_label: '500 ml', ordering_unit: 'carton', units_per_ordering_unit: 12, unit_price_kobo: 4800000, qty: 10, line_total_kobo: 48000000 },
    { product_name: 'Oats', variant_label: '1 kg', ordering_unit: 'unit', units_per_ordering_unit: 1, unit_price_kobo: 5700000, qty: 20, line_total_kobo: 114000000 }],
}
const textOf = async (changes: Partial<Snapshot> = {}): Promise<string> => (await readText(await render({ ...sample, ...changes }, assets))).join(' ')

test('the PDF shows everything the invoice needs', async () => {
  const text = await textOf()
  for (const part of ['INVOICE', 'Unpaid', 'Check the portal before paying. This invoice may have been replaced.', 'CHR-INV-00456', 'CHR-ORD-00456', 'CHR-D-00123', '1 October 2026', 'TEST SELLER', 'TEST-RC', 'TEST address',
    'Adé & Sons', 'Ọlúfẹ́mi Adé', '08031234567', 'a@example.test', '14 Test Street', 'Ikeja, Lagos', 'Syrup, 500 ml', 'Carton of 12', 'Oats, 1 kg', 'Unit', '₦48,000.00', '₦480,000.00', '₦1,140,000.00', 'Subtotal ₦1,620,000.00', 'Delivery ₦25,000.00',
    'Invoice total ₦1,645,000.00', 'Amount due ₦1,645,000.00', 'TEST BANK', 'TEST Charis account', '0123456789', 'CHR-D-00123 CHR-INV-00456', 'at least 7 days after Charis confirms payment. The lead time in force when payment is confirmed applies.']) expect(text.normalize('NFC')).toContain(part.normalize('NFC'))
  expect(text).not.toMatch(/Received|Agreed adjustment|VAT|tax|discount/i)
})

test('part paid shows what was received and what is due', async () => {
  const text = await textOf({ version_no: 2, received_kobo: 154500000 })
  for (const part of ['Part paid', 'Version 2', 'Received ₦1,545,000.00', 'Amount due ₦100,000.00', '0123456789']) expect(text).toContain(part)
})

test('with nothing due it says Paid and shows no account', async () => {
  const text = await textOf({ total_kobo: 154500000, adjustment_kobo: -10000000, adjustment_reason: 'Agreed by phone on 1 October', received_kobo: 154500000 })
  for (const part of ['Paid', 'Agreed adjustment -₦100,000.00', 'Agreed by phone on 1 October', 'Invoice total ₦1,545,000.00', 'Amount due ₦0.00']) expect(text).toContain(part)
  expect(text).not.toMatch(/0123456789|TEST BANK|TEST Charis account|Unpaid|Part paid|Pay this exact/)
})

test('long names and many lines stay on the page', async () => {
  const long = 'W'.repeat(160)
  const items = Array.from({ length: 60 }, (_, n) => ({ product_name: `Product ${String(n)} ${'word '.repeat(12)}`, variant_label: '500 ml', ordering_unit: 'carton' as const, units_per_ordering_unit: 12, unit_price_kobo: 4800000, qty: 10, line_total_kobo: 48000000 }))
  const bytes = await render({ ...sample, buyer: { ...sample.buyer, business_name: long }, address: { ...sample.address, delivery_address: 'x'.repeat(300) }, bank: { ...sample.bank, account_name: long }, items }, assets)
  const document = await getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise
  expect(document.numPages).toBeGreaterThan(2)
  const found = new Set<string>()
  for (let n = 1; n <= document.numPages; n += 1) {
    for (const item of (await (await document.getPage(n)).getTextContent()).items) {
      if (!('str' in item) || item.str.trim() === '') continue
      const place = z.array(z.number()).length(6).parse(item.transform)
      expect((place[4] ?? 0) + item.width).toBeLessThanOrEqual(595.28 - 40)
      expect(place[4]).toBeGreaterThanOrEqual(40)
      expect(place[5]).toBeGreaterThanOrEqual(36)
      const match = /Product (\d+)/.exec(item.str)
      if (match?.[1] !== undefined) found.add(match[1])
    }
  }
  expect(found.size).toBe(60)
})

test('every letter has a shape in the font, the naira sign included', async () => {
  const bytes = await render({ ...sample, buyer: { ...sample.buyer, business_name: '₦ Ọ Ẹ Ṣ ọ ẹ ṣ á à é ì ó ù ń' } }, assets)
  const text = (await readText(bytes)).join(' ')
  expect(text.normalize('NFC')).toContain('₦ Ọ Ẹ Ṣ ọ ẹ ṣ á à é ì ó ù ń')
})

test('the logo is a small copy in the same proportions, so each PDF stays light', async () => {
  const size = (bytes: Uint8Array): readonly [number, number] => { const view = new DataView(bytes.buffer, bytes.byteOffset); return [view.getUint32(16), view.getUint32(20)] }
  const svg = readFileSync('brand/CharisLogo.svg', 'utf8')
  const inside = Buffer.from(/data:image\/png;base64,([^"]+)/.exec(svg)?.[1] ?? '', 'base64')
  const [wide, high] = size(new Uint8Array(inside))
  expect(size(assets.logo)).toEqual([318, Math.round((318 * high) / wide)])
  expect((await render(sample, assets)).length).toBeLessThan(50_000)
})

const secret = 'test-webhook-secret-for-the-handler'
type Env = Readonly<Record<string, string | undefined>>
const base: Env = {
  WEBHOOK_SECRET: secret, SUPABASE_URL: local.apiUrl, SUPABASE_SECRET_KEYS: JSON.stringify({ default: local.secretKey }), SUPABASE_PUBLISHABLE_KEYS: JSON.stringify({ default: local.publishableKey }),
  APP_ENV: 'local', PORTAL_URL: 'http://localhost:5173', ADMIN_URL: 'http://localhost:5174',
}
const ask = (body: string, headers: Readonly<Record<string, string>> = { 'x-webhook-secret': secret }, changes: Env = {}, method = 'POST'): Promise<Response> => {
  const env: Env = { ...base, ...changes }
  return handle(new Request('http://function.test/', { method, headers, body: method === 'GET' || method === 'OPTIONS' ? null : body }), { env: (name) => env[name], timeoutMs: 5000, assets: () => Promise.resolve(assets) })
}
const make = (id: string, headers?: Readonly<Record<string, string>>): Promise<Response> => ask(JSON.stringify({ id }), headers)
const bearer = (token: string): Readonly<Record<string, string>> => ({ authorization: `Bearer ${token}` })
const get = (id: string, token: string): Promise<Response> => ask(JSON.stringify({ id, action: 'download' }), bearer(token))

beforeEach(() => { vi.spyOn(console, 'error').mockReturnValue(undefined) })
afterEach(() => { vi.restoreAllMocks() })

const url = (value: string): void => { sql(`select vault.update_secret((select id from vault.secrets where name = 'invoice_pdf_url'), '${value}')`) }
const stopAutomatic = (): void => {
  const was = sql(`select decrypted_secret from vault.decrypted_secrets where name = 'invoice_pdf_url'`)
  onTestFinished(() => { url(was) })
  url('http://supabase_kong_charis:9/none')
}
const person = async (): Promise<TestUser> => {
  const email = newEmail()
  onTestFinished(() => { removeEverythingFor(email) })
  return createUser(email)
}
const staffToken = async (): Promise<string> => {
  const user = await person()
  makeStaff(user)
  return signIn(user)
}
const invoice = (order: string): string => z.uuid().parse(sql(`select id from public.invoices where order_id = '${order}' and superseded_at is null`))
const state = (id: string): string => sql(`select pdf_status || ':' || coalesce(pdf_sha256, '-') from public.invoices where id = '${id}'`)
const buyer = async (): Promise<Readonly<{ token: string; invoice: string; order: string; email: string }>> => {
  const distributor = await newDistributor((email) => { onTestFinished(() => { removeEverythingFor(email) }) })
  const order = await placeOrder(distributor)
  return { token: distributor.token, email: distributor.email, order, invoice: invoice(order) }
}

test('the database makes the PDF, and the owner downloads the same bytes', async () => {
  stopAutomatic()
  const mine = await buyer()
  expect((await make(mine.invoice)).status).toBe(204)
  const response = await get(mine.invoice, mine.token)
  expect(response.status).toBe(200)
  expect([response.headers.get('content-type'), response.headers.get('cache-control'), response.headers.get('x-content-type-options')]).toEqual(['application/pdf', 'no-store', 'nosniff'])
  const bytes = new Uint8Array(await response.arrayBuffer())
  expect(state(mine.invoice)).toBe(`ready:${createHash('sha256').update(bytes).digest('hex')}`)
  const snapshot = z.object({ order_number: z.string(), invoice_number: z.string(), total: z.string() }).parse(JSON.parse(sql(`select row_to_json(x) from (select order_number, invoice_number, trim(to_char(total_kobo / 100.0, '999,999,999.00')) as total from public.orders where id = '${mine.order}') x`)))
  const text = (await readText(bytes)).join(' ')
  for (const part of [snapshot.order_number, snapshot.invoice_number, `Amount due ₦${snapshot.total}`, 'TEST Charis account', '0000000000']) expect(text).toContain(part)
})

test('two calls at once, and a call after a lost reply, keep one file and one email', async () => {
  stopAutomatic()
  const mine = await buyer()
  expect((await Promise.all(Array.from({ length: 4 }, () => make(mine.invoice)))).map(({ status }) => status)).toEqual([204, 204, 204, 204])
  const before = state(mine.invoice)
  expect((await make(mine.invoice)).status).toBe(204)
  expect(state(mine.invoice)).toBe(before)
  expect(sql(`select count(*) from public.notification_jobs where order_id = '${mine.order}' and template = 'invoice_ready'`)).toBe('1')
})

test('if saving the result is lost, the next call finishes with the file already stored', async () => {
  stopAutomatic()
  const mine = await buyer()
  const real = globalThis.fetch
  const lost = vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => z.string().parse(input).endsWith('finish_invoice_pdf') ? Promise.reject(new Error('lost')) : real(input, init))
  expect((await make(mine.invoice)).status).toBe(500)
  expect(state(mine.invoice)).toBe('pending:-')
  lost.mockRestore()
  const first = sql(`select updated_at from storage.objects where bucket_id = 'invoices' and name = '${mine.invoice}.pdf'`)
  expect((await make(mine.invoice)).status).toBe(204)
  expect(sql(`select updated_at from storage.objects where bucket_id = 'invoices' and name = '${mine.invoice}.pdf'`)).toBe(first)
  expect(state(mine.invoice)).toMatch(/^ready:/)
})

test('Retry is for the owner and staff only, and only while it is not ready', async () => {
  stopAutomatic()
  const [mine, other] = [await buyer(), await buyer()]
  const nobody = await signIn(await person())
  expect((await make(mine.invoice, bearer(other.token))).status).toBe(403)
  expect((await make(mine.invoice, bearer(nobody))).status).toBe(403)
  expect(state(mine.invoice)).toBe('pending:-')
  expect((await make(mine.invoice, bearer(mine.token))).status).toBe(204)
  expect((await make(mine.invoice, bearer(mine.token))).status).toBe(403)
  expect((await make(other.invoice, bearer(await staffToken()))).status).toBe(204)
})

test('only the owner and staff download', async () => {
  stopAutomatic()
  const [mine, other] = [await buyer(), await buyer()]
  await make(mine.invoice)
  const nobody = await signIn(await person())
  expect([(await get(mine.invoice, mine.token)).status, (await get(mine.invoice, await staffToken())).status, (await get(mine.invoice, other.token)).status, (await get(mine.invoice, nobody)).status]).toEqual([200, 200, 403, 403])
  sql(`delete from auth.sessions where user_id = (select user_id from public.distributors where email = '${mine.email}')`)
  expect((await get(mine.invoice, mine.token)).status).toBe(403)
})

test.each([
  ['nothing', {}], ['a wrong secret', { 'x-webhook-secret': `${secret}x` }], ['the server key as a session', { authorization: `Bearer ${local.secretKey}` }], ['the browser key as a session', { authorization: `Bearer ${local.publishableKey}` }], ['no scheme', { authorization: 'a.b.c' }],
] as const)('refused: %s', async (_name, headers) => {
  expect((await make(randomUUID(), { ...headers })).status).toBe(401)
})

test('a made-up session is refused', async () => {
  expect((await make(randomUUID(), bearer('aaaa.bbbb.cccc'))).status).toBe(403)
})

test('the webhook secret cannot download', async () => {
  expect((await ask(JSON.stringify({ id: randomUUID(), action: 'download' }))).status).toBe(403)
})

test.each(['', 'x', '[]', '{}', '{"id":"x"}', '{"id":5}', `{"id":"${randomUUID()}","action":"delete"}`])('a bad request is refused: %s', async (body) => {
  expect((await ask(body)).status).toBe(400)
})

test('an unknown invoice is not found, and GET is refused', async () => {
  expect((await make(randomUUID())).status).toBe(404)
  expect((await ask('', {}, {}, 'GET')).status).toBe(401)
})

test.each(Object.keys(base))('without %s the function stops', async (name) => {
  expect((await ask(JSON.stringify({ id: randomUUID() }), undefined, { [name]: undefined })).status).toBe(500)
  expect((await ask(JSON.stringify({ id: randomUUID() }), undefined, { [name]: '' })).status).toBe(500)
})

test.each([{ WEBHOOK_SECRET: 'short' }, { SUPABASE_SECRET_KEYS: '{"default":"eyJold"}' }, { SUPABASE_PUBLISHABLE_KEYS: '{"default":"eyJold"}' }, { SUPABASE_SECRET_KEYS: '{}' }, { SUPABASE_SECRET_KEYS: 'x' }, { SUPABASE_URL: 'ftp://x.test' }, { APP_ENV: 'staging' }])('settings refused: %o', async (changes) => {
  expect((await ask(JSON.stringify({ id: randomUUID() }), { 'x-webhook-secret': changes.WEBHOOK_SECRET ?? secret }, changes)).status).toBe(500)
})

test('GET is refused even with the secret', async () => {
  expect((await ask('', { 'x-webhook-secret': secret }, {}, 'GET')).status).toBe(401)
})

test.each([['http://localhost:5173', 'local', true], ['http://localhost:4174', 'local', true], ['http://localhost:4174', 'production', false], ['https://example.test', 'local', false], ['https://localhost.example.test', 'local', false]] as const)('pages at %s in %s: %s', async (origin, env, allowed) => {
  const response = await ask('', { origin }, { APP_ENV: env }, 'OPTIONS')
  expect([response.status, response.headers.get('access-control-allow-origin')]).toEqual([204, allowed ? origin : null])
})

test('the real function makes the PDF by itself', async () => {
  const mine = await buyer()
  const end = Date.now() + 25_000
  while (!state(mine.invoice).startsWith('ready') && Date.now() < end) await new Promise((resolve) => setTimeout(resolve, 300))
  expect(state(mine.invoice)).toMatch(/^ready:[0-9a-f]{64}$/)
  const response = await fetch(`${local.apiUrl}/functions/v1/invoice-pdf`, { method: 'POST', headers: { authorization: `Bearer ${mine.token}`, 'content-type': 'application/json' }, body: JSON.stringify({ id: mine.invoice, action: 'download' }) })
  expect(response.status).toBe(200)
  const text = (await readText(new Uint8Array(await response.arrayBuffer()))).join(' ')
  expect(text).toContain('₦')
  expect(text).toContain('TEST Charis account')
}, 40_000)

test.each(['invoices', 'receipts'])('files in %s cannot be opened by address', async (bucket) => {
  const mine = await buyer()
  for (const path of [`object/public/${bucket}/${mine.invoice}.pdf`, `object/${bucket}/${mine.invoice}.pdf`, `object/authenticated/${bucket}/${mine.invoice}.pdf`]) {
    for (const headers of [{}, { apikey: local.publishableKey }, { apikey: local.publishableKey, authorization: `Bearer ${mine.token}` }]) expect((await fetch(`${local.apiUrl}/storage/v1/${path}`, { headers })).status).toBeGreaterThanOrEqual(400)
  }
})
