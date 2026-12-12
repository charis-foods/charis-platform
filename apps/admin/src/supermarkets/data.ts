import { Answered, call, NotAllowed, Refused, type Args, type Functions } from '@charis/shared/lib/call'
import type { UseQueryResult } from '@tanstack/react-query'
import { z } from 'zod'
import { db } from '../auth/client'
import { pattern, rows, useRead } from '../data'

const when = z.iso.datetime({ offset: true })
const day = z.iso.date()

export const shareStatus = z.enum(['none', 'paid_out', 'adjusted', 'forfeited', 'nothing', 'due', 'pending'])
export type ShareStatus = z.infer<typeof shareStatus>
export const paymentStatus = z.enum(['cancelled', 'written_off', 'overpaid', 'paid', 'unpaid', 'part_paid'])
export type PaymentStatus = z.infer<typeof paymentStatus>
export const deliveryStatus = z.enum(['invoiced', 'scheduled', 'delivered', 'cancelled'])
export type DeliveryStatus = z.infer<typeof deliveryStatus>

const orderSchema = z.object({
  id: z.uuid(), order_number: z.string(), invoice_number: z.string(), account_id: z.uuid(), account_name: z.string(), account_ref: z.string(), account_state: z.string(), outlet_id: z.uuid(),
  branch_name: z.string().nullable(), branch_label: z.string().nullable(), branch_town: z.string().nullable(), branch_address: z.string().nullable(), branch_phone: z.string().nullable(),
  distributor_id: z.uuid().nullable(), distributor_name: z.string().nullable(), dealer_ref: z.string().nullable(), distributor_status: z.string().nullable(),
  status: deliveryStatus, delivery_date: day.nullable(), delivered_on: day.nullable(), received_by: z.string().nullable(), delivery_charge_kobo: z.number(), distributor_part_kobo: z.number(),
  written_off_at: when.nullable(), written_off_kobo: z.number().nullable(), write_off_reason: z.string().nullable(), forfeited_closed_at: when.nullable(), forfeited_unlinked_at: when.nullable(),
  invoice_total_kobo: z.number(), margin_kobo: z.number(), received_kobo: z.number(), balance_kobo: z.number(), payment_status: paymentStatus, share_kobo: z.number(), paid_out_kobo: z.number(),
  share_owed_kobo: z.number(), share_status: shareStatus, forfeit_cause: z.enum(['closed', 'unlinked', 'written_off']).nullable(), complete: z.boolean(), money_recorded: z.boolean(),
  days_since_delivery: z.number().nullable(), bank_ok: z.boolean(), distributor_reason: z.string().nullable(), pdf_pending: z.boolean().nullable(), needs_new_version: z.boolean().nullable(), entered_by_name: z.string().nullable(), late: z.boolean().nullable(), entered_by: z.uuid(), created_at: when, updated_at: when, version: z.number(), settled_kobo: z.number(),
  lpo_number: z.string().nullable(), receipt_ok: z.boolean(),
})
export type SmOrder = z.infer<typeof orderSchema>

const lineSchema = z.object({ id: z.number(), line_no: z.number(), variant_id: z.uuid(), product_name: z.string(), variant_label: z.string(), ordering_unit: z.string(), units_per_ordering_unit: z.number(),
  sm_unit_price_kobo: z.number(), dist_unit_price_kobo: z.number().nullable(), qty_ordered: z.number(), qty_delivered: z.number().nullable(), qty_returned: z.number(), removed: z.boolean() })
export type SmLine = z.infer<typeof lineSchema>
const invoiceSchema = z.object({ id: z.uuid(), version_no: z.number(), issued_at: when, reason: z.string().nullable(), distributor_reason: z.string().nullable(), cancelled: z.boolean(), total_kobo: z.number(),
  margin_kobo: z.number(), received_at_issue_kobo: z.number(), pdf_status: z.enum(['pending', 'ready']), superseded_at: when.nullable(), lpo_number: z.string().nullable() })
