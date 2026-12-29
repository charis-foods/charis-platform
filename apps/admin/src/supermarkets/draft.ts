import { z } from 'zod'

// A new supermarket order being typed is kept in this browser as it is typed, so leaving the page, a refresh or a
// failed save does not lose it (owner, 29 December 2026). One draft per staff member, removed when the invoice is
// issued, when they press Start again and after 30 days; it is kept for the same staff member through a sign-out. Nothing is sent to the database until Save.

export const draftPrefix = 'charis-sm-draft:'
const days30 = 30 * 24 * 60 * 60 * 1000

const draftSchema = z.object({
  savedAt: z.number(),
  account: z.string(),
  branch: z.string(),
  lines: z.array(z.object({ key: z.number(), variant: z.string(), qty: z.string() })).min(1),
  charge: z.string(),
  part: z.string(),
  lpo: z.string(),
})
export type OrderDraft = z.infer<typeof draftSchema>

const slot = (userId: string): string => `${draftPrefix}${userId}`

export const emptyDraft = (): Omit<OrderDraft, 'savedAt'> => ({ account: '', branch: '', lines: [{ key: 1, variant: '', qty: '' }], charge: '', part: '', lpo: '' })

export const isEmptyDraft = (d: Omit<OrderDraft, 'savedAt'>): boolean =>
  d.account === '' && d.charge.trim() === '' && d.part.trim() === '' && d.lpo.trim() === '' && d.lines.every((l) => l.variant === '' && l.qty.trim() === '')

export const loadDraft = (userId: string): OrderDraft | null => {
  try {
    const raw = localStorage.getItem(slot(userId))
    if (raw === null) return null
    const parsed = draftSchema.safeParse(JSON.parse(raw))
    if (!parsed.success || Date.now() - parsed.data.savedAt > days30) { localStorage.removeItem(slot(userId)); return null }
    return parsed.data
  } catch {
    return null
  }
}

export const keepDraft = (userId: string, draft: Omit<OrderDraft, 'savedAt'>): void => {
  try {
    if (isEmptyDraft(draft)) localStorage.removeItem(slot(userId))
    else localStorage.setItem(slot(userId), JSON.stringify({ ...draft, savedAt: Date.now() }))
  } catch {
    return
  }
}

export const dropDraft = (userId: string): void => {
  try {
    localStorage.removeItem(slot(userId))
  } catch {
    return
  }
}
