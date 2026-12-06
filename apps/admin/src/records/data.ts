import type { SupabaseClient } from '@supabase/supabase-js'
import type { UseQueryResult } from '@tanstack/react-query'
import { z } from 'zod'
import { db } from '../auth/client'
import { useRead } from '../data'

const when = z.iso.datetime({ offset: true })
const day = z.iso.date()
const month = z.string().regex(/^\d{4}-\d{2}$/)
const kobo = z.number()

export const kinds = ['expense', 'salary', 'loan_repayment', 'loan_received', 'other_income', 'owner_in', 'owner_out'] as const
export const kindSchema = z.enum(kinds)
export type Kind = z.infer<typeof kindSchema>
export const methods = ['cash', 'transfer', 'pos', 'cheque'] as const
export const methodSchema = z.enum(methods)
export type Method = z.infer<typeof methodSchema>
export const figures = ['expense', 'other_income', 'interest', 'repayments', 'loan_received', 'owner_in', 'owner_out'] as const
export const figureSchema = z.enum(figures)
export type Figure = z.infer<typeof figureSchema>
const monthStatus = z.enum(['open', 'locked', 'reopened'])
export type MonthStatus = z.infer<typeof monthStatus>

const invalidSchema = z.object({ result: z.literal('invalid'), fields: z.array(z.string()) })
export class ReadRefused extends Error {
  readonly fields: readonly string[]
  constructor(fields: readonly string[]) {
    super('read_refused')
    this.fields = fields
  }
}

const read = async <S extends z.ZodType>(schema: S, name: string, args: Readonly<Record<string, unknown>>): Promise<z.infer<S>> => {
  const open: SupabaseClient = db
  const reply = await open.rpc(name, args)
  const data: unknown = reply.data
  if (reply.error !== null) throw reply.error
  const refused = invalidSchema.safeParse(data)
  if (refused.success) throw new ReadRefused(refused.data.fields)
  return schema.parse(data)
}

const entrySchema = z.object({
  id: z.uuid(), kind: kindSchema, direction: z.enum(['in', 'out']), paid_on: day, amount_kobo: kobo, interest_kobo: kobo.nullable(), counted_kobo: kobo,
  category_id: z.uuid().nullable(), category: z.string().nullable(), group_id: z.uuid().nullable(), group: z.string().nullable(), payee_id: z.uuid().nullable(), payee: z.string().nullable(),
  method: methodSchema, reference: z.string().nullable(), note: z.string().nullable(), salary_month: day.nullable(), staff_id: z.uuid().nullable(), loan_id: z.uuid().nullable(),
  version: z.number(), voided: z.boolean(), void_reason: z.string().nullable(), files: z.number(),
})
export type Entry = z.infer<typeof entrySchema>
const totalsSchema = z.object({ out_kobo: kobo, in_kobo: kobo, counted_kobo: kobo })
const entriesSchema = z.object({ rows: z.array(entrySchema), total_rows: z.number(), page: z.number(), page_size: z.number(), totals: totalsSchema })
export type Entries = z.infer<typeof entriesSchema>

const whoWhen = z.object({ by: z.string(), at: when })
const fileSchema = z.object({ id: z.uuid(), mime_type: z.string(), size_bytes: z.number(), added_by: z.string(), added_at: when, present: z.boolean() })
export type RecordFile = z.infer<typeof fileSchema>
const versionSchema = z.object({ version: z.number(), action: z.enum(['recorded', 'edited', 'voided']), row: z.record(z.string(), z.unknown()), reason: z.string().nullable(), by: z.string(), at: when })
export type Version = z.infer<typeof versionSchema>
const fileEventSchema = z.object({ action: z.string(), reason: z.string().nullable(), by: z.string(), at: when })
const entryDetailSchema = entrySchema.extend({
  files: z.array(fileSchema), versions: z.array(versionSchema), file_history: z.array(fileEventSchema), last: whoWhen.nullable(), loan_received_on: day.nullable(),
})
export type EntryDetail = z.infer<typeof entryDetailSchema>

const historySchema = z.object({ action: z.string(), before: z.record(z.string(), z.unknown()).nullable(), after: z.record(z.string(), z.unknown()).nullable(), reason: z.string().nullable(), by: z.string(), at: when })
export type History = z.infer<typeof historySchema>