export type SmInvoice = z.infer<typeof invoiceSchema>
const paymentSchema = z.object({ id: z.uuid(), method: z.enum(['transfer', 'cash', 'cheque']), received_on: day, amount_kobo: z.number(), bank_txn_ref: z.string().nullable(), cheque_bank: z.string().nullable(),
  cheque_number: z.string().nullable(), manual_payer: z.string().nullable(), manual_statement_line: z.string().nullable(), manual_reason: z.string().nullable(), bank_amount_kobo: z.number().nullable(), note: z.string().nullable(), at: when, by: z.uuid(), corrects: z.uuid().nullable(), voided_at: when.nullable(), void_reason: z.string().nullable() })
export type SmPayment = z.infer<typeof paymentSchema>
const refundSchema = z.object({ id: z.uuid(), amount_kobo: z.number(), refunded_on: day, note: z.string().nullable(), reason: z.string().nullable(), at: when, voided_at: when.nullable() })
const returnSchema = z.object({ id: z.uuid(), line_no: z.number(), qty: z.number(), reason: z.string(), distributor_reason: z.string().nullable(), at: when, voided_at: when.nullable() })
const moveSchema = z.object({ id: z.uuid(), from_order_id: z.uuid(), to_order_id: z.uuid(), amount_kobo: z.number(), reason: z.string(), at: when, voided_at: when.nullable() })
export type SmMove = z.infer<typeof moveSchema>
const settlementSchema = z.object({ id: z.uuid(), kind: z.enum(['adjustment', 'share']), amount_kobo: z.number(), note: z.string(), by: z.uuid(), at: when, payout_id: z.uuid().nullable(), undone_at: when.nullable(), undone_by: z.uuid().nullable(), undo_reason: z.string().nullable(), distributor_payouts: z.object({ void_reason: z.string().nullable(), paid_on: day }).nullable() })
export type SmSettlement = z.infer<typeof settlementSchema>
const eventSchema = z.object({ id: z.number(), type: z.string(), actor_id: z.uuid().nullable(), at: when, data: z.record(z.string(), z.unknown()) })
export type SmEvent = z.infer<typeof eventSchema>

