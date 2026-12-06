import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from 'vitest'
import { z } from 'zod'
import { handle } from '../../supabase/functions/invoice-pdf/handler.ts'
import type { Assets } from '../../supabase/functions/invoice-pdf/render.ts'
import { createUser, local, makeStaff, newEmail, removeEverythingFor, restoreVault, setVault, sql, staffSignIn } from '../auth/local'

const folder = new URL('../../supabase/functions/invoice-pdf/', import.meta.url)
const file = (name: string): Uint8Array => new Uint8Array(readFileSync(new URL(name, folder)))
const assets: Assets = { regular: file('Nunito-Regular.ttf'), bold: file('Nunito-Bold.ttf'), logo: file('CharisLogo.png') }

const secret = 'test-webhook-secret-for-the-remake'
const env: Readonly<Record<string, string>> = {
  WEBHOOK_SECRET: secret, SUPABASE_URL: local.apiUrl, SUPABASE_SECRET_KEYS: JSON.stringify({ default: local.secretKey }), SUPABASE_PUBLISHABLE_KEYS: JSON.stringify({ default: local.publishableKey }),
  APP_ENV: 'local', PORTAL_URL: 'http://localhost:5173', ADMIN_URL: 'http://localhost:5174',
}
const ask = (body: Readonly<Record<string, string>>, headers: Readonly<Record<string, string>> = { 'x-webhook-secret': secret }): Promise<Response> =>
  handle(new Request('http://function.test/', { method: 'POST', headers, body: JSON.stringify(body) }), { env: (name) => env[name], timeoutMs: 5000, assets: () => Promise.resolve(assets) })

beforeEach(() => { vi.spyOn(console, 'error').mockReturnValue(undefined) })
afterEach(() => { vi.restoreAllMocks() })

const seed = (): string => {
  onTestFinished(() => { restoreVault('invoice_pdf_url') })
  setVault('invoice_pdf_url', 'http://supabase_kong_charis:9/none')
  const [order, account, outlet, invoice] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()]
  onTestFinished(() => {
    sql(`begin;
      set local session_replication_role = replica;
      set local storage.allow_delete_query = 'true';
      delete from storage.objects where bucket_id = 'invoices' and name = 'sm/${invoice}.pdf';
      delete from public.sm_events where order_id = '${order}';
      delete from public.sm_invoices where order_id = '${order}';
      delete from public.sm_orders where id = '${order}';
      delete from public.sm_accounts where id = '${account}';
      delete from public.outlets where id = '${outlet}';
      commit;`)
  })
  const line = { product_name: 'Premium Date Fruit Syrup', variant_label: '500 ml', ordering_unit: 'carton', units_per_ordering_unit: 12, qty: 2, sm_unit_price_kobo: 1400000, line_total_kobo: 2800000, margin_kobo: 800000 }
  sql(`begin;
    insert into public.outlets (id, name, status, created_at, updated_at) values ('${outlet}', 'Remake Branch', 'draft', now(), now());
    insert into public.sm_accounts (id, name, billing_mode, contact_name, phone_e164, billing_address, state, created_at, updated_at) values ('${account}', 'Remake ${account.slice(0, 8)}', 'branch', 'Mr Obi', '+2348010000009', '5 Trans Amadi', 'Rivers', now(), now());
    insert into public.sm_orders (id, account_id, outlet_id, idempotency_key, request_hash, delivery_charge_kobo, distributor_part_kobo, account_snapshot, branch_snapshot, seller_snapshot, entered_by, status, created_at, updated_at)
      values ('${order}', '${account}', '${outlet}', gen_random_uuid(), 'seed', 0, 0,
        '{"account_ref": "CHR-S-09999", "name": "Remake Supermarket", "contact_name": "Mr Obi", "phone": "+2348010000009", "email": null, "billing_address": "5 Trans Amadi", "state": "Rivers"}',
        '{"name": "Remake Branch", "branch_label": null, "address": "9 Market Road", "town": "Port Harcourt", "state": "Rivers", "phone": null}',
        '{"legal_name": "TEST SELLER", "rc_number": null, "address": null, "phone": "+2348031234599", "email": null}', (select user_id from public.admins limit 1), 'cancelled', now(), now());
    insert into public.sm_invoices (id, order_id, version_no, issued_at, cancelled, lines, total_kobo, margin_kobo, received_at_issue_kobo, written_off_at_issue_kobo)
      values ('${invoice}', '${order}', 1, now(), false, '${JSON.stringify([line])}', 2800000, 800000, 2800000, 0);
    commit;`)
  return invoice
}
const state = (id: string): string => sql(`select pdf_status || ':' || coalesce(pdf_sha256, '-') from public.sm_invoices where id = '${id}'`)
const stored = (id: string): string => sql(`select coalesce((select updated_at::text from storage.objects where bucket_id = 'invoices' and name = 'sm/${id}.pdf'), 'missing')`)
const lose = (id: string): void => { sql(`begin; set local storage.allow_delete_query = 'true'; delete from storage.objects where bucket_id = 'invoices' and name = 'sm/${id}.pdf'; commit;`) }
const remade = (id: string): string => sql(`select coalesce(string_agg((data ->> 'same_file') || ':' || (data ->> 'sha256'), ',' order by e.id), '') from public.sm_events e join public.sm_invoices i on i.order_id = e.order_id where i.id = '${id}' and e.type = 'invoice_pdf_remade'`)

