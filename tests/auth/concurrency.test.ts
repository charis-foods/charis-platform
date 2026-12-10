import { randomUUID } from 'node:crypto'
import { afterEach, expect, onTestFinished, test } from 'vitest'
import { z } from 'zod'
import { createUser, makeStaff, newEmail, removeEverythingFor, removeEverythingSql, signIn, sql, sqlLater, staffSignIn, type TestUser } from './local'
import { fillCart, newDistributor, placeOrder, quote, type Distributor } from './orders'

const remember = (email: string): void => { onTestFinished(() => { removeEverythingFor(email) }) }
afterEach(() => { sql(`update public.admins set status = 'active' where email in ('staff@example.test', 'staff-two@example.test')`) })

const staff = async (): Promise<TestUser> => {
  const email = newEmail()
  remember(email)
  const user = await createUser(email)
  makeStaff(user)
  await staffSignIn(user)
  return user
}
const as = (id: string, statement: string): string => {
  const session = sql(`select id from auth.sessions where user_id = '${id}' order by created_at desc limit 1`)
  return `select set_config('request.jwt.claims', '${JSON.stringify({ sub: id, session_id: session, role: 'authenticated', aal: 'aal2' })}', true) is null as skip; ${statement};`
}
const until = async (marker: string, where: string): Promise<boolean> => {
  for (const end = Date.now() + 15_000; Date.now() < end; ) {
    if (sql(`select count(*) from pg_stat_activity where application_name = '${marker}' and ${where}`) === '1') return true
    await new Promise((resolve) => setTimeout(resolve, 40))
  }
  return false
}
const race = async (first: string, second: string): Promise<readonly [string, string]> => {
  const [a, b] = [`a-${randomUUID()}`, `b-${randomUUID()}`]
  const holder = sqlLater(`set application_name = '${a}'; begin; ${first} select pg_sleep(3); commit;`)
  expect(await until(a, `wait_event = 'PgSleep'`)).toBe(true)
  const waiter = sqlLater(`set application_name = '${b}'; begin; ${second} commit;`)
  expect(await until(b, `wait_event_type = 'Lock'`)).toBe(true)
  return [await holder, await waiter]
}
const both = (first: string, second: string): Promise<string[]> => Promise.all([sqlLater(`begin; ${first} commit;`), sqlLater(`begin; ${second} commit;`)])

const version = (order: string): string => sql(`select version from public.orders where id = '${order}'`)
const status = (order: string): string => sql(`select status from public.orders where id = '${order}'`)
const invoice = (order: string): string => sql(`select id from public.invoices where order_id = '${order}' and superseded_at is null`)
const total = (order: string): string => sql(`select total_kobo from public.invoices where order_id = '${order}' and superseded_at is null`)
const buyer = (): Promise<Distributor> => newDistributor(remember)
const readyOrder = async (who: Distributor): Promise<string> => {
  const order = await placeOrder(who)
  sql(`update public.invoices set pdf_status = 'ready', pdf_sha256 = repeat('a', 64), pdf_ready_at = coalesce(pdf_ready_at, now()) where order_id = '${order}'`)
  return order
}
const submit = (who: Distributor, order: string, key: string = randomUUID()): string => {
  const path = `${who.distributorId}/${key}/${randomUUID()}`
  sql(`insert into storage.objects (bucket_id, name, metadata) values ('receipts', '${path}', '{"size": 10, "mimetype": "image/png"}')`)
  return as(who.id, `select public.submit_payment('${order}', '${key}', 100, (now() at time zone 'Africa/Lagos')::date, 'Ada', '', '', array['${path}']) ->> 'result'`)
}
const reviewOrder = async (who: Distributor): Promise<string> => {
  const order = await readyOrder(who)
  await sqlLater(`begin; ${submit(who, order)} commit;`)
  expect(status(order)).toBe('payment_under_review')
  return order
}
type Credit = Readonly<{ ref?: string; whole?: string; amount?: string; manual?: boolean; shared?: string }>
const record = (by: TestUser, order: string, { ref = randomUUID(), whole, amount, manual = false, shared }: Credit = {}): string => {
  const credit = JSON.stringify([{ bank_txn_ref: manual ? '' : ref, credit_date: '2026-01-02', bank_amount_kobo: Number(whole ?? total(order)), amount_kobo: Number(amount ?? total(order)), payer: 'Ada', statement_line: 'TRF' }])
  return as(by.id, `select public.record_payment('${order}', ${version(order)}, '${invoice(order)}', '${credit}', null, null, ${shared === undefined ? 'null' : `array['${shared}']::uuid[]`}, ${shared === undefined ? 'null' : `'one transfer'`}, null, null, ${manual ? `'no ref'` : 'null'}, null, null, true) ->> 'result'`)
}
const act = (by: TestUser, name: string, order: string, args: string): string => as(by.id, `select public.${name}('${order}', ${version(order)}, ${args}) ->> 'result'`)
const confirmed = async (by: TestUser, who: Distributor): Promise<string> => {
  const order = await reviewOrder(who)
  await sqlLater(`begin; ${record(by, order)} commit;`)
  expect(status(order)).toBe('payment_confirmed')
  return order
}
const later = `((now() at time zone 'Africa/Lagos')::date + 10)`
const today = `(now() at time zone 'Africa/Lagos')::date`
const place = (who: Distributor, key: string, hash: string): string => as(who.id, `select public.place_order('${key}', '${hash}') ->> 'result'`)
const orders = (who: Distributor): string => sql(`select count(*) from public.orders where distributor_id = '${who.distributorId}'`)