const loanStatus = z.enum(['voided', 'paid_off', 'not_repaid', 'being_repaid'])
export type LoanStatus = z.infer<typeof loanStatus>
const loanSchema = z.object({
  id: z.uuid(), lender_payee_id: z.uuid(), lender: z.string(), received_on: day, amount_kobo: kobo, method: methodSchema, terms_note: z.string().nullable(), version: z.number(),
  voided: z.boolean(), void_reason: z.string().nullable(), principal_repaid_kobo: kobo, interest_paid_kobo: kobo, owed_kobo: kobo, status: loanStatus,
})
export type Loan = z.infer<typeof loanSchema>
const loansSchema = z.object({ rows: z.array(loanSchema), total_owed_kobo: kobo })
const loanDetailSchema = loanSchema.extend({
  files: z.array(fileSchema), repayments: z.array(entrySchema.extend({ owed_after_kobo: kobo })), history: z.array(historySchema), last: whoWhen.nullable(),
})
export type LoanDetail = z.infer<typeof loanDetailSchema>

const eventSchema = z.object({ action: z.enum(['locked', 'reopened']), reason: z.string().nullable(), by: z.string(), at: when })
export type MonthEvent = z.infer<typeof eventSchema>
const changedSchema = z.object({ sales_distributor: kobo, sales_supermarket: kobo, payouts: kobo }).nullable()
export type Changed = z.infer<typeof changedSchema>
const groupSchema = z.object({
  group_id: z.uuid(), group: z.string(), kind: z.string(), total_kobo: kobo,
  categories: z.array(z.object({ category_id: z.uuid(), category: z.string(), total_kobo: kobo })),
})
export type ReportGroup = z.infer<typeof groupSchema>
const monthSchema = z.object({
  month, status: monthStatus, version: z.number(), groups: z.array(groupSchema), events: z.array(eventSchema), changed: changedSchema,
  sales_distributor: kobo, sales_supermarket: kobo, sales: kobo, other_income: kobo, income: kobo, expenses: kobo, payouts: kobo, interest: kobo, spending: kobo, profit: kobo,
  loan_received: kobo, repayments: kobo, owner_in: kobo, owner_out: kobo, cash_in: kobo, cash_out: kobo, net_cash: kobo,
})
export type MonthReport = z.infer<typeof monthSchema>
const monthsSchema = z.object({
  rows: z.array(z.object({ month, status: monthStatus, version: z.number(), locked_by: z.string().nullable(), locked_at: when.nullable(), events: z.array(eventSchema), changed: changedSchema })),
})
export type MonthRow = z.infer<typeof monthsSchema>['rows'][number]
const yearSchema = z.object({
  year: z.number(), months: z.array(z.object({ month, income: kobo, spending: kobo, profit: kobo, status: monthStatus, year_to_date: kobo })),
  totals: z.object({ income: kobo, spending: kobo, profit: kobo }),
})
export type Year = z.infer<typeof yearSchema>
const byCategorySchema = z.object({ total_kobo: kobo, rows: z.array(z.object({ category_id: z.uuid(), category: z.string(), group: z.string(), total_kobo: kobo, share: z.number() })) })
export type ByCategory = z.infer<typeof byCategorySchema>
const machinerySchema = z.object({ rows: z.array(entrySchema), total_kobo: kobo })
export type Machinery = z.infer<typeof machinerySchema>
const salesSchema = z.object({
  rows: z.array(z.object({ line_kind: z.enum(['payment', 'refund']), id: z.uuid(), order_id: z.uuid(), order_ref: z.string(), party: z.string(), day, counted_kobo: kobo })),
  totals: z.object({ counted_kobo: kobo }),
})
export type Sales = z.infer<typeof salesSchema>
const payoutsSchema = z.object({
  rows: z.array(z.object({ line_kind: z.enum(['payout', 'kept_share', 'kept_adjustment']), id: z.uuid(), payout_id: z.uuid(), distributor: z.string(), day, counted_kobo: kobo })),
  kept_payouts: z.array(z.object({ payout_id: z.uuid(), distributor: z.string(), day, total_kobo: kobo, void_reason: z.string().nullable(), got_this_money: z.boolean(), counted_kobo: kobo })),
  totals: z.object({ counted_kobo: kobo }),
})
export type Payouts = z.infer<typeof payoutsSchema>
const categorySchema = z.object({ id: z.uuid(), name: z.string(), system: z.enum(['other', 'salaries']).nullable(), active: z.boolean(), version: z.number(), entries: z.number() })
export type Category = z.infer<typeof categorySchema>
const payeeKind = z.enum(['supplier', 'lender', 'staff', 'other'])
export type PayeeKind = z.infer<typeof payeeKind>
const payeeSchema = z.object({ id: z.uuid(), name: z.string(), kind: payeeKind, note: z.string().nullable(), active: z.boolean(), version: z.number(), entries: z.number(), out_this_year_kobo: kobo, in_this_year_kobo: kobo })
export type Payee = z.infer<typeof payeeSchema>
const groupKind = z.enum(['expense', 'machinery', 'income'])
const settingsSchema = z.object({
  groups: z.array(z.object({ id: z.uuid(), name: z.string(), kind: groupKind, categories: z.array(categorySchema) })),
  payees: z.array(payeeSchema),
})
export type RecordSettings = z.infer<typeof settingsSchema>
export type Group = RecordSettings['groups'][number]
const sheetSchema = z.object({
  month, rows: z.array(z.object({ staff_id: z.uuid(), name: z.string(), role_title: z.string().nullable(), usual_pay_kobo: kobo, paid: z.array(z.object({ entry_id: z.uuid(), amount_kobo: kobo, paid_on: day })) })),
})
export type Sheet = z.infer<typeof sheetSchema>
const staffSchema = z.array(z.object({
  id: z.uuid(), payee_id: z.uuid(), name: z.string(), role_title: z.string().nullable(), usual_pay_kobo: kobo, started_on: day, left_on: day.nullable(), version: z.number(), history: z.array(historySchema),
}))
export type Staff = z.infer<typeof staffSchema>[number]

