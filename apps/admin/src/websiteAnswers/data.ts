import { actedSchema, call, type Act } from '@charis/shared/lib/call'
import type { UseQueryResult } from '@tanstack/react-query'
import { z } from 'zod'
import { db } from '../auth/client'
import { rows, useRead } from '../data'

const when = z.iso.datetime({ offset: true })

export const topics = [['distributors', 'Distributors'], ['supermarkets', 'Supermarkets'], ['products', 'Products'], ['buying', 'Buying and delivery'], ['about', 'About Charis'], ['other', 'Other']] as const
export type Topic = (typeof topics)[number][0]
export const topicWords: Readonly<Record<string, string>> = Object.fromEntries(topics)

export const buttons = [
  ['become_distributor', 'Become a distributor'], ['distributor_sign_in', 'Distributor sign in'], ['contact', 'Contact us'], ['contact_supermarket', 'Contact us about stocking Charis'],
  ['where_to_buy', 'Where To Buy'], ['distributors_page', 'For distributors'], ['supermarkets_page', 'For supermarkets'],
] as const
export const buttonWords: Readonly<Record<string, string>> = Object.fromEntries(buttons)

const answerSchema = z.object({
  id: z.uuid(), question: z.string(), other_ways: z.array(z.string()), answer: z.string(), buttons: z.array(z.string()), topic: z.string(), show_products: z.boolean(),
  suggested_order: z.number().nullable(), active: z.boolean(), version: z.number(), created_at: when, updated_at: when, last_changed_at: when.nullable(), last_changed_by: z.string().nullable(),
})
export type Answer = z.infer<typeof answerSchema>

const eventSchema = z.object({
  id: z.number(), answer_id: z.uuid(), type: z.enum(['created', 'edited', 'switched_on', 'switched_off']), actor_name: z.string().nullable(), at: when, changes: z.record(z.string(), z.unknown()),
})
export type AnswerEvent = z.infer<typeof eventSchema>

const unansweredSchema = z.object({
  count: z.number(),
  rows: z.array(z.object({ text_key: z.string(), text: z.string(), times: z.number(), first_at: when, last_at: when })).optional(),
})
export type Unanswered = z.infer<typeof unansweredSchema>

export const useAnswers = (): UseQueryResult<readonly Answer[]> =>
  useRead(['website-answers'], async () => rows(answerSchema, await db.from('admin_website_answers').select('*').order('question').throwOnError()))
export const useAnswer = (id: string): UseQueryResult<Answer | null> =>
  useRead(['website-answer', id], async () => rows(answerSchema, await db.from('admin_website_answers').select('*').eq('id', id).throwOnError())[0] ?? null)
export const useAnswerEvents = (id: string): UseQueryResult<readonly AnswerEvent[]> =>
  useRead(['website-answer-events', id], async () => rows(eventSchema, await db.from('admin_website_answer_events').select('*').eq('answer_id', id).order('id', { ascending: false }).throwOnError()))
export const useUnanswered = (countOnly = false): UseQueryResult<Unanswered> =>
  useRead(['unanswered', countOnly], async () => call(db, unansweredSchema, 'admin_unanswered_questions', { count_only: countOnly }))

const dismissedSchema = z.object({ result: z.literal('done'), count: z.number().optional() })
const answeredTextSchema = z.union([z.object({ result: z.literal('done'), text: z.string() }), z.object({ result: z.literal('gone') })])

export const readUnanswered = (textKey: string): Promise<z.infer<typeof answeredTextSchema>> => call(db, answeredTextSchema, 'answer_unanswered', { text_key: textKey })
export const dismissOlder = async (days: number): Promise<number> => (await call(db, dismissedSchema, 'dismiss_unanswered_older', { days })).count ?? 0

export type AnswerFields = Readonly<{
  question: string; other_ways: string; answer: string; button1: string; button2: string; topic: string; suggested: boolean; order: string; active: boolean
}>

export const blankFields: AnswerFields = { question: '', other_ways: '', answer: '', button1: 'none', button2: 'none', topic: '', suggested: false, order: '', active: true }

export const fieldsOf = (a: Answer): AnswerFields => ({
  question: a.question, other_ways: a.other_ways.join('\n'), answer: a.answer, button1: a.buttons[0] ?? 'none', button2: a.buttons[1] ?? 'none', topic: a.topic,
  suggested: a.suggested_order !== null, order: a.suggested_order === null ? '' : String(a.suggested_order), active: a.active,
})

const orderValue = (f: AnswerFields): number | null => {
  if (!f.suggested) return null
  const n = Number(f.order.trim())
  return f.order.trim() !== '' && Number.isInteger(n) ? n : 0
}

type Sent = { question: string; other_ways: string[]; answer: string; buttons: string[]; topic: string; suggested_order: number | null; active: boolean }

export const sentFields = (f: AnswerFields): Sent => ({
  question: f.question, other_ways: f.other_ways.split('\n').map((w) => w.trim()).filter((w) => w !== ''), answer: f.answer,
  buttons: [f.button1, f.button2].filter((b) => b !== 'none'), topic: f.topic, suggested_order: orderValue(f), active: f.active,
})

export const answerActs = {
  save: (id: string, fields: AnswerFields, version: number | null, fromTextKey: string | null): Act => (client) =>
    call(client, actedSchema, 'save_website_answer', { id, fields: sentFields(fields), expected_version: version, from_text_key: fromTextKey }),
  dismiss: (textKey: string): Act => (client) => call(client, actedSchema, 'dismiss_unanswered', { text_key: textKey }),
}

const numbersWords = "Don't put bank account or phone numbers here, and write dates with the month as a word. Bank details come only from the invoice."
const priceWords = "Don't put prices on the website."

export const errorWords: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  question: {
    required: 'Write the main question', length: 'Keep the main question to 3 to 120 characters.', no_prices: priceWords, no_long_numbers: numbersWords,
    empty_phrase: "The main question needs a real word, not just words like 'how do I'.", duplicate: 'Another answer already has this question.',
  },
  other_ways: {
    too_many: 'Up to 10 ways of asking.', length: 'Keep each way of asking to 2 to 80 characters.', no_prices: priceWords, no_long_numbers: numbersWords,
    empty_phrase: "Each way of asking needs a real word, not just words like 'how do I'.",
  },
  answer: { empty: 'Write the answer.', length: 'Keep the answer to 600 characters.', no_prices: priceWords, no_long_numbers: numbersWords },
  buttons: { duplicate_button: 'Choose two different buttons, or None for one.', invalid: 'Choose two different buttons, or None for one.' },
  topic: { invalid: 'Choose a topic.', too_many_distributors: 'The For distributors page shows at most 6 answers. Switch one off or choose another topic.' },
  suggested_order: {
    invalid: 'Order must be 1 to 6.', too_many_suggested: 'Only 6 answers can be suggested. Untick one first.',
    order_taken: 'That number is used by another suggested answer. Untick it first, or choose a number nobody uses.',
  },
}

export const errorFor = (errors: Readonly<Record<string, string>>, field: string): string | undefined => {
  const code = errors[field]
  return code === undefined ? undefined : errorWords[field]?.[code] ?? "That didn't save. Try again."
}

export const savedWords = 'Saved. Visitors see this within 10 minutes.'
