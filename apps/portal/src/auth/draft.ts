import type { ProfileEntries } from '@charis/shared/lib/profile'
import { z } from 'zod'

const prefix = 'charis-application:'
const week = 7 * 24 * 60 * 60 * 1000
const draftSchema = z.object({
  savedAt: z.number(),
  entries: z.object({ contact_name: z.string(), business_name: z.string(), phone: z.string(), state: z.string(), location_id: z.string(), delivery_address: z.string() }),
})
export type Entries = ProfileEntries & Readonly<{ state: string }>
export const noEntries: Entries = { contact_name: '', business_name: '', phone: '', state: '', location_id: '', delivery_address: '' }

export const normalEmail = (email: string): string => email.trim().toLowerCase()

const drafts = (): readonly string[] => Object.keys(localStorage).filter((name) => name.startsWith(prefix))

const read = (name: string): Entries | null => {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(name) ?? '')
    const draft = draftSchema.parse(value)
    const age = Date.now() - draft.savedAt
    return age >= 0 && age < week ? draft.entries : null
  } catch {
    return null
  }
}

export const saveDraft = (email: string, entries: Entries): void => {
  localStorage.setItem(prefix + normalEmail(email), JSON.stringify({ savedAt: Date.now(), entries }))
}
export const readDraft = (email: string): Entries | null => read(prefix + normalEmail(email))
export const removeDraft = (email: string): void => { localStorage.removeItem(prefix + normalEmail(email)) }
export const removeDrafts = (): void => { Object.keys(localStorage).filter((name) => name.startsWith(prefix) || name.startsWith('charis-attempt:') || name.startsWith('charis-payout-draft:')).forEach((name) => { localStorage.removeItem(name) }) }
export const removeOldDrafts = (): void => { drafts().filter((name) => read(name) === null).forEach((name) => { localStorage.removeItem(name) }) }
