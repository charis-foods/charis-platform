import { z } from 'zod'
import { normalEmail } from '../auth/draft'

export const payoutDraftPrefix = 'charis-payout-draft:'
export const payoutDraftLifetimeMs = 60 * 60 * 1000
const entriesSchema = z.object({ bank: z.string(), otherBank: z.string(), name: z.string(), number: z.string(), confirming: z.boolean() })
const draftSchema = z.object({ savedAt: z.number(), entries: entriesSchema })
export type PayoutEntries = z.infer<typeof entriesSchema>
type Draft = z.infer<typeof draftSchema>
const expiryTimers = new Map<string, ReturnType<typeof setTimeout>>()

const read = (name: string): Draft | null => {
  try {
    const draft = draftSchema.parse(JSON.parse(localStorage.getItem(name) ?? ''))
    const age = Date.now() - draft.savedAt
    return age >= 0 && age < payoutDraftLifetimeMs ? draft : null
  } catch {
    return null
  }
}

const key = (email: string): string => payoutDraftPrefix + normalEmail(email)

const expireAt = (name: string, savedAt: number): void => {
  clearTimeout(expiryTimers.get(name))
  expiryTimers.set(name, setTimeout(() => {
    expiryTimers.delete(name)
    const current = read(name)
    if (current === null || current.savedAt === savedAt) localStorage.removeItem(name)
    else expireAt(name, current.savedAt)
  }, Math.max(0, savedAt + payoutDraftLifetimeMs - Date.now())))
}

export const restorePayoutDraft = (email: string): Draft | null => read(key(email))
export const savePayoutDraft = (email: string, entries: PayoutEntries, savedAt = restorePayoutDraft(email)?.savedAt ?? Date.now()): void => {
  localStorage.setItem(key(email), JSON.stringify({ savedAt, entries }))
  expireAt(key(email), savedAt)
}
export const readPayoutDraft = (email: string): PayoutEntries | null => restorePayoutDraft(email)?.entries ?? null
export const removePayoutDraft = (email: string): void => {
  clearTimeout(expiryTimers.get(key(email)))
  expiryTimers.delete(key(email))
  localStorage.removeItem(key(email))
}
export const hasPayoutDraft = (email: string): boolean => restorePayoutDraft(email) !== null
export const removeOldPayoutDrafts = (): void => {
  Object.keys(localStorage).filter((name) => name.startsWith(payoutDraftPrefix)).forEach((name) => {
    const draft = read(name)
    if (draft === null) {
      clearTimeout(expiryTimers.get(name))
      expiryTimers.delete(name)
      localStorage.removeItem(name)
    } else expireAt(name, draft.savedAt)
  })
}