test('two presses of Place order with one key: one waits, and one order', async () => {
  const who = await buyer()
  await fillCart(who)
  const [key, hash] = [randomUUID(), await quote(who)]
  const [a, b] = await race(place(who, key, hash), place(who, key, hash))
  expect(a).toMatch(/^placed$/m)
  expect(orders(who)).toBe('1')
  expect(b).toMatch(/^placed$/m)
})

test('two tabs with different keys: the second finds the cart empty', async () => {
  const who = await buyer()
  await fillCart(who)
  const hash = await quote(who)
  const [a, b] = await race(place(who, randomUUID(), hash), place(who, randomUUID(), hash))
  expect(a).toMatch(/^placed$/m)
  expect(b).toMatch(/^blocked$/m)
  expect(orders(who)).toBe('1')
})

test('placing an order while the account is being closed: closed first refuses it', async () => {
  const [by, who] = [await staff(), await buyer()]
  await fillCart(who)
  const order = place(who, randomUUID(), await quote(who))
  const v = sql(`select version from public.distributors where id = '${who.distributorId}'`)
  const [, b] = await race(as(by.id, `select public.close_distributor('${who.distributorId}', ${v}, 'm', null) ->> 'result'`), order)
  expect(b).toContain('not_allowed')
  expect(orders(who)).toBe('0')
})

const payoutEffects = ({ distributorId }: Distributor): string => sql(`select row(
  (select count(*) from public.payout_accounts where distributor_id = '${distributorId}'),
  (select count(*) from public.payout_account_history where distributor_id = '${distributorId}'),
  (select count(*) from public.distributor_events where distributor_id = '${distributorId}' and type = 'payout_account_changed'),
  (select count(*) from public.notification_jobs where distributor_id = '${distributorId}' and about = 'payout_account')
)::text`)

test('two first payout account saves: the second waits and sees the saved account as stale', async () => {
  const who = await buyer()
  const [a, b] = await race(
    as(who.id, `select public.set_payout_account('Test Bank', 'Ada Test', '0123456789', null) ->> 'result'`),
    as(who.id, `select public.set_payout_account('Other Bank', 'Ada Test', '1111111111', null) ->> 'result'`),
  )
  expect(a).toMatch(/^done$/m)
  expect(b).toMatch(/^stale$/m)
  expect(payoutEffects(who)).toBe('(1,1,1,1)')
  expect(sql(`select row(version, account_number)::text from public.payout_accounts where distributor_id = '${who.distributorId}'`)).toBe('(1,0123456789)')
  expect(sql(`select row(version, account_number)::text from public.payout_account_history where distributor_id = '${who.distributorId}'`)).toBe('(1,0123456789)')
})

