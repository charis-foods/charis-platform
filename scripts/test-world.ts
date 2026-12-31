import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { stackProject } from './gateway.ts'
import { totp } from './totp.ts'

const localUrl = z.url({ protocol: /^http$/, hostname: /^(127\.0\.0\.1|localhost)$/, error: 'local Supabase only' })
const password = z.string().regex(/^[A-Za-z0-9_-]{12,72}$/)
const env = z.object({
  VITE_SUPABASE_URL: localUrl,
  APP_ENV: z.literal('local'),
  TEST_STAFF_PASSWORD: password,
  TEST_DISTRIBUTOR_PASSWORD: password,
  CHARIS_DB_CONTAINER: z.string().regex(/^supabase_db_[a-z0-9]+$/).default('supabase_db_charis'),
  CHARIS_SUPABASE_WORKDIR: z.string().min(1).optional(),
}).parse(process.env)

const workdir = env.CHARIS_SUPABASE_WORKDIR ?? '.'
stackProject(env)
const supabase = (args: readonly string[], output: 'pipe' | 'inherit'): string =>
  execFileSync('node', ['node_modules/supabase/dist/supabase.js', ...args, '--workdir', workdir], { encoding: 'utf8', stdio: ['ignore', output, output === 'pipe' ? 'ignore' : 'inherit'] })

const sql = (statement: string): string => execFileSync('docker', ['exec', '-i', env.CHARIS_DB_CONTAINER, 'psql', '-U', 'postgres', '-d', 'postgres', '-Atq', '-v', 'ON_ERROR_STOP=1'], { encoding: 'utf8', input: statement }).trim()
const quoted = (text: string): string => `'${text.replaceAll("'", "''")}'`
const num = (statement: string): number => z.coerce.number().int().parse(sql(statement))
const id = (statement: string): string => z.uuid().parse(sql(statement))

process.stdout.write(`Deleting everything in ${env.CHARIS_DB_CONTAINER} and rebuilding it from the migrations and seed\n`)
supabase(['db', 'reset'], 'inherit')
execFileSync('node', ['--experimental-strip-types', '--no-warnings', 'scripts/local-secrets.ts'], { stdio: 'inherit' })

const status = z.object({ API_URL: localUrl, PUBLISHABLE_KEY: z.string().startsWith('sb_publishable_'), SECRET_KEY: z.string().startsWith('sb_secret_') }).parse(JSON.parse(supabase(['status', '-o', 'json'], 'pipe')))

type Json = string | number | boolean | null | readonly Json[] | { readonly [key: string]: Json }
type Body = { readonly [key: string]: Json }

const request = async (path: string, init: Readonly<{ method?: string; key?: string; token?: string; body?: Body | Uint8Array; type?: string }>): Promise<unknown> => {
  const headers = new Headers({ apikey: init.key ?? status.PUBLISHABLE_KEY, 'content-type': init.type ?? 'application/json' })
  if (init.token !== undefined) headers.set('authorization', `Bearer ${init.token}`)
  const body = init.body === undefined ? null : init.body instanceof Uint8Array ? new Blob([new Uint8Array(init.body)]) : JSON.stringify(init.body)
  const response = await fetch(status.API_URL + path, { method: init.method ?? 'POST', headers, body })
  const text = await response.text()
  if (!response.ok) throw new Error(`${path} answered ${String(response.status)}: ${text}`)
  return text === '' ? null : JSON.parse(text)
}

const rpc = async (name: string, body: Body, token: string, expect = 'done'): Promise<Readonly<Record<string, unknown>>> => {
  const reply = z.record(z.string(), z.unknown()).parse(await request(`/rest/v1/rpc/${name}`, { body, token }))
  if (reply['result'] !== expect) throw new Error(`${name} answered ${JSON.stringify(reply)}, not ${expect}`)
  return reply
}

const session = z.object({ access_token: z.jwt() })

const signIn = async (email: string, secret: string): Promise<string> =>
  session.parse(await request('/auth/v1/token?grant_type=password', { body: { email, password: secret } })).access_token

const staffSignIn = async (email: string): Promise<string> => {
  const token = await signIn(email, env.TEST_STAFF_PASSWORD)
  const factor = id(`select f.id from auth.mfa_factors f join auth.users u on u.id = f.user_id where u.email = ${quoted(email)} and f.status = 'verified' order by f.created_at desc limit 1`)
  const secret = z.string().regex(/^[A-Z2-7]{16,}$/).parse(sql(`select secret from auth.mfa_factors where id = '${factor}'`))
  const challenge = z.object({ id: z.uuid() }).parse(await request(`/auth/v1/factors/${factor}/challenge`, { token, body: {} }))
  return session.parse(await request(`/auth/v1/factors/${factor}/verify`, { token, body: { challenge_id: challenge.id, code: totp(secret, Date.now()) } })).access_token
}

const today = sql(`select ((now() at time zone 'Africa/Lagos')::date)::text`)
const step = (words: string): void => { process.stdout.write(`  ${words}\n`) }

type Person = Readonly<{ email: string; name: string; business: string; phone: string; state: string; city: string }>
type Distributor = Person & Readonly<{ id: string; token: string }>

