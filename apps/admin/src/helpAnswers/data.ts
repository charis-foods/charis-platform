import { actedSchema, type Act } from '@charis/shared/lib/call'
import { helpCall } from '@charis/shared/lib/help/api'
import { helpLinks, type Audience } from '@charis/shared/lib/help/links'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { UseQueryResult } from '@tanstack/react-query'
import { z } from 'zod'
import { db } from '../auth/client'
import { rows, useRead } from '../data'

const when = z.iso.datetime({ offset: true })

export const audiences = [['staff', 'Staff'], ['distributors', 'Distributors']] as const
export const audienceWords: Readonly<Record<string, string>> = Object.fromEntries(audiences)
const audienceSchema = z.enum(['staff', 'distributors'])

export const linkOptions = (audience: string): readonly (readonly [string, string])[] => {
  const parsed = audienceSchema.safeParse(audience)
  return parsed.success ? Object.entries(helpLinks[parsed.data]).map(([key, link]) => [key, link.label] as const) : []
}
export const linkWords = (audience: Audience, key: string | null): string => (key === null ? 'No link' : helpLinks[audience][key]?.label ?? key)

const answerSchema = z.object({
  id: z.uuid(), audience: audienceSchema, question: z.string(), other_ways: z.array(z.string()), answer: z.string(), link: z.string().nullable(),
  suggested_order: z.number().nullable(), active: z.boolean(), version: z.number(), created_at: when, updated_at: when,
  last_changed_at: when.nullish(), last_changed_by: z.string().nullish(),
})
export type HelpAnswerRow = z.infer<typeof answerSchema>

const eventSchema = z.object({
  id: z.number(), answer_id: z.uuid(), type: z.enum(['created', 'edited', 'switched_on', 'switched_off']), actor_name: z.string().nullable(), at: when, changes: z.record(z.string(), z.unknown()),
})
export type HelpAnswerEvent = z.infer<typeof eventSchema>

const questionSchema = z.object({
  id: z.uuid(), asker_kind: z.enum(['admin', 'distributor']), asker_id: z.uuid().nullish(), asker_name: z.string().nullish(), dealer_ref: z.string().nullish(),
  distributor_id: z.uuid().nullish(), text: z.string(), status: z.enum(['waiting', 'answered', 'closed']), reply: z.string().nullable(), replied_by: z.string().nullish(),
  replied_at: when.nullable(), version: z.number(), created_at: when,
})
export type TeamQuestion = z.infer<typeof questionSchema>
const questionsSchema = z.object({ waiting: z.number(), oldest_waiting_at: when.nullable(), rows: z.array(questionSchema).nullable().transform((r) => r ?? []) })
export type TeamQuestions = z.infer<typeof questionsSchema>

const open = (): SupabaseClient => db

export const useHelpAnswers = (): UseQueryResult<readonly HelpAnswerRow[]> =>
  useRead(['help-answers'], async () => rows(answerSchema, await open().from('admin_help_answers').select('*').order('question').throwOnError()))
export const useHelpAnswer = (id: string): UseQueryResult<HelpAnswerRow | null> =>
  useRead(['help-answer', id], async () => rows(answerSchema, await open().from('admin_help_answers').select('*').eq('id', id).throwOnError())[0] ?? null)
export const useHelpAnswerEvents = (id: string): UseQueryResult<readonly HelpAnswerEvent[]> =>
  useRead(['help-answer-events', id], async () => rows(eventSchema, await open().from('admin_help_answer_events').select('*').eq('answer_id', id).order('id', { ascending: false }).throwOnError()))
export const useTeamQuestions = (): UseQueryResult<TeamQuestions> =>
  useRead(['help-questions'], () => helpCall(db, questionsSchema, 'admin_help_questions', {}), true)

export type HelpFields = Readonly<{
  audience: string; question: string; other_ways: string; answer: string; link: string; suggested: boolean; order: string; active: boolean
}>

export const blankFields: HelpFields = { audience: '', question: '', other_ways: '', answer: '', link: '', suggested: false, order: '', active: true }