const accountSchema = z.object({
  id: z.uuid(), account_ref: z.string(), name: z.string(), billing_mode: z.enum(['branch', 'head_office']), contact_name: z.string(), phone_e164: z.string(), email: z.string().nullable(),
  billing_address: z.string(), state: z.string(), internal_note: z.string().nullable(), status: z.enum(['active', 'closed']), version: z.number(), created_at: when, updated_at: when,
  branch_count: z.number(), owed_kobo: z.number(), credit_kobo: z.number(), balance_kobo: z.number(), last_order_at: when.nullable(), open_orders: z.number(),
})
export type SmAccount = z.infer<typeof accountSchema>
const branchSchema = z.object({
  outlet_id: z.uuid(), account_id: z.uuid(), distributor_id: z.uuid().nullable(), linked_since: when.nullable(), version: z.number(), name: z.string().nullable(), branch_label: z.string().nullable(),
  address: z.string().nullable(), phone_e164: z.string().nullable(), outlet_status: z.enum(['draft', 'published', 'hidden']), town: z.string().nullable(), state: z.string().nullable(),
  distributor_name: z.string().nullable(), distributor_status: z.string().nullable(), order_count: z.number(), open_orders: z.number(), unpaid_shares: z.number(), owed_kobo: z.number(), incomplete: z.boolean(),
})
export type SmBranch = z.infer<typeof branchSchema>
const unlinkSchema = z.object({ event_id: z.number(), outlet_id: z.uuid(), account_id: z.uuid().nullable(), distributor_id: z.uuid(), distributor_name: z.string(), at: when, reason: z.string().nullable(), forfeited_count: z.number(), forfeited_kobo: z.number() })
export type SmUnlink = z.infer<typeof unlinkSchema>
const closeSchema = z.object({ event_id: z.number(), distributor_id: z.uuid(), at: when, reopened_at: when.nullable(), forfeited_count: z.number(), forfeited_kobo: z.number(), orders_meanwhile: z.number() })
export type SmClose = z.infer<typeof closeSchema>
const owedSchema = z.object({ account_id: z.uuid(), name: z.string(), account_ref: z.string(), state: z.string(), phone_e164: z.string(), owed_kobo: z.number(), unpaid_count: z.number(), oldest_delivered_on: day, days_since: z.number(), distributor_ids: z.array(z.uuid()).nullable() })
export type SmOwed = z.infer<typeof owedSchema>
const payoutRowSchema = z.object({
  distributor_id: z.uuid(), business_name: z.string(), dealer_ref: z.string(), approval_status: z.string(), phone: z.string(), trusted_phone: z.string().nullable(), trusted_phone_set_at: when.nullable(), distributor_version: z.number(),
  due_kobo: z.number(), due_count: z.number(), pending_kobo: z.number(), adjustments_kobo: z.number(), payable_kobo: z.number(), last_paid_on: day.nullable(), last_total_kobo: z.number().nullable(),
  account_changed_at: when.nullable(), phone_changed_at: when.nullable(), last_recorded_at: when.nullable(),
})
export type SmPayoutRow = z.infer<typeof payoutRowSchema>
const payoutSchema = z.object({
  id: z.uuid(), distributor_id: z.uuid(), paid_on: day, method: z.enum(['transfer', 'cash', 'cheque']), reference: z.string().nullable(), account_snapshot: z.object({ bank_name: z.string(), account_name: z.string(), account_number: z.string() }).loose(),
  phone_number_called: z.string().nullable(), trusted_phone_at_record: z.string().nullable(), account_changed_after_call: z.boolean(), phone_confirmed: z.boolean(), total_kobo: z.number(), corrects: z.uuid().nullable(),
  correct_reason: z.string().nullable(), version: z.number(), recorded_at: when, voided_at: when.nullable(), void_reason: z.string().nullable(),
  lines: z.array(z.object({ order_id: z.uuid(), invoice_number: z.string(), amount_kobo: z.number(), reason: z.string().nullable() })), has_settlement: z.boolean(), kept_money: z.boolean(), kept_part_undone: z.boolean(),
})
export type SmPayout = z.infer<typeof payoutSchema>
const payoutAccountSchema = z.object({ distributor_id: z.uuid(), bank_name: z.string(), account_name: z.string(), account_number: z.string(), changed_at: when, version: z.number() })
export type SmPayoutAccount = z.infer<typeof payoutAccountSchema>
const totalsSchema = z.object({ owed_by_supermarkets_kobo: z.number(), owed_to_distributors_kobo: z.number(), to_deliver_this_week: z.number() })
const queueSchema = z.object({ queue: z.enum(['sm_pdf', 'sm_new_version', 'sm_late_delivery', 'sm_credit', 'payout_changed', 'trusted_phone_missing', 'payout_check_overdue']), n: z.number(), oldest: z.string().nullable() })
export type SmQueue = z.infer<typeof queueSchema>
const priceSchema = z.object({ id: z.uuid(), label: z.string(), product: z.string(), dist_kobo: z.number().nullable(), sm_kobo: z.number().nullable(), sm_version: z.number().nullable(), unit_ok: z.boolean() })
export type SmPrice = z.infer<typeof priceSchema>
const statementSchema = z.object({ opening_kobo: z.number().nullable(), closing_kobo: z.number(), rows: z.array(z.object({ at: when, invoice_number: z.string(), branch: z.string().nullable(), branch_label: z.string().nullable(), what: z.string(), reference: z.string().nullable(), charge_kobo: z.number(), payment_kobo: z.number(), balance_kobo: z.number() })) })
export type SmStatement = z.infer<typeof statementSchema>
const checkSchema = z.object({ id: z.number(), period_from: day, period_to: day, matched: z.number(), note: z.string().nullable(), done_at: when })
const outletSchema = z.object({ id: z.uuid(), name: z.string().nullable(), branch_label: z.string().nullable(), address: z.string().nullable(), town_name: z.string().nullable(), phone_e164: z.string().nullable() })
export type OutletChoice = z.infer<typeof outletSchema>
const distributorChoiceSchema = z.object({ id: z.uuid(), business_name: z.string(), dealer_ref: z.string() })

