import { z } from 'zod'
import type { FieldErrors, Profile } from './rpc'

const text = (max: number): z.ZodType<string, string> =>
  z.string().trim().regex(/[\p{L}\p{N}]/u, 'required').refine((value) => Array.from(value).length <= max, 'too_long')

export const normalPhone = (value: string): string => value.replace(/[ ().-]/g, '').replace(/^\+?2340?/, '0')

const profileSchema = z.object({
  contact_name: text(120),
  business_name: text(160),
  phone: z.string().trim().regex(/[\p{L}\p{N}]/u, 'required').refine((value) => value.length <= 40 && /^0[789][01]\d{8}$/.test(normalPhone(value)), 'invalid').transform(normalPhone),
  location_id: z.string().regex(/^\d+$/, 'required').transform(Number),
  delivery_address: text(300),
})

export type ProfileEntries = Readonly<Record<keyof Profile, string>>
const codeSchema = z.enum(['required', 'too_long', 'invalid'])

const blank = (value: string): boolean => !/[\p{L}\p{N}]/u.test(value)

export const checkProfile = (entries: ProfileEntries): Readonly<{ profile: Profile } | { errors: FieldErrors }> => {
  const noBusiness = blank(entries.business_name)
  const result = profileSchema.safeParse(noBusiness ? { ...entries, business_name: entries.contact_name } : entries)
  if (result.success) return { profile: result.data }
  const errors: FieldErrors = {}
  for (const issue of result.error.issues) {
    const field = profileSchema.keyof().parse(issue.path[0])
    if (field === 'business_name' && noBusiness) continue
    errors[field] ??= codeSchema.parse(issue.message)
  }
  return { errors }
}