export type EntryFilters = Readonly<{
  month?: string; search?: string; kind?: Kind; category_id?: string; group_id?: string; payee_id?: string; loan_id?: string; salary_month?: string; method?: Method; show_voided?: boolean
}>

export const readEntries = (filters: EntryFilters, figure: Figure | null, page: number): Promise<Entries> => read(entriesSchema, 'admin_br_entries', { filters, figure, page })
export const useEntries = (filters: EntryFilters, figure: Figure | null, page: number): UseQueryResult<Entries> => useRead(['records', 'entries', filters, figure, page], () => readEntries(filters, figure, page))
export const useEntry = (id: string): UseQueryResult<EntryDetail | null> => useRead(['records', 'entry', id], () => read(entryDetailSchema.nullable(), 'admin_br_entry', { id }))
export const useLoans = (): UseQueryResult<z.infer<typeof loansSchema>> => useRead(['records', 'loans'], () => read(loansSchema, 'admin_br_loans', {}))
export const useLoan = (id: string): UseQueryResult<LoanDetail | null> => useRead(['records', 'loan', id], () => read(loanDetailSchema.nullable(), 'admin_br_loan', { id }))
export const useMonth = (first: string): UseQueryResult<MonthReport> => useRead(['records', 'month', first], () => read(monthSchema, 'admin_br_month', { month: first }))
export const useMonths = (): UseQueryResult<z.infer<typeof monthsSchema>> => useRead(['records', 'months'], () => read(monthsSchema, 'admin_br_months', {}))
export const useYear = (year: number): UseQueryResult<Year> => useRead(['records', 'year', year], () => read(yearSchema, 'admin_br_year', { year }))
export const useByCategory = (from: string, to: string): UseQueryResult<ByCategory> => useRead(['records', 'by-category', from, to], () => read(byCategorySchema, 'admin_br_by_category', { from_day: from, to_day: to }))
export const useMachinery = (year: number): UseQueryResult<Machinery> => useRead(['records', 'machinery', year], () => read(machinerySchema, 'admin_br_machinery', { year }))
export const useSales = (first: string, kind: 'distributor' | 'supermarket'): UseQueryResult<Sales> => useRead(['records', 'sales', first, kind], () => read(salesSchema, 'admin_br_sales_lines', { month: first, kind }))
export const usePayouts = (first: string): UseQueryResult<Payouts> => useRead(['records', 'payouts', first], () => read(payoutsSchema, 'admin_br_payout_lines', { month: first }))
export const useSettings = (): UseQueryResult<RecordSettings> => useRead(['records', 'settings'], () => read(settingsSchema, 'admin_br_settings', {}))
export const useSheet = (first: string): UseQueryResult<Sheet> => useRead(['records', 'sheet', first], () => read(sheetSchema, 'admin_br_salary_sheet', { salary_month: first }))
export const useStaff = (): UseQueryResult<readonly Staff[]> => useRead(['records', 'staff'], () => read(staffSchema, 'admin_br_staff', {}))
export const useHistory = (table: 'br_categories' | 'br_payees' | 'br_staff' | 'br_loans', id: string): UseQueryResult<readonly History[]> =>
  useRead(['records', 'history', table, id], () => read(z.array(historySchema), 'admin_br_history', { table_name: table, id }))

