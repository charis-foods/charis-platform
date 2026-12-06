import type { UseQueryResult } from '@tanstack/react-query'
import { call } from '@charis/shared/lib/call'
import { z } from 'zod'
import { db } from '../auth/client'
import { useRead } from '../data/data'

const when = z.iso.datetime({ offset: true })
const day = z.iso.date()

const shareSchema = z.object({
  order_id: z.uuid(), invoice_number: z.string(), account_name: z.string(), branch_name: z.string().nullable(), branch_label: z.string().nullable(), town: z.string().nullable(), state: z.string().nullable(),
  delivery_status: z.enum(['invoiced', 'scheduled', 'delivered', 'cancelled']), delivery_date: day.nullable(), delivered_on: day.nullable(),
  payment_status: z.enum(['cancelled', 'written_off', 'paid', 'unpaid', 'part_paid']), invoice_total_kobo: z.number(), margin_kobo: z.number(), delivery_part_kobo: z.number(), part_limited: z.boolean(),
  share_kobo: z.number(), owed_kobo: z.number(), paid_out_kobo: z.number(), share_status: z.enum(['none', 'paid_out', 'adjusted', 'forfeited', 'nothing', 'due', 'pending']),
  forfeit_cause: z.enum(['closed', 'unlinked', 'written_off']).nullable(), distributor_reason: z.string().nullable(), paid_on: day.nullable(), outlet_id: z.uuid(), settled_kobo: z.number(), settled_outside_kobo: z.number(),
})
export type Share = z.infer<typeof shareSchema>
const branchSchema = z.object({ outlet_id: z.uuid(), account_name: z.string(), branch_name: z.string().nullable(), branch_label: z.string().nullable(), town: z.string().nullable(), state: z.string().nullable(), order_count: z.number() })
export type Branch = z.infer<typeof branchSchema>
const method = z.enum(['transfer', 'cash', 'cheque'])
const payoutSchema = z.object({ id: z.uuid(), paid_on: day, total_kobo: z.number(), reference: z.string().nullable(), bank_name: z.string(), account_last4: z.string(), recorded_at: when, method })
export type Payout = z.infer<typeof payoutSchema>
const voidedSchema = z.object({ id: z.uuid(), paid_on: day, total_kobo: z.number(), method, reference: z.string().nullable(), bank_name: z.string().nullable(), account_last4: z.string().nullable(), voided_at: when, void_reason: z.string().nullable(), part_settled: z.boolean() })
export type VoidedPayout = z.infer<typeof voidedSchema>
const payoutLineSchema = z.object({ payout_id: z.uuid(), order_id: z.uuid(), invoice_number: z.string(), branch_name: z.string().nullable(), amount_kobo: z.number(), reason: z.string().nullable() })
export type PayoutLine = z.infer<typeof payoutLineSchema>
const settlementSchema = z.object({ id: z.uuid(), order_id: z.uuid(), invoice_number: z.string(), branch_name: z.string().nullable(), amount_kobo: z.number(), settled_at: when, payout_paid_on: day.nullable() })
export type Settlement = z.infer<typeof settlementSchema>
const accountSchema = z.object({ bank_name: z.string(), account_name: z.string(), account_number: z.string(), changed_at: when, version: z.number(), phone_unconfirmed: z.boolean() })
export type PayoutAccount = z.infer<typeof accountSchema>

type Reply = Readonly<{ data: unknown }>
const rows = <S extends z.ZodType>(schema: S, reply: Reply): readonly z.infer<S>[] => z.array(schema).parse(reply.data)

export const useShares = (): UseQueryResult<readonly Share[]> =>
  useRead(['sm-shares'], async () => rows(shareSchema, await db.from('my_sm_shares').select('*').order('invoice_number', { ascending: false }).throwOnError()))
export const useBranches = (): UseQueryResult<readonly Branch[]> =>
  useRead(['sm-branches'], async () => rows(branchSchema, await db.from('my_sm_branches').select('*').order('account_name').throwOnError()))
