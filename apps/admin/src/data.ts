import { actedSchema, call, type Act } from '@charis/shared/lib/call'
import { orderStatusSchema, unitSchema } from '@charis/shared/lib/status'
import { queryOptions, useQuery, type UseQueryResult } from '@tanstack/react-query'
import { z } from 'zod'
import { useAccount } from './auth/account'
import { db } from './auth/client'

const when = z.iso.datetime({ offset: true })
const day = z.iso.date()
const status = z.enum(['pending', 'approved', 'declined', 'closed'])
export type AccountStatus = z.infer<typeof status>

const distributorSchema = z.object({
  id: z.uuid(), dealer_ref: z.string(), contact_name: z.string(), business_name: z.string(), email: z.string(), phone: z.string(), delivery_address: z.string(),
  approval_status: status, status_message: z.string().nullable(), version: z.number(), created_at: when, updated_at: when, locations: z.object({ state: z.string(), city_lga: z.string() }),
  trusted_phone: z.string().nullable(), trusted_phone_set_at: when.nullable(), trusted_phone_reason: z.string().nullable(),
})
export type Distributor = z.infer<typeof distributorSchema>
const reviewSchema = z.object({ id: z.number(), outcome: z.enum(['approved', 'declined', 'closed', 'reopened']), customer_message: z.string().nullable(), internal_note: z.string().nullable(), by: z.uuid(), at: when })
const matchSchema = z.object({ other_id: z.uuid(), dealer_ref: z.string(), business_name: z.string(), approval_status: status, updated_at: when, same_phone: z.boolean(), same_name: z.boolean(), same_address: z.boolean() })

const jobSchema = z.object({
  id: z.uuid(), audience: z.enum(['distributor', 'admin', 'owner']), recipient: z.string(), template: z.string(), status: z.enum(['pending', 'sending', 'sent', 'failed', 'unknown', 'skipped']), created_at: when, claimed_at: when.nullable(),
  last_error: z.string().nullable(), replaced_by: z.uuid().nullable(), order_id: z.uuid().nullable(), distributor_id: z.uuid().nullable(), payload: z.object({ subject: z.string(), text: z.string().optional() }),
})
export type Job = z.infer<typeof jobSchema>
const alertSchema = z.object({ id: z.number(), type: z.string(), title: z.string(), created_at: when, read_at: when.nullable(), order_id: z.uuid().nullable(), distributor_id: z.uuid().nullable() })

const listSchema = z.object({
  id: z.uuid(), order_number: z.string(), invoice_number: z.string(), version: z.number(), status: orderStatusSchema, status_changed_at: when, issued_at: when, distributor_id: z.uuid(), dealer_ref: z.string(), business_name: z.string(), state: z.string(), city_lga: z.string(),
  invoice_id: z.uuid(), version_no: z.number(), total_kobo: z.number(), pdf_status: z.enum(['pending', 'ready']), received_kobo: z.number(), refunded_kobo: z.number(), attention_category: z.string().nullable(), payment_confirmed_at: when.nullable(), earliest_delivery_date: day.nullable(),
  delivery_date: day.nullable(), delivered_on: day.nullable(), submitted_at: when.nullable(), reported_amount_kobo: z.number().nullable(), payer_name: z.string().nullable(), overdue: z.boolean(), closure_kind: z.enum(['unpaid', 'refunded']).nullable(),
  unseen_receipt: z.boolean(), payable: z.boolean(), account_allowed: z.boolean(), told_not_to_pay: z.boolean(), owes: z.enum(['customer', 'charis', 'nobody']),
})
export type ListedOrder = z.infer<typeof listSchema>