export type OrderFilter = Readonly<{ tab: string; text: string; state: string; distributor: string; account?: string; from?: string; to?: string }>

const queueIds = async (tab: string): Promise<string[] | null> => {
  const view = tab === 'q_pdf' ? 'admin_sm_late_pdfs' : tab === 'q_new_version' ? 'admin_sm_stale_copies' : null
  if (view === null) return null
  const query = view === 'admin_sm_stale_copies' ? db.from(view).select('order_id').eq('in_queue', true) : db.from(view).select('order_id')
  return rows(z.object({ order_id: z.uuid() }), await query.throwOnError()).map((x) => x.order_id)
}

const ordersQuery = (filter: OrderFilter, ids: string[] | null, head: boolean) => {
  let q = db.from('admin_sm_orders').select('*', head ? { count: 'exact', head: true } : {})
  if (!head) q = q.limit(500)
  if (filter.account !== undefined) q = q.eq('account_id', filter.account)
  if (filter.state !== '') q = q.eq('account_state', filter.state)
  if (filter.distributor !== '') q = q.eq('distributor_id', filter.distributor)
  if (filter.from !== undefined && filter.from !== '') q = q.gte('created_at', `${filter.from}T00:00:00+01:00`)
  if (filter.to !== undefined && filter.to !== '') q = q.lte('created_at', `${filter.to}T23:59:59+01:00`)
  if (filter.text.trim() !== '') q = q.or(['account_name', 'branch_name', 'invoice_number', 'account_ref', 'lpo_number'].map((c) => `${c}.ilike."${pattern(filter.text)}"`).join(','))
  if (filter.tab === 'deliver') q = q.in('status', ['invoiced', 'scheduled']).order('delivery_date', { nullsFirst: false })
  else if (filter.tab === 'unpaid') q = q.eq('status', 'delivered').eq('complete', false).order('delivered_on')
  else if (filter.tab === 'complete') q = q.eq('complete', true).neq('status', 'cancelled').is('written_off_at', null).order('created_at', { ascending: false })
  else if (filter.tab === 'written_off') q = q.not('written_off_at', 'is', null).order('created_at', { ascending: false })
  else if (filter.tab === 'cancelled') q = q.eq('status', 'cancelled').order('created_at', { ascending: false })
  else if (ids !== null) q = q.in('id', ids).order('created_at')
  else if (filter.tab === 'q_late') q = q.eq('late', true).order('delivery_date')
  else if (filter.tab === 'q_credit') q = q.gt('balance_kobo', 0).neq('status', 'cancelled').order('created_at')
  else q = q.order('created_at', { ascending: false })
  return q
}

export const useSmOrders = (filter: OrderFilter): UseQueryResult<readonly SmOrder[]> =>
  useRead(['sm-orders', filter], async () => rows(orderSchema, await ordersQuery(filter, await queueIds(filter.tab), false).throwOnError()))

export const orderTabs = ['deliver', 'unpaid', 'complete', 'written_off', 'cancelled', 'all'] as const

export const useSmTabCounts = (filter: OrderFilter): UseQueryResult<Readonly<Record<string, number>>> =>
  useRead(['sm-tab-counts', { ...filter, tab: '' }], async () => Object.fromEntries(await Promise.all(orderTabs.map(async (tab) => [tab, (await ordersQuery({ ...filter, tab }, null, true).throwOnError()).count ?? 0] as const))))

export const useSmOrder = (id: string): UseQueryResult<SmOrder | null> =>
  useRead(['sm-order', id], async () => rows(orderSchema, await db.from('admin_sm_orders').select('*').eq('id', id).throwOnError())[0] ?? null)