export const fieldsOf = (a: HelpAnswerRow): HelpFields => ({
  audience: a.audience, question: a.question, other_ways: a.other_ways.join('\n'), answer: a.answer, link: a.link ?? '',
  suggested: a.suggested_order !== null, order: a.suggested_order === null ? '' : String(a.suggested_order), active: a.active,
})

const orderValue = (f: HelpFields): number | null => {
  if (!f.suggested) return null
  const n = Number(f.order.trim())
  return f.order.trim() !== '' && Number.isInteger(n) ? n : 0
}

export const sentFields = (f: HelpFields): Readonly<Record<string, unknown>> => ({
  audience: f.audience, question: f.question, other_ways: f.other_ways.split('\n').map((w) => w.trim()).filter((w) => w !== ''), answer: f.answer,
  link: f.link === '' ? null : f.link, suggested_order: orderValue(f), active: f.active,
})

export const helpActs = {
  save: (id: string, fields: HelpFields, version: number | null, fromQuestionId: string | null): Act => (client) =>
    helpCall(client, actedSchema, 'save_help_answer', { id, fields: sentFields(fields), expected_version: version, from_question_id: fromQuestionId }),
  reply: (id: string, reply: string, version: number): Act => (client) => helpCall(client, actedSchema, 'reply_help_question', { id, reply, expected_version: version }),
  close: (id: string, version: number): Act => (client) => helpCall(client, actedSchema, 'close_help_question', { id, expected_version: version }),
}

const numbersWords = "Don't put bank account or phone numbers here. Bank details come only from the invoice."
const priceWords = "Don't put prices in Help answers. Point people to the page that shows them."
const namesWords = 'Take out anything that names this person or business.'

export const errorWords: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  audience: { required: 'Choose who sees this answer.', invalid: 'Choose who sees this answer.' },
  question: {
    required: 'Write the main question.', length: 'Keep the main question to 3 to 120 characters.', no_prices: priceWords, no_long_numbers: numbersWords,
    empty_phrase: "The main question needs a real word, not just words like 'how do I'.", duplicate: 'Another answer for these people already has this question.', names_asker: namesWords,
  },
  other_ways: {
    too_many: 'Up to 10 ways of asking.', length: 'Keep each way of asking to 2 to 80 characters.', no_prices: priceWords, no_long_numbers: numbersWords,
    empty_phrase: "Each way of asking needs a real word, not just words like 'how do I'.", names_asker: namesWords,
  },
  answer: { required: 'Write the answer.', empty: 'Write the answer.', length: 'Keep the answer to 1,000 characters.', no_prices: priceWords, no_long_numbers: numbersWords, names_asker: namesWords },
  link: { invalid: 'Choose a page from the list.', wrong_audience: 'Choose a page these people can open.' },
  suggested_order: {
    invalid: 'Order must be 1 to 6.', too_many_suggested: 'Only 6 answers for these people can be suggested. Untick one first.',
    order_taken: 'Another answer has this place. Choose another.',
  },
  reply: { required: 'Write a reply.', empty: 'Write a reply.', length: 'Keep the reply to 1,000 characters.', no_prices: priceWords, no_long_numbers: numbersWords },
  id: { answered: 'This question already has a reply. Reload to see it.', closed: 'This question is already closed.' },
  status: { answered: 'This question already has a reply. Reload to see it.', closed: 'This question is already closed.' },
}

export const errorFor = (errors: Readonly<Record<string, string>>, field: string): string | undefined => {
  const code = errors[field]
  return code === undefined ? undefined : errorWords[field]?.[code] ?? "That didn't save. Try again."
}

export const savedWords = 'Saved. People see this the next time they open Ask Charis.'
export const savedOffWords = "Saved and switched off. People don't see it yet."

export const cutQuestion = (text: string): Readonly<{ question: string; cut: boolean }> => {
  const t = text.trim()
  return t.length > 120 ? { question: t.slice(0, 120).trim(), cut: true } : { question: t, cut: false }
}

export const firstName = (name: string): string => name.trim().split(/\s+/)[0] ?? name