const orderSchema = z.object({
  buyer_snapshot: z.object({ dealer_ref: z.string(), contact_name: z.string(), business_name: z.string(), email: z.string(), phone: z.string() }),
  delivery_address_snapshot: z.object({ delivery_address: z.string(), city_lga: z.string(), state: z.string() }),
  subtotal_kobo: z.number(), delivery_charge_kobo: z.number(), attention_message: z.string().nullable(), lead_time_days_applied: z.number().nullable(),
  order_items: z.array(z.object({ id: z.number(), product_name: z.string(), variant_label: z.string(), ordering_unit: unitSchema, units_per_ordering_unit: z.number(), unit_price_kobo: z.number(), qty: z.number(), line_total_kobo: z.number() })),
  invoices: z.array(z.object({ id: z.uuid(), version_no: z.number(), issued_at: when, reason: z.string().nullable(), total_kobo: z.number(), adjustment_reason: z.string().nullable(), pdf_status: z.enum(['pending', 'ready']), superseded_at: when.nullable(), bank_snapshot: z.object({ bank_name: z.string(), account_name: z.string(), account_number: z.string() }) })),
  order_events: z.array(z.object({ id: z.number(), type: z.string(), actor_id: z.uuid().nullable(), actor_role: z.enum(['distributor', 'admin', 'system']), at: when, visibility: z.enum(['customer', 'internal']), data: z.record(z.string(), z.unknown()) })),
  payment_submissions: z.array(z.object({ id: z.uuid(), reported_amount_kobo: z.number(), payment_date: day, payer_name: z.string(), bank_txn_ref: z.string().nullable(), note: z.string().nullable(), submitted_at: when, submission_files: z.array(z.object({ id: z.uuid(), mime_type: z.string(), size_bytes: z.number() })) })),
  payment_credits: z.array(z.object({ id: z.uuid(), bank_txn_ref: z.string().nullable(), manual: z.boolean(), manual_reason: z.string().nullable(), credit_date: day, bank_amount_kobo: z.number(), amount_kobo: z.number(), payer: z.string().nullable(), statement_line: z.string().nullable(), at: when, by: z.uuid(), voided_at: when.nullable(), correction_reason: z.string().nullable(), shared_reason: z.string().nullable(), similar_reason: z.string().nullable() })),
  refunds: z.array(z.object({ id: z.uuid(), amount_kobo: z.number(), refund_date: day, note: z.string(), at: when })),
  staff_notes: z.array(z.object({ id: z.uuid(), note: z.string(), by: z.uuid(), at: when })),
  payment_confirmations: z.array(z.object({ confirmed_by: z.uuid(), confirmed_at: when, lead_time_days: z.number(), short_reason: z.string().nullable(), voided_at: when.nullable() })),
  payment_reviews: z.array(z.object({ id: z.number(), outcome: z.string(), reason_category: z.string().nullable(), decision: z.string().nullable(), reason: z.string().nullable(), customer_message: z.string().nullable(), by: z.uuid(), at: when })),
  delivery_schedules: z.array(z.object({ id: z.uuid(), delivery_date: day, customer_note: z.string().nullable(), reason: z.string().nullable(), set_by: z.uuid(), set_at: when, voided_at: when.nullable() })),
})
export type Order = ListedOrder & z.infer<typeof orderSchema>