export type SmOrderDetail = Readonly<{ version: number; lines: readonly SmLine[]; invoices: readonly SmInvoice[]; payments: readonly SmPayment[]; refunds: readonly z.infer<typeof refundSchema>[]; returns: readonly z.infer<typeof returnSchema>[]; moves: readonly SmMove[]; events: readonly SmEvent[]; settlements: readonly SmSettlement[] }>

export const useSmOrderDetail = (id: string): UseQueryResult<SmOrderDetail> =>
  useRead(['sm-order-detail', id], async () => {
    const [lines, invoices, payments, refunds, returns, moves, events, settlements] = await Promise.all([
      db.from('sm_orders').select('version, sm_order_lines(*)').eq('id', id).order('line_no', { referencedTable: 'sm_order_lines' }).throwOnError(),
      db.from('sm_invoices').select('id, version_no, issued_at, reason, distributor_reason, cancelled, total_kobo, margin_kobo, received_at_issue_kobo, pdf_status, superseded_at, lpo_number').eq('order_id', id).order('version_no', { ascending: false }).throwOnError(),
      db.from('sm_payments').select('id, method, received_on, amount_kobo, bank_txn_ref, cheque_bank, cheque_number, manual_payer, manual_statement_line, manual_reason, bank_amount_kobo, note, at, by, corrects, voided_at, void_reason').eq('order_id', id).order('at').throwOnError(),
      db.from('sm_refunds').select('id, amount_kobo, refunded_on, note, reason, at, voided_at').eq('order_id', id).order('at').throwOnError(),
      db.from('sm_returns').select('id, line_no, qty, reason, distributor_reason, at, voided_at').eq('order_id', id).order('at').throwOnError(),
      db.from('sm_credit_moves').select('id, from_order_id, to_order_id, amount_kobo, reason, at, voided_at').or(`from_order_id.eq.${id},to_order_id.eq.${id}`).order('at').throwOnError(),
      db.from('sm_events').select('id, type, actor_id, at, data').eq('order_id', id).order('id', { ascending: false }).throwOnError(),
      db.from('sm_adjustment_settlements').select('id, kind, amount_kobo, note, by, at, payout_id, undone_at, undone_by, undo_reason, distributor_payouts(void_reason, paid_on)').eq('order_id', id).order('at').throwOnError(),
    ])
    const head = rows(z.object({ version: z.number(), sm_order_lines: z.array(lineSchema) }), lines)[0]
    return { version: head?.version ?? -1, lines: head?.sm_order_lines ?? [], invoices: rows(invoiceSchema, invoices), payments: rows(paymentSchema, payments), refunds: rows(refundSchema, refunds), returns: rows(returnSchema, returns), moves: rows(moveSchema, moves), events: rows(eventSchema, events), settlements: rows(settlementSchema, settlements) }
  })

export const useSmAccounts = (text = ''): UseQueryResult<readonly SmAccount[]> =>
  useRead(['sm-accounts', text], async () => {
    let q = db.from('admin_sm_accounts').select('*').order('name').limit(500)
    if (text.trim() !== '') q = q.or(['name', 'account_ref'].map((c) => `${c}.ilike."${pattern(text)}"`).join(','))
    return rows(accountSchema, await q.throwOnError())
  })
export const useSmAccount = (id: string): UseQueryResult<SmAccount | null> =>
  useRead(['sm-account', id], async () => rows(accountSchema, await db.from('admin_sm_accounts').select('*').eq('id', id).throwOnError())[0] ?? null)
export const useSmBranches = (account?: string): UseQueryResult<readonly SmBranch[]> =>
  useRead(['sm-branches', account ?? ''], async () => {
    let q = db.from('admin_sm_branches').select('*').order('name')
    if (account !== undefined) q = q.eq('account_id', account)
    return rows(branchSchema, await q.throwOnError())
  })
export const useSmDistributorBranches = (distributor: string): UseQueryResult<readonly SmBranch[]> =>
  useRead(['sm-distributor-branches', distributor], async () => rows(branchSchema, await db.from('admin_sm_branches').select('*').eq('distributor_id', distributor).order('name').throwOnError()))