const people = {
  ada: { email: 'ada@world.test', name: 'Ada Okafor', business: 'Ada Foods', phone: '08031110001', state: 'Lagos', city: 'Ikeja' },
  bola: { email: 'bola@world.test', name: 'Bola Adeyemi', business: 'Bola Stores', phone: '08031110002', state: 'FCT', city: 'Abuja' },
  chidi: { email: 'chidi@world.test', name: 'Chidi Eze', business: 'Chidi Supplies', phone: '08031110003', state: 'Lagos', city: 'Surulere' },
  dayo: { email: 'dayo@world.test', name: 'Dayo Bello', business: 'Dayo Ventures', phone: '08031110004', state: 'Lagos', city: 'Alimosho' },
  efe: { email: 'efe@world.test', name: 'Efe Okoro', business: 'Efe Traders', phone: '08031110005', state: 'FCT', city: 'Bwari' },
} as const satisfies Readonly<Record<string, Person>>

const register = async (who: Person): Promise<Distributor> => {
  const user = z.object({ id: z.uuid() }).parse(await request('/auth/v1/admin/users', { key: status.SECRET_KEY, body: { email: who.email, email_confirm: true } }))
  await request(`/auth/v1/admin/users/${user.id}`, { method: 'PUT', key: status.SECRET_KEY, body: { password: env.TEST_DISTRIBUTOR_PASSWORD } })
  const token = await signIn(who.email, env.TEST_DISTRIBUTOR_PASSWORD)
  const place = num(`select id from public.locations where state = ${quoted(who.state)} and city_lga = ${quoted(who.city)}`)
  await request('/rest/v1/rpc/register_distributor', { token, body: { profile: { contact_name: who.name, business_name: who.business, phone: who.phone, location_id: place, delivery_address: `1 ${who.city} Road` }, terms_version: '2026-11-30-draft' } })
  return { ...who, token, id: id(`select id from public.distributors where email = ${quoted(who.email)}`) }
}

const version = (table: string, row: string): number => num(`select version from public.${table} where id = '${row}'`)

const decide = async (staff: string, who: Distributor, action: 'approve_distributor' | 'decline_distributor', message: string): Promise<void> => {
  await rpc(action, { id: who.id, expected_version: version('distributors', who.id), customer_message: message, internal_note: 'Test world' }, staff)
}