const adminSchema = z.object({ user_id: z.uuid(), display_name: z.string(), email: z.string(), status: z.enum(['enrolling', 'active', 'removed']) })
const settingsSchema = z.object({
  lead_time_days: z.number(), contact_phone: z.string().nullable(), contact_email: z.string().nullable(), seller_legal_name: z.string().nullable(), seller_rc_number: z.string().nullable(), seller_address: z.string().nullable(), charis_tin: z.string().nullable(),
  notification_recipients: z.array(z.string()), bank_name: z.string().nullable(), bank_account_name: z.string().nullable(), bank_account_number: z.string().nullable(), version: z.number(),
})
export type Settings = z.infer<typeof settingsSchema>
const productSchema = z.object({
  id: z.uuid(), name: z.string(), category: z.string(), description: z.string().nullable(), image_path: z.string().nullable(), active: z.boolean(), version: z.number(),
  product_variants: z.array(z.object({ id: z.uuid(), label: z.string(), ordering_unit: unitSchema.nullable(), units_per_ordering_unit: z.number().nullable(), available: z.boolean(), min_qty: z.number().nullable(), qty_increment: z.number().nullable(), version: z.number(),
    variant_prices: z.object({ price_kobo: z.number(), version: z.number() }).nullable(), variant_restrictions: z.array(z.object({ zone_id: z.uuid() })) })),
})
export type Product = z.infer<typeof productSchema>
const zoneSchema = z.object({ id: z.uuid(), state: z.string(), charge_kobo: z.number().nullable(), enabled: z.boolean(), version: z.number(), locations: z.object({ city_lga: z.string() }).nullable() })
export type Zone = z.infer<typeof zoneSchema>
const placeSchema = z.object({ id: z.number(), state: z.string(), city_lga: z.string() })
const historySchema = z.object({ id: z.number(), table_name: z.string(), row_id: z.string(), actor: z.string(), at: when, old_value: z.record(z.string(), z.unknown()).nullable(), new_value: z.record(z.string(), z.unknown()).nullable() })
const countSchema = z.object({ queue: z.enum(['applications', 'review', 'attention', 'new_version', 'pdf', 'to_schedule', 'upcoming', 'overdue', 'completed', 'unsent']), count: z.number(), oldest: when.nullable() })
export type Queue = z.infer<typeof countSchema>['queue']
const totalsSchema = z.object({ placed_kobo: z.number(), cancelled_kobo: z.number(), refunded_kobo: z.number(), confirmed_kobo: z.number() })
const waitingPdfSchema = z.object({ id: z.uuid(), order_id: z.uuid(), issued_at: when })

type Reply = Readonly<{ data: unknown }>
export const rows = <S extends z.ZodType>(schema: S, reply: Reply): readonly z.infer<S>[] => z.array(schema).parse(reply.data)
export const row = <S extends z.ZodType>(schema: S, reply: Reply): z.infer<S> => schema.parse(reply.data)

const distributorColumns = 'id, dealer_ref, contact_name, business_name, email, phone, delivery_address, approval_status, status_message, version, created_at, updated_at, locations(state, city_lga), trusted_phone, trusted_phone_set_at, trusted_phone_reason'
const jobColumns = 'id, audience, recipient, template, status, created_at, claimed_at, last_error, replaced_by, order_id, distributor_id, payload'

export const useRead = <T>(key: readonly unknown[], read: () => Promise<T>, live = false): UseQueryResult<T> => {
  const account = useAccount()
  return useQuery(queryOptions({ queryKey: ['admin', account.state === 'staff' ? account.userId : '', ...key], queryFn: read, ...(live ? { refetchInterval: 60_000, refetchOnWindowFocus: 'always' as const } : {}) }))
}

export const pattern = (text: string): string => `%${text.trim().replace(/[\\%_]/g, (c) => `\\${c}`).replace(/[,()"]/g, ' ')}%`

export const useDistributors = (filter: Readonly<{ status?: AccountStatus; text?: string }>): UseQueryResult<readonly Distributor[]> =>
  useRead(['distributors', filter], async () => {
    let q = db.from('distributors').select(distributorColumns).order('created_at', { ascending: filter.status === 'pending' }).limit(200)
    if (filter.status !== undefined) q = q.eq('approval_status', filter.status)
    if (filter.text !== undefined && filter.text.trim() !== '') {
      const like = pattern(filter.text)
      q = q.or(['business_name', 'contact_name', 'phone', 'email', 'dealer_ref'].map((column) => `${column}.ilike."${like}"`).join(','))
    }
    return rows(distributorSchema, await q.throwOnError())
  }, filter.status === 'pending')
export const useDistributor = (id: string): UseQueryResult<Distributor | null> =>
  useRead(['distributor', id], async () => rows(distributorSchema, await db.from('distributors').select(distributorColumns).eq('id', id).throwOnError())[0] ?? null)