test('closing the distributor before a first payout account save refuses the save without payout changes', async () => {
  const [by, who] = [await staff(), await buyer()]
  const v = sql(`select version from public.distributors where id = '${who.distributorId}'`)
  const [a, b] = await race(
    as(by.id, `select public.close_distributor('${who.distributorId}', ${v}, 'Closed', null) ->> 'result'`),
    as(who.id, `select public.set_payout_account('Test Bank', 'Ada Test', '0123456789', null) ->> 'result'`),
  )
  expect(a).toMatch(/^done$/m)
  expect(b).toMatch(/^ERROR:\s+not_allowed$/m)
  expect(payoutEffects(who)).toBe('(0,0,0,0)')
})

test('placing first: the order stands and the account then closes', async () => {
  const [by, who] = [await staff(), await buyer()]
  await fillCart(who)
  const v = sql(`select version from public.distributors where id = '${who.distributorId}'`)
  const [a, b] = await race(place(who, randomUUID(), await quote(who)), as(by.id, `select public.close_distributor('${who.distributorId}', ${v}, 'm', null) ->> 'result'`))
  expect(a).toMatch(/^placed$/m)
  expect(b).toMatch(/^done$/m)
})

test('removing a test account while its invoice PDF is being finished: the removal waits, with no deadlock', async () => {
  const who = await buyer()
  const order = await placeOrder(who)
  const [pdf, removal] = [`pdf-${randomUUID()}`, `removal-${randomUUID()}`]
  const finishing = sqlLater(`set application_name = '${pdf}'; begin; select 1 from public.orders where id = '${order}' for update; select pg_sleep(2);
    select public.finish_invoice_pdf((select id from public.invoices where order_id = '${order}'), repeat('a', 64)); commit;`)
  expect(await until(pdf, `wait_event = 'PgSleep'`)).toBe(true)
  const removing = sqlLater(`set application_name = '${removal}'; ${removeEverythingSql(who.email)}`)
  expect(await until(removal, `wait_event_type = 'Lock'`)).toBe(true)
  const [finished, removed] = await Promise.all([finishing, removing])
  expect(finished).toMatch(/^[tf]$/m)
  expect(finished).not.toContain('ERROR')
  expect(removed).not.toContain('ERROR')
  expect(orders(who)).toBe('0')
})

test('the bank lock moving while an order is placed: the order is refused', async () => {
  const who = await buyer()
  await fillCart(who)
  const order = place(who, randomUUID(), await quote(who))
  onTestFinished(() => { sql(`select private.set_bank_account_lock('TEST BANK (not real)', 'TEST Charis account', '0000000000', 'Charis', 'test')`) })
  const [, b] = await race(`select private.set_bank_account_lock('TEST BANK (not real)', 'TEST Charis account', '1111111111', 'Charis', 'test');`, order)
  expect(b).toMatch(/^blocked$/m)
  expect(orders(who)).toBe('0')
})

test('an order being placed holds the bank lock still', async () => {
  const who = await buyer()
  await fillCart(who)
  onTestFinished(() => { sql(`select private.set_bank_account_lock('TEST BANK (not real)', 'TEST Charis account', '0000000000', 'Charis', 'test')`) })
  const [a] = await race(place(who, randomUUID(), await quote(who)), `select private.set_bank_account_lock('TEST BANK (not real)', 'TEST Charis account', '1111111111', 'Charis', 'test');`)
  expect(a).toMatch(/^placed$/m)
  expect(sql(`select count(*) from public.notification_jobs j join public.orders o on o.id = j.order_id where o.distributor_id = '${who.distributorId}' and j.template = 'do_not_pay'`)).toBe('1')
})

