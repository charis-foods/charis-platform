import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from 'vitest'
import { handle } from '../../supabase/functions/invoice-pdf/handler.ts'
import type { Assets } from '../../supabase/functions/invoice-pdf/render.ts'
import { createUser, local, makeStaff, newEmail, removeEverythingFor, sql, staffSignIn } from '../auth/local'

const folder = new URL('../../supabase/functions/invoice-pdf/', import.meta.url)
const file = (name: string): Uint8Array => new Uint8Array(readFileSync(new URL(name, folder)))
const assets: Assets = { regular: file('Nunito-Regular.ttf'), bold: file('Nunito-Bold.ttf'), logo: file('CharisLogo.png') }

const secret = 'test-webhook-secret-for-the-receipt'
const env: Readonly<Record<string, string>> = {
  WEBHOOK_SECRET: secret, SUPABASE_URL: local.apiUrl, SUPABASE_SECRET_KEYS: JSON.stringify({ default: local.secretKey }), SUPABASE_PUBLISHABLE_KEYS: JSON.stringify({ default: local.publishableKey }),
  APP_ENV: 'local', PORTAL_URL: 'http://localhost:5173', ADMIN_URL: 'http://localhost:5174',
}
const ask = (body: Readonly<Record<string, string>>, headers: Readonly<Record<string, string>>): Promise<Response> =>
  handle(new Request('http://function.test/', { method: 'POST', headers, body: JSON.stringify(body) }), { env: (name) => env[name], timeoutMs: 5000, assets: () => Promise.resolve(assets) })

beforeEach(() => { vi.spyOn(console, 'error').mockReturnValue(undefined) })
afterEach(() => { vi.restoreAllMocks() })

const seed = (): Readonly<{ order: string; pay: (kobo: number, ref: string) => void }> => {
  const [order, account, outlet, invoice] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()]
  onTestFinished(() => {
    sql(`begin;
      set local session_replication_role = replica;
      delete from public.sm_events where order_id = '${order}';
      delete from public.sm_payments where order_id = '${order}';
      delete from public.sm_invoices where order_id = '${order}';
      delete from public.sm_orders where id = '${order}';
      delete from public.sm_accounts where id = '${account}';
      delete from public.outlets where id = '${outlet}';
      commit;`)
  })
  const line = { product_name: 'Premium Date Fruit Syrup', variant_label: '500 ml', ordering_unit: 'carton', units_per_ordering_unit: 12, qty: 2, sm_unit_price_kobo: 1400000, line_total_kobo: 2800000, margin_kobo: 800000 }
  sql(`begin;
    set local session_replication_role = replica;
    insert into public.outlets (id, name, status, created_at, updated_at) values ('${outlet}', 'Receipt Branch', 'draft', now(), now());
    insert into public.sm_accounts (id, name, billing_mode, contact_name, phone_e164, billing_address, state, created_at, updated_at) values ('${account}', 'Receipt ${account.slice(0, 8)}', 'branch', 'Mr Obi', '+2348010000009', '5 Trans Amadi', 'Rivers', now(), now());
    insert into public.sm_orders (id, account_id, outlet_id, idempotency_key, request_hash, delivery_charge_kobo, distributor_part_kobo, account_snapshot, branch_snapshot, seller_snapshot, entered_by, status, delivered_on, received_by, created_at, updated_at, lpo_number)
      values ('${order}', '${account}', '${outlet}', gen_random_uuid(), 'seed', 0, 0,
        '{"account_ref": "CHR-S-09998", "name": "Receipt Supermarket", "contact_name": "Mr Obi", "phone": "+2348010000009", "email": null, "billing_address": "5 Trans Amadi", "state": "Rivers"}',
        '{"name": "Receipt Branch", "branch_label": null, "address": "9 Market Road", "town": "Port Harcourt", "state": "Rivers", "phone": null}',
        '{"legal_name": "TEST SELLER", "rc_number": "TEST-RC", "address": null, "phone": "+2348031234599", "email": null}', (select user_id from public.admins limit 1), 'delivered', '2026-12-01', 'Mr Obi', now(), now(), 'LPO-RCPT-1');
    insert into public.sm_invoices (id, order_id, version_no, issued_at, cancelled, lines, total_kobo, margin_kobo, received_at_issue_kobo, written_off_at_issue_kobo, lpo_number)
      values ('${invoice}', '${order}', 1, now(), false, '${JSON.stringify([line])}', 2800000, 800000, 0, 0, 'LPO-RCPT-1');
    commit;`)
  const pay = (kobo: number, ref: string): void => {
    sql(`insert into public.sm_payments (order_id, method, received_on, amount_kobo, bank_txn_ref, ref_key, bank_checked, by, at)
      values ('${order}', 'transfer', '2026-12-02', ${String(kobo)}, '${ref}', '${ref}', true, (select user_id from public.admins limit 1), now())`)
  }
  return { order, pay }
}

const staffToken = async (): Promise<string> => {
  const email = newEmail()
  onTestFinished(() => { removeEverythingFor(email) })
  const staff = await createUser(email)
  makeStaff(staff)
  return staffSignIn(staff)
}

const textOf = async (bytes: ArrayBuffer): Promise<string> => {
  const document = await getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise
  const content = await (await document.getPage(1)).getTextContent()
  return content.items.map((item) => ('str' in item ? item.str : '')).join(' ').replace(/\s+/g, ' ')
}

test('staff get a receipt only once the invoice is paid in full', async () => {
  const { order, pay } = seed()
  const token = await staffToken()
  const staff = { authorization: `Bearer ${token}` }
  expect((await ask({ id: order, kind: 'supermarket', action: 'receipt' }, staff)).status).toBe(403)
  pay(1000000, 'FT-RCPT-A')
  expect((await ask({ id: order, kind: 'supermarket', action: 'receipt' }, staff)).status).toBe(403)
  pay(1800000, 'FT-RCPT-B')
  const reply = await ask({ id: order, kind: 'supermarket', action: 'receipt' }, staff)
  expect(reply.status).toBe(200)
  expect(reply.headers.get('content-type')).toBe('application/pdf')
  expect(reply.headers.get('content-disposition')).toBe('attachment; filename="receipt.pdf"')
  expect(reply.headers.get('cache-control')).toBe('no-store')
  const text = await textOf(await reply.arrayBuffer())
  for (const part of ['RECEIPT', 'Paid in full', 'LPO number LPO-RCPT-1', 'FT-RCPT-A', 'FT-RCPT-B', 'Total paid ₦28,000.00', 'Paid in full on 2 December 2026', 'Receipt Supermarket']) expect(text).toContain(part)
})

test('a receipt is never given to the database webhook, without a session, or for a distributor invoice', async () => {
  const { order, pay } = seed()
  pay(2800000, 'FT-RCPT-C')
  const token = await staffToken()
  expect((await ask({ id: order, kind: 'supermarket', action: 'receipt' }, { 'x-webhook-secret': secret })).status).toBe(403)
  expect((await ask({ id: order, kind: 'supermarket', action: 'receipt' }, {})).status).toBe(401)
  expect((await ask({ id: order, kind: 'distributor', action: 'receipt' }, { authorization: `Bearer ${token}` })).status).toBe(403)
  expect((await ask({ id: order, kind: 'supermarket', action: 'receipt' }, { authorization: 'Bearer not-a-token' })).status).toBe(401)
})