export const useReviews = (id: string): UseQueryResult<readonly z.infer<typeof reviewSchema>[]> =>
  useRead(['reviews', id], async () => rows(reviewSchema, await db.from('distributor_reviews').select('id, outcome, customer_message, internal_note, by, at').eq('distributor_id', id).order('id', { ascending: false }).throwOnError()))
export const useMatches = (id: string): UseQueryResult<readonly z.infer<typeof matchSchema>[]> =>
  useRead(['matches', id], async () => rows(matchSchema, await db.from('admin_distributor_matches').select('*').eq('distributor_id', id).throwOnError()))

export const useJobs = (filter: Readonly<{ text?: string; orderId?: string; distributorId?: string }>): UseQueryResult<readonly Job[]> =>
  useRead(['jobs', filter], async () => {
    let q = db.from('notification_jobs').select(jobColumns).eq('status', 'sent').order('created_at', { ascending: false }).limit(100)
    if (filter.orderId !== undefined) q = q.eq('order_id', filter.orderId)
    if (filter.distributorId !== undefined) q = q.eq('distributor_id', filter.distributorId)
    if (filter.text !== undefined && filter.text.trim() !== '') {
      const like = pattern(filter.text)
      const found = rows(z.object({ id: z.uuid() }), await db.from('admin_order_list').select('id').or(`order_number.ilike."${like}",invoice_number.ilike."${like}"`).limit(50).throwOnError()).map(({ id }) => id)
      const people = rows(z.object({ id: z.uuid() }), await db.from('distributors').select('id').or(`business_name.ilike."${like}",dealer_ref.ilike."${like}"`).limit(50).throwOnError()).map(({ id }) => id)
      q = q.or([`recipient.ilike."${like}"`, ...(found.length > 0 ? [`order_id.in.(${found.join(',')})`] : []), ...(people.length > 0 ? [`distributor_id.in.(${people.join(',')})`] : [])].join(','))
    }
    return rows(jobSchema, await q.throwOnError())
  }, true)
export const useUnsent = (): UseQueryResult<readonly Job[]> =>
  useRead(['unsent'], async () => rows(jobSchema, await db.from('admin_unsent_jobs').select(jobColumns).order('created_at').throwOnError()), true)
const whoSchema = z.object({ id: z.uuid(), business_name: z.string(), dealer_ref: z.string() })
export type EmailWho = z.infer<typeof whoSchema>
export const useEmailWho = (ids: readonly string[]): UseQueryResult<ReadonlyMap<string, EmailWho>> =>
  useRead(['email-who', [...ids].sort()], async () => new Map((ids.length === 0 ? [] : rows(whoSchema, await db.from('distributors').select('id, business_name, dealer_ref').in('id', [...ids]).throwOnError())).map((d) => [d.id, d] as const)))
export const useAlerts = (): UseQueryResult<readonly z.infer<typeof alertSchema>[]> =>
  useRead(['alerts'], async () => rows(alertSchema, await db.from('admin_notifications').select('id, type, title, created_at, read_at, order_id, distributor_id').is('read_at', null).order('id', { ascending: false }).limit(50).throwOnError()), true)

