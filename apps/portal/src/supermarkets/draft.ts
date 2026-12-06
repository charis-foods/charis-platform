import { z } from 'zod'
import { normalEmail } from '../auth/draft'

export const payoutDraftPrefix = 'charis-payout-draft:'
const hour = 60 * 60 * 1000
const entriesSchema = z.object({ bank: z.string(), otherBank: z.string(), name: z.string(), number: z.string(), confirming: z.boolean() })
const draftSchema = z.object({ savedAt: z.number(), entries: entriesSchema })
export type PayoutEntries = z.infer<typeof entriesSchema>
type Draft = z.infer<typeof draftSchema>

const read = (name: string): Draft | null => {
  try {
    const draft = draftSchema.parse(JSON.parse(localStorage.getItem(name) ?? ''))
    const age = Date.now() - draft.savedAt
    return age >= 0 && age < hour ? draft : null
  } catch {
    return null
  }
}

const key = (email: string): string => payoutDraftPrefix + normalEmail(email)

export const savePayoutDraft = (email: string, entries: PayoutEntries): void => {
  localStorage.setItem(key(email), JSON.stringify({ savedAt: read(key(email))?.savedAt ?? Date.now(), entries }))
}
export const readPayoutDraft = (email: string): PayoutEntries | null => read(key(email))?.entries ?? null
export const removePayoutDraft = (email: string): void => { localStorage.removeItem(key(email)) }
export const hasPayoutDraft = (email: string): boolean => read(key(email)) !== null
export const removeOldPayoutDrafts = (): void => {
  Object.keys(localStorage).filter((name) => name.startsWith(payoutDraftPrefix) && read(name) === null).forEach((name) => { localStorage.removeItem(name) })
}