export const usePayouts = (): UseQueryResult<readonly Payout[]> =>
  useRead(['sm-payouts'], async () => rows(payoutSchema, await db.from('my_payouts').select('*').order('paid_on', { ascending: false }).throwOnError()))
export const useVoidedPayouts = (): UseQueryResult<readonly VoidedPayout[]> =>
  useRead(['sm-voided-payouts'], async () => rows(voidedSchema, await db.from('my_voided_payouts').select('*').order('voided_at', { ascending: false }).throwOnError()))
export const usePayoutLines = (): UseQueryResult<readonly PayoutLine[]> =>
  useRead(['sm-payout-lines'], async () => rows(payoutLineSchema, await db.from('my_payout_lines').select('*').throwOnError()))
export const useSettlements = (): UseQueryResult<readonly Settlement[]> =>
  useRead(['sm-settlements'], async () => rows(settlementSchema, await db.from('my_settlements').select('*').order('settled_at', { ascending: false }).throwOnError()))
export const usePayoutAccount = (): UseQueryResult<PayoutAccount | null> =>
  useRead(['sm-payout-account'], async () => rows(accountSchema, await db.from('my_payout_account').select('*').throwOnError())[0] ?? null)
export const useLinked = (enabled: boolean): UseQueryResult<boolean> =>
  useRead(['sm-linked', enabled], async () => {
    if (!enabled) return false
    const [b, s] = await Promise.all([db.from('my_sm_branches').select('outlet_id').limit(1).throwOnError(), db.from('my_sm_shares').select('order_id').limit(1).throwOnError()])
    return rows(z.object({ outlet_id: z.uuid() }), b).length > 0 || rows(z.object({ order_id: z.uuid() }), s).length > 0
  })

export const shareWords = (s: Share): string => {
  switch (s.share_status) {
    case 'pending': return 'Waiting for the supermarket to pay'
    case 'due': return s.paid_out_kobo > 0 ? `Due to you again: +${naira(s.owed_kobo)}` : 'Due to you'
    case 'paid_out': return [...(s.paid_out_kobo > 0 || s.settled_outside_kobo === 0 ? [s.paid_on === null ? 'Paid' : `Paid on ${short(s.paid_on)}`] : []), ...(s.settled_outside_kobo > 0 ? [`Settled outside the site: ${naira(s.settled_outside_kobo)}`] : []), ...(s.settled_kobo > 0 ? [`Adjustment of ${naira(s.settled_kobo)} settled outside the site`] : [])].join('. ')
    case 'adjusted': return `Adjusted: −${naira(-s.owed_kobo)} off your next payout`
    case 'forfeited': return s.forfeit_cause === 'closed' ? 'Not paid: your account was closed' : s.forfeit_cause === 'unlinked' ? 'Not paid: this shop is no longer linked to you' : 'Not paid: the supermarket did not pay'
    case 'nothing':
    case 'none': return 'No share'
  }
}

const formatter = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' })
export const naira = (kobo: number): string => formatter.format(kobo / 100)
const shortDay = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', day: 'numeric', month: 'short' })
export const short = (date: string): string => shortDay.format(new Date(`${date}T12:00:00Z`))
export const shortAt = (at: string): string => shortDay.format(new Date(at))
export const shopName = (name: string | null, label: string | null): string => [name ?? 'Shop', label].filter((x) => x !== null && x !== '').join(', ')
export const paidBy = (p: Readonly<{ method: 'transfer' | 'cash' | 'cheque'; bank_name: string | null; account_last4: string | null }>): string =>
  (p.method === 'transfer' ? `Bank transfer to ${p.bank_name ?? 'your account'} ••••${p.account_last4 ?? ''}` : p.method === 'cash' ? 'Cash' : 'Cheque')
export const usePhoneUnconfirmed = (): UseQueryResult<boolean> => useRead(['sm-phone'], async () => (await call(db, z.boolean().nullable(), 'my_phone_unconfirmed', {})) === true)