export const useSmUnassigned = (outlets: readonly string[]): UseQueryResult<readonly SmOrder[]> =>
  useRead(['sm-unassigned', outlets], async () => outlets.length === 0 ? [] : rows(orderSchema, await db.from('admin_sm_orders').select('*').is('distributor_id', null).neq('status', 'cancelled').in('outlet_id', [...outlets]).throwOnError()))
export const useSmUnlinks = (account: string): UseQueryResult<readonly SmUnlink[]> =>
  useRead(['sm-unlinks', account], async () => rows(unlinkSchema, await db.from('admin_sm_unlinks').select('*').eq('account_id', account).order('at', { ascending: false }).throwOnError()))
export const useSmCloses = (distributor: string): UseQueryResult<readonly SmClose[]> =>
  useRead(['sm-closes', distributor], async () => rows(closeSchema, await db.from('admin_sm_closes').select('*').eq('distributor_id', distributor).order('at', { ascending: false }).throwOnError()))
export const useSmOwed = (state: string, distributor: string): UseQueryResult<readonly SmOwed[]> =>
  useRead(['sm-owed', state, distributor], async () => {
    let q = db.from('admin_sm_owed').select('*').order('oldest_delivered_on')
    if (state !== '') q = q.eq('state', state)
    if (distributor !== '') q = q.contains('distributor_ids', [distributor])
    return rows(owedSchema, await q.throwOnError())
  })
export const useSmPayoutRows = (): UseQueryResult<readonly SmPayoutRow[]> =>
  useRead(['sm-payouts'], async () => rows(payoutRowSchema, await db.from('admin_sm_payouts').select('*').order('business_name').throwOnError()))
export const useSmPayoutRow = (distributor: string): UseQueryResult<SmPayoutRow | null> =>
  useRead(['sm-payout', distributor], async () => rows(payoutRowSchema, await db.from('admin_sm_payouts').select('*').eq('distributor_id', distributor).throwOnError())[0] ?? null)
export const useSmPayouts = (distributor: string): UseQueryResult<readonly SmPayout[]> =>
  useRead(['sm-payout-history', distributor], async () => rows(payoutSchema, await db.from('admin_sm_payout_history').select('*').eq('distributor_id', distributor).order('recorded_at', { ascending: false }).throwOnError()))
export const useSmPayoutAccount = (distributor: string): UseQueryResult<SmPayoutAccount | null> =>
  useRead(['sm-payout-account', distributor], async () => rows(payoutAccountSchema, await db.from('payout_accounts').select('*').eq('distributor_id', distributor).throwOnError())[0] ?? null)
export const useSmDistributorOrders = (distributor: string | null): UseQueryResult<readonly SmOrder[]> =>
  useRead(['sm-distributor-orders', distributor ?? ''], async () => distributor === null ? [] : rows(orderSchema, await db.from('admin_sm_orders').select('*').eq('distributor_id', distributor).order('created_at', { ascending: false }).throwOnError()))
export const useSmRestoreCandidates = (closeEvent: number): UseQueryResult<readonly string[]> =>
  useRead(['sm-restore-candidates', closeEvent], async () => rows(z.object({ order_id: z.uuid() }), await db.from('admin_sm_restore_candidates').select('order_id').eq('close_event_id', closeEvent).order('order_id').throwOnError()).map((x) => x.order_id))
export const useSmTotals = (): UseQueryResult<z.infer<typeof totalsSchema> | null> =>
  useRead(['sm-totals'], async () => rows(totalsSchema, await db.from('admin_sm_totals').select('*').throwOnError())[0] ?? null, true)
export const useSmQueues = (): UseQueryResult<readonly SmQueue[]> =>
  useRead(['sm-queues'], async () => rows(queueSchema, await db.from('admin_sm_queue_counts').select('*').throwOnError()), true)