test('the bank lock moving while a new invoice is issued: no invoice with the old account', async () => {
  const [by, who] = [await staff(), await buyer()]
  const order = await reviewOrder(who)
  const amount = String(Number(total(order)) - 100)
  const credit = JSON.stringify([{ bank_txn_ref: randomUUID(), credit_date: '2026-01-02', bank_amount_kobo: Number(amount), amount_kobo: Number(amount) }])
  onTestFinished(() => { sql(`select private.set_bank_account_lock('TEST BANK (not real)', 'TEST Charis account', '0000000000', 'Charis', 'test')`) })
  const [, b] = await race(`select private.set_bank_account_lock('TEST BANK (not real)', 'TEST Charis account', '1111111111', 'Charis', 'test');`,
    as(by.id, `select public.record_payment('${order}', ${version(order)}, '${invoice(order)}', '${credit}', 'new_invoice', 'why', null, null, null, null, null, null, null, true) ->> 'result'`))
  expect(b).toMatch(/^bank_not_ready$/m)
  expect(sql(`select count(*) from public.invoices where order_id = '${order}'`)).toBe('1')
})

test('the same receipt sent twice at once is one submission', async () => {
  const who = await buyer()
  const order = await readyOrder(who)
  const key = randomUUID()
  const statement = submit(who, order, key)
  const [a, b] = await race(statement, statement)
  expect(a).toMatch(/^submitted$/m)
  expect(b).toMatch(/^submitted$/m)
  expect(sql(`select count(*) from public.payment_submissions where order_id = '${order}'`)).toBe('1')
})

type Pair = Readonly<{ name: string; ready: (by: TestUser, who: Distributor) => Promise<string>; first: (by: TestUser, order: string, who: Distributor) => string; second: (by: TestUser, order: string, who: Distributor) => string; refusal: string; want: string }>
const pairs: readonly Pair[] = [
  { name: 'a receipt, then cancelling', ready: (_by, who) => readyOrder(who), first: (_by, order, who) => submit(who, order), second: (by, order) => act(by, 'cancel_order', order, `'r', 'm'`), refusal: 'stale', want: 'payment_under_review' },
  { name: 'cancelling, then a receipt', ready: (_by, who) => readyOrder(who), first: (by, order) => act(by, 'cancel_order', order, `'r', 'm'`), second: (_by, order, who) => submit(who, order), refusal: 'submitted', want: 'cancelled' },
  { name: 'recording twice', ready: (_by, who) => reviewOrder(who), first: (by, order) => record(by, order), second: (by, order) => record(by, order), refusal: 'stale', want: 'payment_confirmed' },
  { name: 'recording, then flagging', ready: (_by, who) => reviewOrder(who), first: (by, order) => record(by, order), second: (by, order) => act(by, 'flag_payment', order, `'other', 'm', null`), refusal: 'stale', want: 'payment_confirmed' },
  { name: 'flagging, then recording', ready: (_by, who) => reviewOrder(who), first: (by, order) => act(by, 'flag_payment', order, `'other', 'm', null`), second: (by, order) => record(by, order), refusal: 'stale', want: 'payment_needs_attention' },
  { name: 'refunding and closing, then scheduling', ready: confirmed, first: (by, order) => act(by, 'record_refund', order, `1, ${today}, 'n', true, 'r', 'm'`), second: (by, order) => act(by, 'schedule_delivery', order, `${later}, null`), refusal: 'stale', want: 'cancelled' },
  { name: 'scheduling, then refunding and closing', ready: confirmed, first: (by, order) => act(by, 'schedule_delivery', order, `${later}, null`), second: (by, order) => act(by, 'record_refund', order, `1, ${today}, 'n', true, 'r', 'm'`), refusal: 'stale', want: 'ready_for_delivery' },
  { name: 'voiding, then scheduling', ready: confirmed, first: (by, order) => as(by.id, `select public.void_payment((select id from public.payment_credits where order_id = '${order}' and voided_at is null), ${version(order)}, 'r', 'm') ->> 'result'`), second: (by, order) => act(by, 'schedule_delivery', order, `${later}, null`), refusal: 'stale', want: 'payment_under_review' },
  { name: 'rescheduling twice', ready: async (by, who) => { const order = await confirmed(by, who); await sqlLater(`begin; ${act(by, 'schedule_delivery', order, `${later}, null`)} commit;`); return order }, first: (by, order) => act(by, 'reschedule_delivery', order, `${later} + 1, 'm', 'r'`), second: (by, order) => act(by, 'reschedule_delivery', order, `${later} + 2, 'm', 'r'`), refusal: 'stale', want: 'ready_for_delivery' },
  { name: 'completing twice', ready: async (by, who) => { const order = await confirmed(by, who); await sqlLater(`begin; ${act(by, 'schedule_delivery', order, `${later}, null`)} commit;`); return order }, first: (by, order) => act(by, 'complete_order', order, `${today}, null, null`), second: (by, order) => act(by, 'complete_order', order, `${today}, null, null`), refusal: 'stale', want: 'delivered' },
  { name: 'completing, then refunding and closing', ready: async (by, who) => { const order = await confirmed(by, who); await sqlLater(`begin; ${act(by, 'schedule_delivery', order, `${later}, null`)} commit;`); return order }, first: (by, order) => act(by, 'complete_order', order, `${today}, null, null`), second: (by, order) => act(by, 'record_refund', order, `1, ${today}, 'n', true, 'r', 'm'`), refusal: 'stale', want: 'delivered' },
  { name: 'reopening, then a receipt', ready: async (by, who) => { const order = await readyOrder(who); await sqlLater(`begin; ${act(by, 'cancel_order', order, `'r', 'm'`)} commit;`); return order }, first: (by, order) => act(by, 'reopen_order', order, `'r', 'm'`), second: (_by, order, who) => submit(who, order), refusal: 'submitted', want: 'payment_under_review' },
  { name: 'a receipt, then reopening from the old screen', ready: async (by, who) => { const order = await readyOrder(who); await sqlLater(`begin; ${act(by, 'cancel_order', order, `'r', 'm'`)} commit;`); return order }, first: (_by, order, who) => submit(who, order), second: (by, order) => act(by, 'reopen_order', order, `'r', 'm'`), refusal: 'stale', want: 'cancelled' },
]
test.each(pairs)('$name: the second waits and is answered', async ({ ready, first, second, refusal, want }) => {
  const [by, who] = [await staff(), await buyer()]
  const order = await ready(by, who)
  const [one, two] = [first(by, order, who), second(by, order, who)]
  const [a, b] = await race(one, two)
  expect(a).toMatch(/^(done|submitted)$/m)
  expect(b).toMatch(new RegExp(`^${refusal}$`, 'm'))
  expect(status(order)).toBe(want)
})