export const allEntries = async (filters: EntryFilters, figure: Figure | null): Promise<Entries> => readEntries(filters, figure, 0)

const personSchema = z.object({ staff_id: z.string(), name: z.string().nullable(), paid: z.array(z.object({ amount_kobo: kobo, paid_on: day })).optional() })
const fileProblemSchema = z.object({ problem: z.enum(['not_a_list', 'too_many', 'repeated', 'wrong_place', 'already_used', 'not_uploaded', 'type_or_size', 'none_given']), path: z.string().optional(), room: z.number().optional() })
export const replySchema = z.discriminatedUnion('result', [
  z.object({ result: z.literal('done'), record_id: z.uuid().nullable().optional(), entry_ids: z.array(z.uuid()).optional(), total_kobo: z.number().optional(), version: z.number().optional(), month: month.optional() }),
  z.object({ result: z.literal('already_recorded'), record_id: z.uuid().nullable().optional(), entry_ids: z.array(z.uuid()).optional() }),
  z.object({ result: z.literal('invalid'), fields: z.array(z.string()), file: fileProblemSchema.optional(), lines: z.array(z.string().nullable()).optional(), name: z.string().optional(), month: month.nullable().optional() }),
  z.object({ result: z.literal('stale'), version: z.number().nullable(), by: z.string().nullable(), at: when.nullable() }),
  z.object({ result: z.literal('month_locked'), month }),
  z.object({ result: z.literal('possible_duplicate'), matches: z.array(z.object({ id: z.uuid(), paid_on: day, amount_kobo: kobo, payee: z.string().nullable(), reference: z.string().nullable(), note: z.string().nullable(), by: z.string(), at: when })) }),
  z.object({ result: z.literal('already_paid'), people: z.array(personSchema) }),
  z.object({ result: z.literal('not_on_sheet'), people: z.array(personSchema) }),
  z.object({ result: z.literal('loan_below_zero'), owed_kobo: kobo }),
  z.object({ result: z.literal('below_repaid'), repaid_kobo: kobo }),
  z.object({ result: z.literal('payee_off'), name: z.string() }),
  z.object({ result: z.literal('category_off'), name: z.string() }),
  z.object({ result: z.literal('use_loan'), loan_id: z.uuid().nullable() }),
  z.object({ result: z.enum(['loan_voided', 'voided', 'has_repayments', 'staff_payee', 'duplicate', 'key_in_use']), fields: z.array(z.string()).optional() }),
])
export type Reply = z.infer<typeof replySchema>
export const writeNames = ['br_record_entry', 'br_edit_entry', 'br_void_entry', 'br_record_salaries', 'br_record_loan', 'br_edit_loan', 'br_void_loan', 'br_add_files', 'br_remove_file',
  'br_lock_month', 'br_reopen_month', 'br_save_category', 'br_save_payee', 'br_save_staff'] as const
export type WriteName = (typeof writeNames)[number]
export type WriteArgs = Readonly<Record<string, unknown>>

export const write = async (name: WriteName, args: WriteArgs): Promise<Reply> => {
  const open: SupabaseClient = db
  const reply = await open.rpc(name, args)
  const data: unknown = reply.data
  if (reply.error !== null) throw reply.error
  return replySchema.parse(data)
}

export const uploadRecordFile = async (path: string, file: File): Promise<void> => {
  const { error } = await db.storage.from('records').upload(path, file, { contentType: file.type, upsert: false })
  if (error !== null) throw error
}