export const useSmChecks = (): UseQueryResult<readonly z.infer<typeof checkSchema>[]> =>
  useRead(['sm-checks'], async () => rows(checkSchema, await db.from('payout_checks').select('id, period_from, period_to, matched, note, done_at').order('done_at', { ascending: false }).limit(10).throwOnError()))
export const useSmStatement = (account: string, from: string, to: string): UseQueryResult<SmStatement> =>
  useRead(['sm-statement', account, from, to], () => call(db, statementSchema, 'admin_sm_statement', { account, date_from: from === '' ? null : from, date_to: to === '' ? null : to }))
export const useForfeitPreview = (distributor: string): UseQueryResult<Readonly<{ count: number; total_kobo: number }>> =>
  useRead(['sm-forfeit', distributor], () => call(db, z.object({ count: z.number(), total_kobo: z.number() }), 'admin_sm_forfeit_preview', { distributor_id: distributor }))
export const useSmPrices = (): UseQueryResult<readonly SmPrice[]> =>
  useRead(['sm-prices'], async () => {
    const reply = await db.from('product_variants').select('id, label, ordering_unit, units_per_ordering_unit, products(name), variant_prices(price_kobo), variant_sm_prices(price_kobo, version)').order('label').throwOnError()
    const raw = z.array(z.object({ id: z.uuid(), label: z.string(), ordering_unit: z.string().nullable(), units_per_ordering_unit: z.number().nullable(), products: z.object({ name: z.string() }), variant_prices: z.object({ price_kobo: z.number() }).nullable(), variant_sm_prices: z.object({ price_kobo: z.number(), version: z.number() }).nullable() })).parse(reply.data)
    return z.array(priceSchema).parse(raw.map((v) => ({ id: v.id, label: v.label, product: v.products.name, dist_kobo: v.variant_prices?.price_kobo ?? null, sm_kobo: v.variant_sm_prices?.price_kobo ?? null, sm_version: v.variant_sm_prices?.version ?? null,
      unit_ok: v.ordering_unit !== null && v.ordering_unit.trim() !== '' && v.units_per_ordering_unit !== null }))
      .sort((a, b) => a.product.localeCompare(b.product) || a.label.localeCompare(b.label)))
  })
export const useOutletChoices = (text: string, pick = ''): UseQueryResult<readonly OutletChoice[]> =>
  useRead(['sm-outlet-choices', text, pick], async () => {
    let q = db.from('admin_sm_outlet_choices').select('id, name, branch_label, address, town_name, phone_e164').order('name').limit(20)
    if (text.trim() !== '') q = q.or(['name', 'branch_label', 'address'].map((c) => `${c}.ilike."${pattern(text)}"`).join(','))
    else if (pick !== '') q = q.eq('id', pick)
    return rows(outletSchema, await q.throwOnError())
  })
export const useApprovedDistributors = (): UseQueryResult<readonly z.infer<typeof distributorChoiceSchema>[]> =>
  useRead(['sm-approved'], async () => rows(distributorChoiceSchema, await db.from('distributors').select('id, business_name, dealer_ref').eq('approval_status', 'approved').order('business_name').throwOnError()))
export const useStates = (): UseQueryResult<readonly string[]> =>
  useRead(['sm-states'], async () => [...new Set(rows(z.object({ state: z.string() }), await db.from('locations').select('state').order('state').throwOnError()).map((l) => l.state))])

export const replySchema = z.object({ result: z.string(), id: z.union([z.string(), z.number()]).optional(), version: z.number().nullable().optional(), orders: z.unknown().optional(), by: z.string().nullable().optional(), at: z.string().nullable().optional(),
  open_orders: z.number().optional(), unpaid_shares: z.number().optional(), credit_kobo: z.number().optional(), invoice_number: z.string().optional(), total_kobo: z.number().optional(),
  replayed: z.boolean().optional(), forfeited: z.number().optional(), forfeited_kobo: z.number().optional(), left_kobo: z.number().optional(), entered_at: z.string().optional(), accounts: z.array(z.object({ id: z.uuid(), name: z.string(), account_ref: z.string() })).optional() }).loose()