export type OrderFilter = Readonly<{ text?: string; status?: string; state?: string; owes?: string; from?: string; to?: string; queue?: Queue; distributorId?: string; payable?: boolean }>
export const useOrders = (filter: OrderFilter, live = false): UseQueryResult<readonly ListedOrder[]> =>
  useRead(['orders', filter], async () => {
    let q = db.from('admin_order_list').select('*').limit(200)
    switch (filter.queue) {
      case 'review': q = q.eq('status', 'payment_under_review'); break
      case 'attention': q = q.or('status.eq.payment_needs_attention,and(status.eq.cancelled,unseen_receipt.is.true)'); break
      case 'new_version': q = q.is('payable', true).or('account_allowed.is.false,and(told_not_to_pay.is.true,pdf_status.eq.ready)'); break
      case 'to_schedule': q = q.eq('status', 'payment_confirmed'); break
      case 'upcoming': q = q.eq('status', 'ready_for_delivery').is('overdue', false); break
      case 'overdue': q = q.is('overdue', true); break
      case 'completed': q = q.eq('status', 'delivered').gt('status_changed_at', new Date(Date.now() - 30 * 86_400_000).toISOString()); break
      case 'applications':
      case 'pdf':
      case 'unsent':
      case undefined: break
    }
    if (filter.status !== undefined && filter.status !== '') q = q.eq('status', filter.status)
    if (filter.state !== undefined && filter.state !== '') q = q.eq('state', filter.state)
    if (filter.owes !== undefined && filter.owes !== '') q = q.eq('owes', filter.owes)
    if (filter.distributorId !== undefined) q = q.eq('distributor_id', filter.distributorId)
    if (filter.from !== undefined && filter.from !== '') q = q.gte('issued_at', `${filter.from}T00:00:00+01:00`)
    if (filter.to !== undefined && filter.to !== '') q = q.lte('issued_at', `${filter.to}T23:59:59.999+01:00`)
    if (filter.text !== undefined && filter.text.trim() !== '') {
      const like = pattern(filter.text)
      const payers = rows(z.object({ order_id: z.uuid() }), await db.from('payment_submissions').select('order_id').ilike('payer_name', like).limit(100).throwOnError()).map(({ order_id }) => order_id)
      q = q.or([...['dealer_ref', 'invoice_number', 'order_number', 'business_name'].map((column) => `${column}.ilike."${like}"`), ...(payers.length > 0 ? [`id.in.(${payers.join(',')})`] : [])].join(','))
    }
    return rows(listSchema, await q.order('status_changed_at', { ascending: filter.queue !== undefined && filter.queue !== 'completed' }).throwOnError())
  }, live)

const orderColumns = `buyer_snapshot, delivery_address_snapshot, subtotal_kobo, delivery_charge_kobo, attention_message, lead_time_days_applied, order_items(*), invoices(*), order_events(*), payment_submissions(*, submission_files(id, mime_type, size_bytes)), payment_credits(*), refunds(*), staff_notes(*), payment_confirmations(*), payment_reviews(*), delivery_schedules(*)`
export const useOrder = (id: string): UseQueryResult<Order | null> =>
  useRead(['order', id], async () => {
    const listed = rows(listSchema, await db.from('admin_order_list').select('*').eq('id', id).throwOnError())[0]
    if (listed === undefined) return null
    return { ...listed, ...row(orderSchema, await db.from('orders').select(orderColumns).eq('id', id).single().throwOnError()) }
  })

export const useAdmins = (): UseQueryResult<readonly z.infer<typeof adminSchema>[]> =>
  useRead(['admins'], async () => rows(adminSchema, await db.from('admins').select('user_id, display_name, email, status').order('display_name').throwOnError()))
export const useNames = (): ((id: string | null) => string) => {
  const admins = useAdmins()
  return (id) => admins.data?.find((admin) => admin.user_id === id)?.display_name ?? 'Charis'
}
export const useSettings = (): UseQueryResult<Settings> => useRead(['settings'], async () => row(settingsSchema, await db.from('settings').select('*').single().throwOnError()))
export const useBankReady = (): UseQueryResult<boolean> => useRead(['bank'], () => call(db, z.boolean(), 'bank_account_ready', {}), true)
export const useProducts = (): UseQueryResult<readonly Product[]> =>
  useRead(['products'], async () => rows(productSchema, await db.from('products').select('*, product_variants(*, variant_prices(price_kobo, version), variant_restrictions(zone_id))').order('name').throwOnError()))
