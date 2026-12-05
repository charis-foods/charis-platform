import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'
import type { Database } from './database.types'
import type { Supabase } from './supabase'

export type Functions = Database['public']['Functions']

const detailsSchema = z.record(z.string(), z.string())

export class Refused extends Error {
  readonly fields: Readonly<Record<string, string>>
  constructor(fields: Readonly<Record<string, string>>) {
    super('invalid_fields')
    this.fields = fields
  }
}
export class NotAllowed extends Error {}

export const answerCodes = ['duplicate', 'publish_blocked', 'in_use', 'wrong_status', 'not_found'] as const
export type AnswerCode = (typeof answerCodes)[number]
const answerCodeSchema = z.enum(answerCodes)
const answerDetailSchema = z.object({
  other_id: z.uuid().optional(), other_name: z.string().optional(), problems: z.array(z.string()).optional(), published: z.number().optional(), status: z.string().optional(),
})
export type AnswerDetail = z.infer<typeof answerDetailSchema>

export class Answered extends Error {
  readonly code: AnswerCode
  readonly detail: AnswerDetail
  constructor(code: AnswerCode, detail: AnswerDetail) {
    super(code)
    this.code = code
    this.detail = detail
  }
}

const readDetail = (details: string | null | undefined): unknown => {
  if (details === null || details === undefined || details === '') return {}
  try {
    return JSON.parse(details)
  } catch {
    return {}
  }
}

export type Args<F extends keyof Functions> = { readonly [K in keyof Functions[F]['Args']]: Functions[F]['Args'][K] | null }

export const call = async <S extends z.ZodType, F extends keyof Functions>(db: Supabase, schema: S, name: F, args: Args<F>): Promise<z.infer<S>> => {
  const open: SupabaseClient = db
  const reply = await open.rpc(name, args)
  const data: unknown = reply.data
  const error = reply.error
  if (error?.message === 'invalid_fields') {
    const details: unknown = JSON.parse(error.details)
    throw new Refused(detailsSchema.parse(details))
  }
  if (error?.code === '42501') throw new NotAllowed()
  const answered = answerCodeSchema.safeParse(error?.message)
  if (error !== null && answered.success) throw new Answered(answered.data, answerDetailSchema.safeParse(readDetail(error.details)).data ?? {})
  if (error !== null) throw error
  return schema.parse(data)
}

export const actedSchema = z.discriminatedUnion('result', [
  z.object({ result: z.literal('done'), version: z.number().optional(), status: z.string().optional(), category: z.string().nullable().optional(), id: z.union([z.string(), z.number()]).optional() }),
  z.object({
    result: z.literal('stale'), version: z.number().nullable().optional(), status: z.string().optional(), by: z.string().nullable().optional(), at: z.string().nullable().optional(),
    last: z.object({ type: z.string(), at: z.string(), by: z.string().nullable() }).nullable().optional(),
  }),
  z.object({ result: z.literal('decide'), net_kobo: z.number(), total_kobo: z.number() }),
  z.object({ result: z.enum(['reference_used', 'over_credit']), credit: z.number(), left_kobo: z.number(), orders: z.array(z.object({ order_id: z.uuid(), invoice_number: z.string(), used_kobo: z.number(), whole_kobo: z.number() })) }),
  z.object({ result: z.literal('similar'), credit: z.number(), orders: z.array(z.object({ order_id: z.uuid(), invoice_number: z.string() })) }),
  z.object({ result: z.enum(['reference_twice', 'similar_here']), credit: z.number() }),
  z.object({ result: z.enum(['bank_not_ready', 'no_match']), version: z.number().optional() }),
  z.object({ result: z.literal('last_admin') }),
  z.object({ result: z.literal('forfeit_changed'), forfeit: z.object({ count: z.number(), total_kobo: z.number() }) }),
  z.object({ result: z.literal('outlets_changed'), outlets: z.array(z.object({ id: z.uuid(), name: z.string().nullable(), branch_label: z.string().nullable(), area: z.string().nullable(), town: z.string().nullable() })) }),
])
export type Acted = z.infer<typeof actedSchema>
export type Act = (db: Supabase) => Promise<Acted>