export type Reply = z.infer<typeof replySchema>
export type Outcome =
  | Readonly<{ kind: 'reply'; reply: Reply }>
  | Readonly<{ kind: 'refused'; fields: Readonly<Record<string, string>> }>
  | Readonly<{ kind: 'stopped'; code: string; detail: string }>
  | Readonly<{ kind: 'not_allowed' }>
  | Readonly<{ kind: 'offline' }>

const errorSchema = z.object({ message: z.string(), details: z.string().nullable().optional(), code: z.string().optional() })

export const send = async <F extends keyof Functions>(name: F, args: Args<F>): Promise<Outcome> => {
  try {
    return { kind: 'reply', reply: await call(db, replySchema, name, args) }
  } catch (error) {
    if (error instanceof Refused) return { kind: 'refused', fields: error.fields }
    if (error instanceof NotAllowed) return { kind: 'not_allowed' }
    if (error instanceof Answered) return { kind: 'stopped', code: error.code, detail: JSON.stringify(error.detail) }
    const failed = errorSchema.safeParse(error)
    if (failed.success && failed.data.code === 'P0001') return { kind: 'stopped', code: failed.data.message, detail: failed.data.details ?? '' }
    return { kind: 'offline' }
  }
}

export const shareWords: Readonly<Record<ShareStatus, Readonly<{ words: string; look: 'awaiting' | 'confirmed' | 'delivered' | 'attention' | 'cancelled' }>>> = {
  none: { words: 'No distributor', look: 'awaiting' }, pending: { words: 'Pending', look: 'awaiting' }, due: { words: 'Due', look: 'confirmed' }, paid_out: { words: 'Paid out', look: 'delivered' },
  adjusted: { words: 'Adjusted', look: 'attention' }, nothing: { words: 'No share', look: 'awaiting' }, forfeited: { words: 'Forfeited', look: 'awaiting' },
}
export const shareLabel = (o: Readonly<{ share_status: ShareStatus; paid_out_kobo: number; settled_kobo: number }>): Readonly<{ words: string; look: 'awaiting' | 'confirmed' | 'delivered' | 'attention' | 'cancelled' }> =>
  o.share_status === 'paid_out' && o.settled_kobo > 0 ? { words: o.paid_out_kobo > 0 ? 'Paid out, part settled outside the site' : 'Settled outside the site', look: 'delivered' } : shareWords[o.share_status]
export const causeWords: Readonly<Record<'closed' | 'unlinked' | 'written_off', string>> = { closed: 'account closed', unlinked: 'branch unlinked', written_off: 'debt written off' }
export const paymentWords: Readonly<Record<PaymentStatus, Readonly<{ words: string; look: 'awaiting' | 'confirmed' | 'attention' | 'cancelled' }>>> = {
  unpaid: { words: 'Unpaid', look: 'awaiting' }, part_paid: { words: 'Part paid', look: 'awaiting' }, paid: { words: 'Paid', look: 'confirmed' }, overpaid: { words: 'Paid', look: 'confirmed' },
  written_off: { words: 'Written off', look: 'attention' }, cancelled: { words: 'Cancelled', look: 'cancelled' },
}
export const deliveryWords: Readonly<Record<DeliveryStatus, Readonly<{ words: string; look: 'awaiting' | 'ready' | 'delivered' | 'cancelled' }>>> = {
  invoiced: { words: 'Invoiced', look: 'awaiting' }, scheduled: { words: 'Delivery date set', look: 'ready' }, delivered: { words: 'Delivered', look: 'delivered' }, cancelled: { words: 'Cancelled', look: 'cancelled' },
}
export const phoneShown = (e164: string | null): string => (e164 === null ? '' : `0${e164.slice(4, 7)} ${e164.slice(7, 10)} ${e164.slice(10)}`)
export const branchName = (name: string | null, label: string | null): string => [name ?? 'Branch', label].filter((x) => x !== null && x !== '').join(', ')

export { forgetKey, keyFor, readBack } from './keys'