test('S12: a ready PDF whose file is lost is made again from its snapshot, on a cancelled order too, and the change is recorded', async () => {
  const invoice = seed()
  expect((await ask({ id: invoice, kind: 'supermarket' })).status).toBe(204)
  const first = state(invoice)
  expect(first).toMatch(/^ready:[0-9a-f]{64}$/)
  lose(invoice)
  expect(stored(invoice)).toBe('missing')
  expect((await ask({ id: invoice, kind: 'supermarket' })).status).toBe(204)
  expect(stored(invoice)).toBe('missing')
  expect((await ask({ id: invoice, kind: 'supermarket', action: 'remake' })).status).toBe(204)
  expect(stored(invoice)).not.toBe('missing')
  expect(state(invoice)).toBe(first)
  expect(remade(invoice)).toBe(`true:${first.slice(6)}`)
})

test('S12: a remake never replaces a file that is still there', async () => {
  const invoice = seed()
  await ask({ id: invoice, kind: 'supermarket' })
  const before = stored(invoice)
  expect((await ask({ id: invoice, kind: 'supermarket', action: 'remake' })).status).toBe(204)
  expect(stored(invoice)).toBe(before)
  expect(remade(invoice)).toMatch(/^true:/)
})

test('S12: a remake is for the database only, for supermarket invoices, and only once a PDF is ready', async () => {
  const invoice = seed()
  const email = newEmail()
  onTestFinished(() => { removeEverythingFor(email) })
  const staff = await createUser(email)
  makeStaff(staff)
  const token = await staffSignIn(staff)
  expect((await ask({ id: invoice, kind: 'supermarket', action: 'remake' })).status).toBe(409)
  expect(state(invoice)).toBe('pending:-')
  await ask({ id: invoice, kind: 'supermarket' })
  expect((await ask({ id: invoice, kind: 'supermarket', action: 'remake' }, { authorization: `Bearer ${token}` })).status).toBe(403)
  expect((await ask({ id: invoice, kind: 'distributor', action: 'remake' })).status).toBe(403)
  expect(remade(invoice)).toBe('')
})

test('S12: if the remade file differs from the recorded one, the new fingerprint is saved and the difference recorded', async () => {
  const invoice = seed()
  await ask({ id: invoice, kind: 'supermarket' })
  lose(invoice)
  sql(`update public.sm_invoices set pdf_sha256 = repeat('b', 64) where id = '${invoice}'`)
  expect((await ask({ id: invoice, kind: 'supermarket', action: 'remake' })).status).toBe(204)
  const now = z.string().regex(/^ready:[0-9a-f]{64}$/).parse(state(invoice)).slice(6)
  expect(now).not.toBe('b'.repeat(64))
  expect(remade(invoice)).toBe(`false:${now}`)
})