test.each([
  { name: 'one reference on two orders', a: { ref: 'RACE' }, b: { ref: 'race' }, refusal: 'reference_used' },
  { name: 'two unreferenced credits alike', a: { manual: true }, b: { manual: true }, refusal: 'similar' },
  { name: 'one with a reference and one without', a: {}, b: { manual: true }, refusal: 'similar' },
] as const)('$name: the second waits and is refused', async ({ a, b, refusal }) => {
  const [by, who, other] = [await staff(), await buyer(), await buyer()]
  const [first, second] = [await reviewOrder(who), await reviewOrder(other)]
  const marker = randomUUID()
  const [one, two] = await race(record(by, first, { ...a, ...('ref' in a ? { ref: `${a.ref}-${marker}` } : {}) }), record(by, second, { ...b, ...('ref' in b ? { ref: `${b.ref} ${marker}` } : {}) }))
  expect(one).toMatch(/^done$/m)
  expect(two).toContain(refusal)
  expect(status(second)).toBe('payment_under_review')
})

test('one transfer shared by two orders at once never passes the whole', async () => {
  const [by, who, other] = [await staff(), await buyer(), await buyer()]
  const base = await confirmed(by, who)
  const ref = randomUUID()
  sql(`select set_config('charis.personal_data_removal', 'on', false); update public.payment_credits set ref_key = private.ref_key('${ref}'), bank_txn_ref = '${ref}', bank_amount_kobo = amount_kobo * 2 where order_id = '${base}'`)
  const [first, second] = [await reviewOrder(other), await reviewOrder(await buyer())]
  const whole = String(Number(total(base)) * 2)
  const [one, two] = await race(record(by, first, { ref, whole, shared: base }), record(by, second, { ref, whole, shared: base }))
  expect(one).toMatch(/^done$/m)
  expect(two).toMatch(/reference_used|over_credit/)
})

