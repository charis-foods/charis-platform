import { z } from 'zod'
import { normalEmail } from '../auth/draft'

export const payoutDraftPrefix = 'charis-payout-draft:'
const hour = 60 * 60 * 1000
const entriesSchema = z.object({ bank: z.string(), otherBank: z.string(), name: z.string(), number: z.string() })
const draftSchema = z.object({ savedAt: z.number(), entries: entriesSchema })
export type PayoutEntries = z.infer<typeof entriesSchema>

const read = (name: string): PayoutEntries | null => {
  try {
    const draft = draftSchema.parse(JSON.parse(localStorage.getItem(name) ?? ''))
    const age = Date.now() - draft.savedAt
    return age >= 0 && age < hour ? draft.entries : null
  } catch {
    return null
  }
}

const names = (): readonly string[] => Object.keys(localStorage).filter((name) => name.startsWith(payoutDraftPrefix))

export const savePayoutDraft = (email: string, entries: PayoutEntries): void => {
  localStorage.setItem(payoutDraftPrefix + normalEmail(email), JSON.stringify({ savedAt: Date.now(), entries }))
}
export const readPayoutDraft = (email: string): PayoutEntries | null => read(payoutDraftPrefix + normalEmail(email))
export const removePayoutDraft = (email: string): void => { localStorage.removeItem(payoutDraftPrefix + normalEmail(email)) }
export const hasPayoutDraft = (): boolean => names().some((name) => read(name) !== null)
export const removeOldPayoutDrafts = (): void => { names().filter((name) => read(name) === null).forEach((name) => { localStorage.removeItem(name) }) }
