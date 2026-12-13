import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'
import { NotAllowed, Refused } from '../call'
import type { Supabase } from '../supabase'
import type { HelpAnswer } from './match'

export const loadWait = 8000
export const freshFor = 5 * 60 * 1000
export const dotEvery = 60 * 1000

const when = z.iso.datetime({ offset: true })

export const helpAnswerSchema = z.object({
  id: z.string(), question: z.string(), other_ways: z.array(z.string()), answer: z.string(), link: z.string().nullable(), suggested_order: z.number().nullable(),
})

export const myQuestionSchema = z.object({
  id: z.string(), text: z.string(), status: z.enum(['waiting', 'answered', 'closed']), reply: z.string().nullable(),
  replied_by: z.string().nullable(), replied_at: when.nullable(), created_at: when, unseen: z.boolean(),
})
export type MyQuestion = z.infer<typeof myQuestionSchema>

const listOf = <S extends z.ZodType>(schema: S): z.ZodType<readonly z.infer<S>[]> =>
  z.union([z.array(schema), z.object({ rows: z.array(schema) }).transform((r) => r.rows), z.null().transform(() => [])])

const resultSchema = z.object({ result: z.string() }).loose()

const signedOutCodes = new Set(['42501', 'PGRST301', 'PGRST303'])

const timer = (ms: number): AbortSignal => {
  const control = new AbortController()
  setTimeout(() => { control.abort() }, ms)
  return control.signal
}

const readDetails = (details: string | null | undefined): unknown => {
  try {
    return JSON.parse(details ?? '{}')
  } catch {
    return {}
  }
}

export const helpCall = async <S extends z.ZodType>(db: Supabase, schema: S, name: string, args: Readonly<Record<string, unknown>>, waitMs?: number): Promise<z.infer<S>> => {
  const open: SupabaseClient = db
  const request = open.rpc(name, args)
  const reply = await (waitMs === undefined ? request : request.abortSignal(timer(waitMs)))
  const error = reply.error
  if (error !== null) {
    if (error.message === 'invalid_fields') throw new Refused(z.record(z.string(), z.string()).catch({}).parse(readDetails(error.details)))
    if (signedOutCodes.has(error.code) || error.message === 'not_allowed') throw new NotAllowed()
    throw new Error(error.message)
  }
  const data: unknown = reply.data
  return schema.parse(data)
}

export const refusedSignIn = (error: unknown): boolean => error instanceof NotAllowed

export const helpAnswers = (db: Supabase): Promise<readonly HelpAnswer[]> => helpCall(db, listOf(helpAnswerSchema), 'help_answers', {}, loadWait)

export type AskOutcome = 'sent' | 'numbers' | 'too_many' | 'too_short' | 'taken' | 'sign_in' | 'failed'

const outcomeOf = (codes: readonly string[]): AskOutcome | null => {
  if (codes.some((c) => c.includes('too_many'))) return 'too_many'
  if (codes.some((c) => c === 'no_long_numbers' || c === 'no_email' || c.includes('number') || c.includes('email'))) return 'numbers'
  if (codes.includes('taken')) return 'taken'
  if (codes.some((c) => c === 'length' || c === 'required' || c === 'too_short' || c === 'empty')) return 'too_short'
  return null
}

export const askHelp = async (db: Supabase, id: string, text: string): Promise<AskOutcome> => {
  try {
    const reply = await helpCall(db, resultSchema, 'ask_help', { id, text }, loadWait)
    return reply.result === 'done' ? 'sent' : outcomeOf([reply.result]) ?? 'failed'
  } catch (error) {
    if (error instanceof Refused) return outcomeOf(Object.values(error.fields)) ?? 'failed'
    if (error instanceof NotAllowed) return 'sign_in'
    return 'failed'
  }
}

export const myHelpQuestions = (db: Supabase): Promise<readonly MyQuestion[]> => helpCall(db, listOf(myQuestionSchema), 'my_help_questions', {}, loadWait)

export const seenHelpReplies = async (db: Supabase, shown: readonly Readonly<{ id: string; replied_at: string }>[]): Promise<void> => {
  await helpCall(db, z.unknown(), 'seen_help_replies', { shown }, loadWait)
}