test('a removed admin who was waiting is refused', async () => {
  const [by, who] = [await staff(), await buyer()]
  const order = await reviewOrder(who)
  const [, b] = await race(`update public.admins set status = 'removed' where user_id = '${by.id}';`, record(by, order))
  expect(b).toContain('not_allowed')
  expect(status(order)).toBe('payment_under_review')
})

test('approving and declining at once: one decision', async () => {
  const by = await staff()
  const email = newEmail()
  remember(email)
  const user = await createUser(email)
  await signIn(user)
  sql(`insert into public.distributors (user_id, contact_name, business_name, email, phone, location_id, delivery_address, terms_accepted_at, terms_version, created_at, updated_at) values ('${user.id}', 'A', 'B', '${email}', '08031234567', 1, 'C', now(), '2026-11-30-draft', now(), now())`)
  const id = z.uuid().parse(sql(`select id from public.distributors where email = '${email}'`))
  const [a, b] = await race(as(by.id, `select public.approve_distributor('${id}', 1, null, null) ->> 'result'`), as(by.id, `select public.decline_distributor('${id}', 1, 'm', null) ->> 'result'`))
  expect(a).toMatch(/^done$/m)
  expect(b).toMatch(/^stale$/m)
  expect(sql(`select approval_status from public.distributors where id = '${id}'`)).toBe('approved')
})

test('two resends at once give one replacement', async () => {
  const by = await staff()
  const id = sql(`insert into public.notification_jobs (audience, recipient, template, payload, status, created_at) values ('owner', 'x@example.test', 'owner_notice', '{}', 'failed', now()) returning id`)
  onTestFinished(() => { sql(`with r as (select replaced_by as id from public.notification_jobs where id = '${id}') , c as (update public.notification_jobs set replaced_by = null where id = '${id}' returning 1) select 1; `); sql(`update public.notification_jobs set replaced_by = null where id = '${id}'; delete from public.notification_jobs where recipient = 'x@example.test'`) })
  const statement = as(by.id, `select public.resend_notification('${id}', true) ->> 'result'`)
  const [a, b] = await race(statement, statement)
  expect(a).toMatch(/^done$/m)
  expect(b).toMatch(/^replaced$/m)
})

test('20 times at once: one order, one acceptance, one reference', async () => {
  const [by, who] = [await staff(), await buyer()]
  for (let n = 0; n < 20; n += 1) {
    await fillCart(who)
    const hash = await quote(who)
    const key = randomUUID()
    const before = Number(orders(who))
    await both(place(who, key, hash), place(who, n % 2 === 0 ? key : randomUUID(), hash))
    expect(Number(orders(who))).toBe(before + 1)
    const order = sql(`select id from public.orders where distributor_id = '${who.distributorId}' order by issued_at desc limit 1`)
    sql(`update public.invoices set pdf_status = 'ready', pdf_sha256 = repeat('a', 64), pdf_ready_at = coalesce(pdf_ready_at, now()) where order_id = '${order}'`)
    await both(submit(who, order), submit(who, order))
    expect(sql(`select count(*) from public.payment_submissions where order_id = '${order}'`)).toBe('1')
    await both(record(by, order), record(by, order))
    expect(sql(`select (select count(*) from public.payment_confirmations where order_id = '${order}') || '/' || (select count(*) from public.payment_credits where order_id = '${order}')`)).toBe('1/1')
    await both(act(by, 'schedule_delivery', order, `${later}, null`), act(by, 'schedule_delivery', order, `${later} + 1, null`))
    await both(act(by, 'complete_order', order, `${today}, null, null`), act(by, 'record_refund', order, `1, ${today}, 'n', true, 'r', 'm'`))
    expect(['delivered', 'cancelled']).toContain(status(order))
  }
}, 240_000)