export const useZones = (): UseQueryResult<readonly Zone[]> =>
  useRead(['zones'], async () => rows(zoneSchema, await db.from('delivery_zones').select('id, state, charge_kobo, enabled, version, locations(city_lga)').order('state').throwOnError()))
export const usePlaces = (): UseQueryResult<readonly z.infer<typeof placeSchema>[]> =>
  useRead(['places'], async () => rows(placeSchema, await db.from('locations').select('id, state, city_lga').order('state').order('city_lga').limit(1000).throwOnError()))
export const useHistory = (): UseQueryResult<readonly z.infer<typeof historySchema>[]> =>
  useRead(['history'], async () => rows(historySchema, await db.from('settings_history').select('*').order('id', { ascending: false }).limit(200).throwOnError()))
export const useCounts = (): UseQueryResult<readonly z.infer<typeof countSchema>[]> => useRead(['counts'], async () => rows(countSchema, await db.from('admin_queue_counts').select('*').throwOnError()), true)
export const useTotals = (): UseQueryResult<z.infer<typeof totalsSchema>> => useRead(['totals'], async () => row(totalsSchema, await db.from('admin_money_totals').select('*').single().throwOnError()), true)
export const useWaitingPdfs = (): UseQueryResult<readonly z.infer<typeof waitingPdfSchema>[]> =>
  useRead(['waiting-pdfs'], async () => rows(waitingPdfSchema, await db.from('invoices').select('id, order_id, issued_at').eq('pdf_status', 'pending').lte('issued_at', new Date(Date.now() - 5 * 60_000).toISOString()).order('issued_at').throwOnError()), true)

export const acts = {
  decide: (name: 'approve_distributor' | 'decline_distributor' | 'close_distributor' | 'reopen_distributor', id: string, version: number, message: string, note: string): Act => (client) =>
    call(client, actedSchema, name, { id, expected_version: version, customer_message: message, internal_note: note }),
  approveWithPrices: (id: string, version: number, note: string, prices: readonly Readonly<{ variant_id: string; kind: string; price_kobo: number }>[]): Act => (client) =>
    call(client, actedSchema, 'approve_distributor_with_prices', { id, expected_version: version, customer_message: '', internal_note: note, prices: [...prices] }),
  close: (id: string, version: number, message: string, note: string, hide: boolean, shown: readonly string[], forfeit: number | null): Act => (client) =>
    call(client, actedSchema, 'close_distributor', { id, expected_version: version, customer_message: message, internal_note: note, hide_linked_outlets: hide, shown_outlet_ids: [...shown], shown_forfeit_kobo: forfeit }),
  settings: (fields: Readonly<{ lead_time_days: number; contact_phone: string; contact_email: string; seller_legal_name: string; seller_rc_number: string; seller_address: string; charis_tin: string | null; notification_recipients: string[] }>, version: number): Act => (client) =>
    call(client, actedSchema, 'update_settings', { fields, expected_version: version }),
  removeAdmin: (target: string, reason: string): Act => (client) => call(client, actedSchema, 'remove_admin', { target, reason }),
  bank: (bank: string, name: string, number: string, version: number): Act => (client) => call(client, actedSchema, 'set_bank_account', { bank, name, number, expected_version: version }),
}

const markedSchema = z.boolean()
export const markRead = (id: number): Act => async (client) => {
  await call(client, markedSchema, 'mark_notification_read', { id })
  return { result: 'done' }
}
export const sendTest: Act = async (client) => {
  await call(client, z.uuid(), 'send_test_notification', {})
  return { result: 'done' }
}
export const resentSchema = z.object({ result: z.enum(['done', 'replaced', 'skipped', 'sent', 'out_of_date', 'in_progress', 'confirm', 'no_recipient']), reason: z.string().nullable().optional() })
export type Resent = z.infer<typeof resentSchema>
export const resend = (id: string, sure: boolean): Promise<Resent> => call(db, resentSchema, 'resend_notification', { job_id: id, confirm_possible_duplicate: sure })
