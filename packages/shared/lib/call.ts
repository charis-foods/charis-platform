import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'
import type { Database } from './database.types'
import type { Supabase } from './supabase'

type Functions = Database['public']['Functions']

const detailsSchema = z.record(z.string(), z.string())

export class Refused extends Error {
  readonly fields: Readonly<Record<string, string>>
  constructor(fields: Readonly<Record<string, string>>) {
    super('invalid_fields')
    this.fields = fields
  }
}
export class NotAllowed extends Error {}

type Args<F extends keyof Functions> = { readonly [K in keyof Functions[F]['Args']]: Functions[F]['Args'][K] | null }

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
])
export type Acted = z.infer<typeof actedSchema>
export type Act = (db: Supabase) => Promise<Acted>