const png = new Uint8Array(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'))

const waitForPdf = async (order: string): Promise<void> => {
  const end = Date.now() + 90_000
  while (sql(`select pdf_status from public.invoices where order_id = '${order}' and superseded_at is null`) !== 'ready') {
    if (Date.now() > end) throw new Error('Invoice PDFs are not being made. Is the local stack running with its edge functions (npm run db:start)?')
    await new Promise((resolve) => setTimeout(resolve, 500))
  }
}

const invoice = (order: string): Readonly<{ id: string; total: number }> => {
  const [invoiceId, total] = sql(`select id || ',' || total_kobo from public.invoices where order_id = '${order}' and superseded_at is null`).split(',')
  return { id: z.uuid().parse(invoiceId), total: z.coerce.number().int().parse(total) }
}

const variants = { syrup: '00000000-0000-4000-8000-00000000b001', oats: '00000000-0000-4000-8000-00000000b002' } as const

const placeOrder = async (who: Distributor, variant: string, qty: number): Promise<string> => {
  const carts = z.array(z.object({ id: z.uuid() }))
  const found = carts.parse(await request('/rest/v1/carts?select=id', { method: 'GET', token: who.token }))[0]?.id
  if (found === undefined) await request('/rest/v1/carts', { token: who.token, body: { distributor_id: who.id } })
  const cart = found ?? z.uuid().parse(carts.parse(await request('/rest/v1/carts?select=id', { method: 'GET', token: who.token }))[0]?.id)
  await request('/rest/v1/cart_items', { token: who.token, body: { cart_id: cart, variant_id: variant, qty } })
  const quote = z.object({ quote_hash: z.string(), blocks: z.array(z.string()).length(0) }).parse(await request('/rest/v1/rpc/quote_cart', { token: who.token, body: {} }))
  const placed = z.object({ result: z.literal('placed'), order_id: z.uuid() }).parse(await request('/rest/v1/rpc/place_order', { token: who.token, body: { idem_key: randomUUID(), quote_hash: quote.quote_hash } }))
  await waitForPdf(placed.order_id)
  return placed.order_id
}

const reportPayment = async (who: Distributor, order: string, payer: string): Promise<void> => {
  const key = randomUUID()
  const path = `${who.id}/${key}/${randomUUID()}`
  await request(`/storage/v1/object/receipts/${path}`, { token: who.token, body: png, type: 'image/png' })
  await rpc('submit_payment', { order_id: order, idem_key: key, amount_kobo: invoice(order).total, payment_date: today, payer, bank_ref: `TRF-${key.slice(0, 8).toUpperCase()}`, note: '', file_paths: [path] }, who.token, 'submitted')
}

const orderArgs = (order: string): Body => ({ order_id: order, expected_version: version('orders', order) })

const confirmPayment = async (staff: string, order: string, share = 1): Promise<void> => {
  const bill = invoice(order)
  const amount = Math.round(bill.total * share)
  await rpc('record_payment', {
    ...orderArgs(order), invoice_id: bill.id, credits: [{ bank_txn_ref: `BANK-${randomUUID().slice(0, 8).toUpperCase()}`, credit_date: today, bank_amount_kobo: amount, amount_kobo: amount }],
    decision: share < 1 ? 'wait' : null, adjustment_reason: null, shared_with: [], shared_reason: null, similar_to: [], similar_reason: null, manual_reason: null,
    customer_message: share < 1 ? 'Thanks. Please send the rest of the money.' : null, internal_note: null, bank_checked: true,
  }, staff)
}

const scheduleDelivery = async (staff: string, order: string): Promise<void> => {
  await rpc('schedule_delivery', { ...orderArgs(order), date: sql(`select earliest_delivery_date::text from public.orders where id = '${order}'`), customer_note: null }, staff)
}

const distributorOrders = async (staff: string, ada: Distributor, bola: Distributor): Promise<void> => {
  step('Ada: an order waiting for payment')
  await placeOrder(ada, variants.syrup, 10)
  step('Ada: a payment reported, under review')
  await reportPayment(ada, await placeOrder(ada, variants.oats, 5), ada.name)
  step('Ada: a payment flagged as the wrong receipt')
  const flagged = await placeOrder(ada, variants.syrup, 15)
  await reportPayment(ada, flagged, ada.name)
  await rpc('flag_payment', { ...orderArgs(flagged), reason_category: 'wrong_receipt', customer_message: 'This receipt is for another order. Please upload the right one.', internal_note: null }, staff)
  step('Ada: a payment short, waiting for the rest')
  const short = await placeOrder(ada, variants.syrup, 20)
  await reportPayment(ada, short, ada.name)
  await confirmPayment(staff, short, 0.6)
  step('Ada: a payment confirmed')
  const confirmed = await placeOrder(ada, variants.oats, 10)
  await reportPayment(ada, confirmed, ada.name)
  await confirmPayment(staff, confirmed)
  step('Ada: a delivery scheduled')
  const scheduled = await placeOrder(ada, variants.syrup, 10)
  await reportPayment(ada, scheduled, ada.name)
  await confirmPayment(staff, scheduled)
  await scheduleDelivery(staff, scheduled)
  step('Ada: an order delivered and complete')
  const done = await placeOrder(ada, variants.syrup, 25)
  await reportPayment(ada, done, ada.name)
  await confirmPayment(staff, done)
  await scheduleDelivery(staff, done)
  await rpc('complete_order', { ...orderArgs(done), delivered_on: today, received_by: 'Ada Okafor', internal_note: null }, staff)
  step('Ada: an order cancelled')
  const cancelled = await placeOrder(ada, variants.oats, 5)
  await rpc('cancel_order', { ...orderArgs(cancelled), reason: 'Ordered twice by mistake', customer_message: 'We cancelled this order as you asked.' }, staff)
  step('Bola: an order waiting for payment')
  await placeOrder(bola, variants.oats, 5)
  step('Bola: a payment reported, under review')
  await reportPayment(bola, await placeOrder(bola, variants.syrup, 10), bola.name)
}

const publishShops = async (staff: string): Promise<number> => {
  const ready = sql(`select string_agg(o.id::text, ',' order by o.name) from public.outlets o where o.status = 'draft' and coalesce(array_length(public.outlet_problems(o), 1), 0) = 0`).split(',').filter((row) => row !== '')
  for (const outlet of ready) await rpc('publish_outlet', { id: outlet, expected_version: version('outlets', outlet) }, staff)
  return ready.length
}

const outlet = (name: string, branch: string | null): string =>
  id(`select id from public.outlets where name = ${quoted(name)} and branch_label is not distinct from ${branch === null ? 'null' : quoted(branch)}`)

const smAccount = async (staff: string, fields: Body): Promise<string> => {
  await rpc('save_sm_account', { id: null, fields, expected_version: null, confirm_duplicate: false }, staff)
  return id(`select id from public.sm_accounts where name = ${quoted(z.string().parse(fields['name']))}`)
}

const addBranch = async (staff: string, account: string, shop: string, distributor: string | null): Promise<void> => {
  await rpc('add_sm_branch', { account_id: account, outlet_id: shop, distributor_id: distributor, expected_version: version('sm_accounts', account), confirm_duplicate: false }, staff)
}

type Line = Readonly<{ variant_id: string; qty: number }>

const smOrder = async (staff: string, account: string, shop: string, lines: readonly Line[], charge: number, part: number): Promise<string> => {
  const shown = z.record(z.string(), z.object({ sm: z.number().nullable(), dist: z.number().nullable() })).parse(JSON.parse(sql(`select coalesce(jsonb_object_agg(v.id, jsonb_build_object('sm', (select p.price_kobo from public.variant_sm_prices p where p.variant_id = v.id), 'dist', (select p.price_kobo from public.variant_mm_prices p where p.variant_id = v.id))), '{}') from public.product_variants v where v.id in (${lines.map((l) => quoted(l.variant_id)).join(', ')})`)))
  const branch = sql(`select coalesce((select d.id::text from public.distributors d where d.id = b.distributor_id and d.approval_status = 'approved'), '') || '|' || b.version from public.sm_branches b where b.outlet_id = ${quoted(shop)}`).split('|')
  const reply = await rpc('create_sm_order', { idem_key: randomUUID(), account_id: account, outlet_id: shop, lines, delivery_charge: charge, distributor_part: part, shown_prices: shown, shown_distributor: branch[0] === '' ? null : branch[0] ?? null, shown_branch_version: Number(branch[1]) }, staff)
  return z.uuid().parse(reply['id'])
}

const smArgs = (order: string): Body => ({ id: order, expected_version: version('sm_orders', order) })

const smTotal = (order: string): number => num(`select private.sm_total(o.id) from public.sm_orders o where o.id = '${order}'`)

const smShare = (order: string): number => num(`select private.sm_share(o) from public.sm_orders o where o.id = '${order}'`)

const deliver = async (staff: string, order: string, lines: number): Promise<void> => {
  await rpc('set_sm_delivery_date', { ...smArgs(order), date: today, reason: null }, staff)
  const quantities = Object.fromEntries(sql(`select string_agg(line_no || ':' || qty_ordered, ',' order by line_no) from public.sm_order_lines where order_id = '${order}'`).split(',').slice(0, lines).map((pair) => {
    const [line, qty] = pair.split(':')
    return [z.string().parse(line), z.coerce.number().int().parse(qty)]
  }))
  await rpc('mark_sm_delivered', { ...smArgs(order), delivered_on: today, received_by: 'Store keeper', quantities, reason: null, distributor_reason: null }, staff)
}

let reference = 1000

const smPay = async (staff: string, order: string, amount: number): Promise<void> => {
  reference += 1
  await rpc('record_sm_payment', {
    ...smArgs(order), method: 'transfer', received_on: today, amount, ref: `FT-WORLD-${String(reference)}`, bank_amount: null, cheque_bank: null, cheque_number: null,
    manual_payer: null, manual_statement_line: null, manual_reason: null, shared_with: [], shared_reason: null, similar_to: [], similar_reason: null, bank_checked: true, note: null,
  }, staff)
}

const payout = async (staff: string, who: Distributor, orders: readonly string[], method: 'transfer' | 'cash' | 'cheque'): Promise<string> => {
  const key = randomUUID()
  await rpc('record_payout', {
    idem_key: key, distributor_id: who.id, lines: orders.map((order) => ({ order_id: order, amount: smShare(order) })), phone_called: who.phone, phone_confirmed: true,
    account_version_paid: num(`select version from public.payout_accounts where distributor_id = '${who.id}'`), account_typed: null, paid_on: today, method,
    reference: method === 'cash' ? null : `PAY-${key.slice(0, 8).toUpperCase()}`,
  }, staff)
  return id(`select id from public.distributor_payouts where idempotency_key = '${key}'`)
}

const giveReturn = async (staff: string, order: string): Promise<void> => {
  await rpc('record_sm_return', { ...smArgs(order), line_no: 1, qty: 1, reason: 'One carton came back damaged', distributor_reason: 'One carton came back damaged' }, staff)
}

const supermarkets = async (staff: string, ada: Distributor, bola: Distributor): Promise<void> => {
  step('Supermarket prices for the syrup and the oats')
  await rpc('set_sm_price', { variant_id: variants.syrup, price_kobo: 1400000, expected_version: null }, staff)
  await rpc('set_sm_price', { variant_id: variants.oats, price_kobo: 1000000, expected_version: null }, staff)
  step('Payout accounts for Ada and Bola')
  for (const who of [ada, bola]) await rpc('set_payout_account', { bank: 'GTBank', name: who.business, number: who === ada ? '0123456789' : '0234567891', expected_version: null }, await signIn(who.email, env.TEST_DISTRIBUTOR_PASSWORD))
  step('Wide Choice Supermarket (head office pays) and Kitchen World (the branch pays)')
  const wide = await smAccount(staff, { name: 'Wide Choice Supermarket', billing_mode: 'head_office', contact_name: 'Mr Obi', phone: '08010000009', billing_address: '5 Trans Amadi Road, Port Harcourt', state: 'Rivers' })
  const kitchen = await smAccount(staff, { name: 'Kitchen World', billing_mode: 'branch', contact_name: 'Mrs Eze', phone: '08010000010', billing_address: '3 Aba Road, Port Harcourt', state: 'Rivers' })
  const adaGeorge = outlet('Wide Choice Supermarket', 'Ada-George Road')
  const rumuepirikom = outlet('Wide Choice Supermarket', 'Rumuepirikom')
  const kitchenShop = outlet('Kitchen World', null)
  await addBranch(staff, wide, adaGeorge, ada.id)
  await addBranch(staff, wide, rumuepirikom, bola.id)
  await addBranch(staff, kitchen, kitchenShop, null)
  const syrup = (qty: number): Line => ({ variant_id: variants.syrup, qty })
  const oats = (qty: number): Line => ({ variant_id: variants.oats, qty })
  step('Ada-George: a share paid out by transfer, then a return that leaves an adjustment owed')
  const paidOut = await smOrder(staff, wide, adaGeorge, [syrup(10)], 600000, 300000)
  await deliver(staff, paidOut, 1)
  await smPay(staff, paidOut, smTotal(paidOut))
  await payout(staff, ada, [paidOut], 'transfer')
  await giveReturn(staff, paidOut)
  step('Ada-George: a share due, not yet paid out')
  const due = await smOrder(staff, wide, adaGeorge, [syrup(5), oats(5)], 400000, 0)
  await deliver(staff, due, 2)
  await smPay(staff, due, smTotal(due))
  step('Ada-George: delivered and part paid')
  const partPaid = await smOrder(staff, wide, adaGeorge, [syrup(8)], 500000, 200000)
  await deliver(staff, partPaid, 1)
  await smPay(staff, partPaid, Math.round(smTotal(partPaid) / 2))
  step('Ada-George: invoiced, waiting for delivery')
  const waiting = await smOrder(staff, wide, adaGeorge, [syrup(6)], 400000, 0)
  await rpc('set_sm_delivery_date', { ...smArgs(waiting), date: sql(`select ((now() at time zone 'Africa/Lagos')::date + 3)::text`), reason: null }, staff)
  step('Ada-George: a payout corrected from transfer to cheque, then a return settled by hand')
  const corrected = await smOrder(staff, wide, adaGeorge, [syrup(4)], 0, 0)
  await deliver(staff, corrected, 1)
  await smPay(staff, corrected, smTotal(corrected))
  const wrong = await payout(staff, ada, [corrected], 'transfer')
  await rpc('correct_payout', { id: wrong, expected_version: version('distributor_payouts', wrong), lines: [{ order_id: corrected, amount: smShare(corrected) }], paid_on: today, method: 'cheque', reference: 'CHQ-000123', reason: 'Paid by cheque, not by transfer' }, staff)
  await giveReturn(staff, corrected)
  await rpc('settle_sm_adjustment', { ...smArgs(corrected), note: 'Ada paid the carton back in cash at the office' }, staff)
  step('Ada-George: a cash payout voided, so the share is due again')
  const voided = await smOrder(staff, wide, adaGeorge, [syrup(3)], 0, 0)
  await deliver(staff, voided, 1)
  await smPay(staff, voided, smTotal(voided))
  const cash = await payout(staff, ada, [voided], 'cash')
  await rpc('void_payout', { id: cash, expected_version: version('distributor_payouts', cash), reason: 'Recorded on the wrong day, the cash was never handed over', money_not_sent: true }, staff)
  step('Rumuepirikom (Bola): a share due, and an unpaid order written off')
  const bolaDue = await smOrder(staff, wide, rumuepirikom, [syrup(10)], 600000, 300000)
  await deliver(staff, bolaDue, 1)
  await smPay(staff, bolaDue, smTotal(bolaDue))
  const writtenOff = await smOrder(staff, wide, rumuepirikom, [syrup(2)], 0, 0)
  await deliver(staff, writtenOff, 1)
  await rpc('write_off_sm_order', { ...smArgs(writtenOff), reason: 'The branch closed and will not pay' }, staff)
  step('Kitchen World: an order with no distributor, and a cancelled order')
  await smOrder(staff, kitchen, kitchenShop, [oats(5)], 300000, 0)
  const cancelled = await smOrder(staff, kitchen, kitchenShop, [oats(3)], 0, 0)
  await rpc('cancel_sm_order', { ...smArgs(cancelled), reason: 'The branch changed its mind', refund_on: null, refund_note: null, money_sent_back: null }, staff)
  step('Ada-George: a share settled outside the site')
  const settled = await smOrder(staff, wide, adaGeorge, [oats(4)], 0, 0)
  await deliver(staff, settled, 1)
  await smPay(staff, settled, smTotal(settled))
  await rpc('settle_sm_order', { ...smArgs(settled), note: 'Paid to Ada in cash at the depot' }, staff, 'done')
  step('Ada-George: a settlement undone, so the share is due again')
  const undone = await smOrder(staff, wide, adaGeorge, [oats(2)], 0, 0)
  await deliver(staff, undone, 1)
  await smPay(staff, undone, smTotal(undone))
  await rpc('settle_sm_order', { ...smArgs(undone), note: 'Settled on the wrong order' }, staff, 'done')
  await rpc('undo_sm_settlement', { settlement_id: id(`select id from public.sm_adjustment_settlements where order_id = '${undone}'`), expected_version: version('sm_orders', undone), reason: 'It was the other order' }, staff, 'done')
  step('Ada-George: a payout voided as "got this money", beside the cash payout voided as "did not get"')
  const kept = await smOrder(staff, wide, adaGeorge, [syrup(2)], 0, 0)
  await deliver(staff, kept, 1)
  await smPay(staff, kept, smTotal(kept))
  const twice = await payout(staff, ada, [kept], 'transfer')
  await rpc('void_payout_outcome', { id: twice, expected_version: version('distributor_payouts', twice), reason: 'Recorded twice, the bank sent it once', outcome: 'received' }, staff, 'done')
}


const businessRecords = async (staff: string): Promise<void> => {
  const lastMonth = sql(`select (date_trunc('month', '${today}'::date) - interval '1 month')::date::text`)
  const twoBack = sql(`select (date_trunc('month', '${today}'::date) - interval '2 months')::date::text`)
  const day = (month: string, offset: number): string => sql(`select ('${month}'::date + ${String(offset)})::text`)
  const category = (group: string, name: string): string => id(`select c.id from public.br_categories c join public.br_category_groups g on g.id = c.group_id where g.name = ${quoted(group)} and c.name = ${quoted(name)}`)
  const key = (): string => randomUUID()
  const entry = async (body: Body, request = key()): Promise<string> => z.uuid().parse((await rpc('br_record_entry', { request_key: request, ...body }, staff))['record_id'])
  const loan = async (lender: string, on: string, amount: number): Promise<string> =>
    z.uuid().parse((await rpc('br_record_loan', { request_key: key(), lender_payee_id: null, new_lender_name: lender, received_on: on, amount_kobo: amount, method: 'transfer', terms_note: null }, staff))['record_id'])
  const monthVersion = (month: string): number => num(`select coalesce((select version from public.br_months where month = '${month}'), 0)`)
  step('Business records two months ago: a loan from Ajo Group, the month locked and then reopened (reason: a late fuel receipt)')
  const ajo = await loan('Ajo Group', day(twoBack, 2), 1000000)
  await rpc('br_lock_month', { request_key: key(), month: twoBack, expected_version: 0 }, staff)
  await rpc('br_reopen_month', { request_key: key(), month: twoBack, expected_version: monthVersion(twoBack), reason: 'A late fuel receipt' }, staff)
  step('Business records last month: fuel (edited), salaries (one paid twice), a loan from Kudi, a leaver; locked, reopened and locked again')
  const fuel = await entry({ kind: 'expense', paid_on: day(lastMonth, 4), amount_kobo: 2500000, category_id: category('Delivery and logistics', 'Fuel'), new_payee_name: 'Filling station, Trans-Amadi', method: 'cash', reference: null, note: '120 litres for the delivery van' })
  await rpc('br_edit_entry', { request_key: key(), entry_id: fuel, expected_version: 1, paid_on: day(lastMonth, 4), amount_kobo: 2600000, category_id: category('Delivery and logistics', 'Fuel'), payee_id: id(`select payee_id from public.br_entries where id = '${fuel}'`),
    new_payee_name: null, method: 'cash', reference: null, note: '125 litres for the delivery van', interest_kobo: null, reason: 'The receipt says 125 litres' }, staff)
  const started = sql(`select ('${lastMonth}'::date - interval '3 months')::date::text`)
  for (const [name, pay] of [['Ngozi Adeyemi', 30000000], ['Samuel Ibe', 20000000]] as const) {
    await rpc('br_save_staff', { request_key: key(), staff_id: null, name, role_title: name === 'Ngozi Adeyemi' ? 'Sales' : 'Driver', usual_pay_kobo: pay, started_on: started, left_on: null, expected_version: null, reason: null }, staff)
  }
  const staffId = (name: string): string => id(`select s.id from public.br_staff s join public.br_payees p on p.id = s.payee_id where p.name = ${quoted(name)}`)
  await rpc('br_record_salaries', { request_key: key(), salary_month: lastMonth, paid_on: day(lastMonth, 25), method: 'transfer',
    lines: [{ staff_id: staffId('Ngozi Adeyemi'), amount_kobo: 30000000 }, { staff_id: staffId('Samuel Ibe'), amount_kobo: 20000000 }] }, staff)
  await rpc('br_record_salaries', { request_key: key(), salary_month: lastMonth, paid_on: day(lastMonth, 26), method: 'cash',
    lines: [{ staff_id: staffId('Ngozi Adeyemi'), amount_kobo: 5000000, note: 'Overtime for stocktaking', confirm_second: true }] }, staff)
  await rpc('br_save_staff', { request_key: key(), staff_id: staffId('Samuel Ibe'), name: 'Samuel Ibe', role_title: 'Driver', usual_pay_kobo: 20000000, started_on: started, left_on: lastMonth, expected_version: 1, reason: null }, staff)
  const kudi = await loan('Kudi Microfinance', day(lastMonth, 2), 50000000)
  await rpc('br_lock_month', { request_key: key(), month: lastMonth, expected_version: 0 }, staff)
  await rpc('br_reopen_month', { request_key: key(), month: lastMonth, expected_version: monthVersion(lastMonth), reason: 'Checking the overtime' }, staff)
  await rpc('br_lock_month', { request_key: key(), month: lastMonth, expected_version: monthVersion(lastMonth) }, staff)
  step('Business records this month: repayments (Ajo paid off), a generator with its receipt and a removed photo, a voided salary, owner money, a sale, a voided entry and a voided loan, and settings switched off')
  await entry({ kind: 'loan_repayment', paid_on: today, amount_kobo: 2750000, loan_id: kudi, interest_kobo: 750000, method: 'transfer', reference: 'KUDI-001' })
  await entry({ kind: 'loan_repayment', paid_on: today, amount_kobo: 1000000, loan_id: ajo, interest_kobo: 0, method: 'cash', reference: null })
  const staffUser = id(`select id from auth.users where email = 'staff@example.test'`)
  const receiptKey = key()
  const receipt = `${staffUser}/${receiptKey}/${randomUUID()}`
  await request(`/storage/v1/object/records/${receipt}`, { token: staff, type: 'image/png', body: Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')) })
  const generator = await entry({ kind: 'expense', paid_on: today, amount_kobo: 3600000, category_id: category('Machinery and equipment', 'Generators'), new_payee_name: 'Power Plus Ltd', method: 'transfer', reference: 'INV-778', note: '7.5 kVA generator', file_paths: [receipt] }, receiptKey)
  const wrongKey = key()
  const wrongPhoto = `${staffUser}/${wrongKey}/${randomUUID()}`
  await request(`/storage/v1/object/records/${wrongPhoto}`, { token: staff, type: 'image/png', body: Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')) })
  await rpc('br_add_files', { request_key: wrongKey, entry_id: generator, loan_id: null, expected_version: 1, paths: [wrongPhoto] }, staff)
  await rpc('br_remove_file', { request_key: key(), file_id: id(`select id from public.br_files where storage_path = '${wrongPhoto}'`), expected_version: 2, reason: 'Photo of the wrong invoice' }, staff)
  const thisMonth = sql(`select date_trunc('month', '${today}'::date)::date::text`)
  await rpc('br_record_salaries', { request_key: key(), salary_month: thisMonth, paid_on: today, method: 'cash', lines: [{ staff_id: staffId('Ngozi Adeyemi'), amount_kobo: 1000000, note: 'Advance' }] }, staff)
  const advance = id(`select id from public.br_entries where kind = 'salary' and salary_month = '${thisMonth}'`)
  await rpc('br_void_entry', { request_key: key(), entry_id: advance, expected_version: 1, reason: 'Recorded twice by mistake' }, staff)
  await entry({ kind: 'owner_in', paid_on: today, amount_kobo: 5000000, method: 'transfer', reference: null, note: 'Owner topped up the account' })
  await entry({ kind: 'other_income', paid_on: today, amount_kobo: 400000, category_id: category('Other income', 'Sale of old equipment'), new_payee_name: 'Scrap buyer', method: 'cash', reference: null, note: 'Old chest freezer' })
  const wrong = await entry({ kind: 'expense', paid_on: today, amount_kobo: 99900, category_id: category('Running the business', 'Phone and internet'), new_payee_name: null, method: 'cash', reference: null, note: 'Data bundle' })
  await rpc('br_void_entry', { request_key: key(), entry_id: wrong, expected_version: 1, reason: 'Recorded on the wrong day' }, staff)
  const mistaken = await loan('Wrong Lender Co', today, 300000)
  await rpc('br_void_loan', { request_key: key(), loan_id: mistaken, expected_version: 1, reason: 'Never taken' }, staff)
  const welfare = category('People', 'Staff welfare')
  await rpc('br_save_category', { request_key: key(), category_id: welfare, group_id: null, name: 'Staff welfare', active: false, expected_version: 1 }, staff)
  const scrap = id(`select id from public.br_payees where name = 'Scrap buyer'`)
  await rpc('br_save_payee', { request_key: key(), payee_id: scrap, name: 'Scrap buyer', kind: 'other', note: null, active: false, expected_version: 1 }, staff)
}

const expected = {
  distributors: 'Ada Foods approved,Bola Stores approved,Chidi Supplies pending,Dayo Ventures declined,Efe Traders closed',
  orders: [
    'Ada Foods awaiting_payment', 'Ada Foods payment_under_review', 'Ada Foods payment_needs_attention:wrong_receipt', 'Ada Foods payment_needs_attention:short_payment',
    'Ada Foods payment_confirmed', 'Ada Foods ready_for_delivery', 'Ada Foods delivered', 'Ada Foods cancelled', 'Bola Stores awaiting_payment', 'Bola Stores payment_under_review',
  ].join(','),
  supermarkets: [
    'delivered overpaid adjusted', 'delivered paid due', 'delivered part_paid pending', 'scheduled unpaid pending', 'delivered overpaid paid_out', 'delivered paid due',
    'delivered paid due', 'delivered written_off forfeited', 'invoiced unpaid none', 'cancelled cancelled none', 'delivered paid paid_out', 'delivered paid due',
    'delivered paid paid_out',
  ].join(','),
  money: [
    '12600000 3300000 -400000', '12000000 3249750 3249750', '11200000 3000000 0', '8400000 2400000 0', '4200000 1200000 0', '4200000 1200000 1200000',
    '14000000 3700000 3700000', '2800000 800000 0', '5000000 0 0', '0 0 0', '4000000 999800 0', '2000000 499900 499900', '2800000 800000 0',
  ].join(','),
  payouts: 'transfer live,transfer voided,cheque live,cash voided,transfer voided',
  payoutMoney: '3700000,1600000,1600000,1200000,800000',
  settled: '4',
  shops: '9 published, 2 drafts',
  accounts: 'Kitchen World branch,Wide Choice Supermarket head_office',
  branches: 'Kitchen World Kitchen World none,Wide Choice Supermarket Ada-George Road Ada Foods,Wide Choice Supermarket Rumuepirikom Bola Stores',
  prices: 'TEST 500 g 1000000,TEST 500 ml 1400000',
  payoutAccounts: 'Ada Foods GTBank 6789,Bola Stores GTBank 7891',
  records: 'two back reopened | last locked: expenses 57600000 loan_received 50000000 | this open: expenses 3600000 other_income 400000 interest 750000 repayments 3750000 owner_in 5000000 loan_received 0 | owed 48000000 | loans being_repaid,paid_off,voided | files 1 | removed files 1 | voided salaries 1 | left 1 | second salaries 1 | edited 1 | off: Scrap buyer, Staff welfare',
} as const

const check = (): void => {
  const found = {
    money: sql(`select string_agg(private.sm_total(o.id) || ' ' || private.sm_share(o) || ' ' || private.sm_owed(o), ',' order by o.created_at) from public.sm_orders o`),
    payoutMoney: sql(`select string_agg(total_kobo::text, ',' order by recorded_at) from public.distributor_payouts`),
    shops: sql(`select count(*) filter (where status = 'published') || ' published, ' || count(*) filter (where status = 'draft') || ' drafts' from public.outlets`),
    accounts: sql(`select string_agg(name || ' ' || billing_mode, ',' order by name) from public.sm_accounts`),
    branches: sql(`select string_agg(a.name || ' ' || coalesce(o.branch_label, o.name) || ' ' || coalesce(d.business_name, 'none'), ',' order by a.name, coalesce(o.branch_label, o.name)) from public.sm_branches b
      join public.sm_accounts a on a.id = b.account_id join public.outlets o on o.id = b.outlet_id left join public.distributors d on d.id = b.distributor_id`),
    prices: sql(`select string_agg(v.label || ' ' || p.price_kobo, ',' order by v.label) from public.variant_sm_prices p join public.product_variants v on v.id = p.variant_id`),
    payoutAccounts: sql(`select string_agg(d.business_name || ' ' || a.bank_name || ' ' || right(a.account_number, 4), ',' order by d.business_name) from public.payout_accounts a join public.distributors d on d.id = a.distributor_id`),
    distributors: sql(`select string_agg(business_name || ' ' || approval_status, ',' order by business_name) from public.distributors where email like '%@world.test'`),
    orders: sql(`select string_agg(d.business_name || ' ' || o.status || coalesce(':' || o.attention_category, ''), ',' order by d.business_name, i.issued_at) from public.orders o
      join public.distributors d on d.id = o.distributor_id join public.invoices i on i.order_id = o.id and i.version_no = 1 where i.pdf_status = 'ready'`),
    supermarkets: sql(`select string_agg(o.status || ' ' || private.sm_payment_status(o) || ' ' || private.sm_share_status(o), ',' order by o.created_at) from public.sm_orders o`),
    payouts: sql(`select string_agg(method || case when voided_at is null then ' live' else ' voided' end, ',' order by recorded_at) from public.distributor_payouts`),
    settled: sql(`select count(*) from public.sm_adjustment_settlements`),
    records: sql(`select 'two back ' || private.br_status(t) || ' | last ' || private.br_status(m) || ': expenses ' || (f ->> 'expenses') || ' loan_received ' || (f ->> 'loan_received')
      || ' | this ' || private.br_status(n) || ': expenses ' || (g ->> 'expenses') || ' other_income ' || (g ->> 'other_income') || ' interest ' || (g ->> 'interest')
      || ' repayments ' || (g ->> 'repayments') || ' owner_in ' || (g ->> 'owner_in') || ' loan_received ' || (g ->> 'loan_received') || ' | owed ' || (select sum(private.br_owed(l.id)) from public.br_loans l)
      || ' | loans ' || (select string_agg(x ->> 'status', ',' order by x ->> 'status') from public.br_loans l, lateral private.br_loan_json(l) x)
      || ' | files ' || (select count(*) from public.br_files where removed_at is null) || ' | removed files ' || (select count(*) from public.br_files where removed_at is not null)
      || ' | voided salaries ' || (select count(*) from public.br_entries where kind = 'salary' and voided_at is not null) || ' | left ' || (select count(*) from public.br_staff where left_on is not null)
      || ' | second salaries ' || (select count(*) from (select staff_id, salary_month from public.br_entries where kind = 'salary' and voided_at is null group by 1, 2 having count(*) > 1) x)
      || ' | edited ' || (select count(distinct entry_id) from public.br_entry_versions where action = 'edited' and (row ->> 'kind') <> 'loan_received')
      || ' | off: ' || (select string_agg(name, ', ' order by name) from (select name from public.br_categories where not active union all select name from public.br_payees where not active) x)
      from (select (date_trunc('month', '${today}'::date) - interval '2 months')::date as t, (date_trunc('month', '${today}'::date) - interval '1 month')::date as m, date_trunc('month', '${today}'::date)::date as n) d,
        lateral private.br_figures(d.m, private.br_month_end(d.m)) f, lateral private.br_figures(d.n, private.br_month_end(d.n)) g`),
  }
  const parts: readonly (keyof typeof expected)[] = ['shops', 'distributors', 'orders', 'prices', 'payoutAccounts', 'accounts', 'branches', 'supermarkets', 'money', 'payouts', 'payoutMoney', 'settled', 'records']
  const wrong = parts.filter((part) => found[part] !== expected[part])
  if (wrong.length > 0) throw new Error(`The test world came out different:\n${wrong.map((part) => `  ${part}\n    expected ${expected[part]}\n    found    ${found[part]}`).join('\n')}`)
}

const main = async (): Promise<void> => {
  process.stdout.write(`Loading the test world into ${env.CHARIS_DB_CONTAINER} (${status.API_URL})\n`)
  const staff = await staffSignIn('staff@example.test')
  step(`${String(await publishShops(staff))} shops published on Where To Buy`)
  step('Distributors: Ada and Bola approved, Chidi waiting, Dayo declined, Efe closed')
  const ada = await register(people.ada)
  const bola = await register(people.bola)
  await register(people.chidi)
  const dayo = await register(people.dayo)
  const efe = await register(people.efe)
  await decide(staff, ada, 'approve_distributor', 'Welcome to Charis.')
  await decide(staff, bola, 'approve_distributor', 'Welcome to Charis.')
  await decide(staff, efe, 'approve_distributor', 'Welcome to Charis.')
  await decide(staff, dayo, 'decline_distributor', 'We do not deliver to your area yet.')
  await rpc('close_distributor', { id: efe.id, expected_version: version('distributors', efe.id), customer_message: 'Your account is closed.', internal_note: 'Test world', hide_linked_outlets: false, shown_outlet_ids: [], shown_forfeit_kobo: 0 }, staff)
  const signedIn = { ...ada, token: await signIn(ada.email, env.TEST_DISTRIBUTOR_PASSWORD) }
  const bolaIn = { ...bola, token: await signIn(bola.email, env.TEST_DISTRIBUTOR_PASSWORD) }
  await distributorOrders(staff, signedIn, bolaIn)
  await supermarkets(staff, signedIn, bolaIn)
  await businessRecords(staff)
  check()
  process.stdout.write([
    '',
    'Test world ready. Sign in with:',
    '  Admin (localhost:5174): staff@example.test, with the password set as TEST_STAFF_PASSWORD in your .env.local, and the second code from npm run staff:code',
    '  Portal (localhost:5173), with the password set as TEST_DISTRIBUTOR_PASSWORD in your .env.local:',
    '    ada@world.test   Ada Foods, approved: orders at every step, supermarket shares and payouts',
    '    bola@world.test  Bola Stores, approved: two orders, a supermarket share due, an order written off',
    '    chidi@world.test Chidi Supplies, application waiting',
    '    dayo@world.test  Dayo Ventures, declined',
    '    efe@world.test   Efe Traders, closed (cannot sign in)',
    '  Business records: two months ago reopened, last month locked (edited fuel, salaries, a leaver, a loan), this month open (repayments, a paid-off loan, a voided loan, a generator with its receipt and a removed photo, a voided salary, owner money, a sale)',
    '',
  ].join('\n'))
}

await main()
