import { z } from 'zod'
import type { Supabase } from './supabase'

export const profileFields = ['contact_name', 'business_name', 'phone', 'location_id', 'delivery_address'] as const
export type ProfileField = (typeof profileFields)[number]
export type Profile = Readonly<{ contact_name: string; business_name: string; phone: string; location_id: number; delivery_address: string }>

const accountSchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal('signed_out') }),
  z.object({ status: z.literal('staff') }),
  z.object({ status: z.literal('no_profile'), email: z.string(), verified: z.boolean(), has_password: z.boolean() }),
  z.object({ status: z.literal('pending') }),
  z.object({ status: z.literal('approved') }),
  z.object({ status: z.literal('declined'), reason: z.string().nullable(), contact_phone: z.string().nullable(), contact_email: z.string().nullable() }),
])
export type Account = z.infer<typeof accountSchema>

const registeredSchema = z.object({ dealer_ref: z.string(), status: z.string() })
const fieldErrorsSchema = z.partialRecord(z.enum([...profileFields, 'terms_version']), z.enum(['required', 'too_long', 'invalid']))
export type FieldErrors = z.infer<typeof fieldErrorsSchema>

const locationSchema = z.object({ id: z.int(), state: z.string(), city_lga: z.string() })
export type Location = z.infer<typeof locationSchema>

const myProfileSchema = z.object({ dealer_ref: z.string(), contact_name: z.string(), business_name: z.string(), email: z.string(), state: z.string(), city_lga: z.string(), created_at: z.iso.datetime({ offset: true }) })
export type MyProfile = z.infer<typeof myProfileSchema>

export class RefusedFields extends Error {
  readonly fields: FieldErrors
  constructor(fields: FieldErrors) {
    super('invalid_fields')
    this.fields = fields
  }
}

export const myAccountStatus = async (db: Supabase): Promise<Account> => accountSchema.parse((await db.rpc('my_account_status').throwOnError()).data)

export const registerDistributor = async (db: Supabase, profile: Profile, terms: string): Promise<z.infer<typeof registeredSchema>> => {
  const { data, error } = await db.rpc('register_distributor', { profile, terms_version: terms })
  if (error?.message === 'invalid_fields') {
    const details: unknown = JSON.parse(error.details)
    throw new RefusedFields(fieldErrorsSchema.parse(details))
  }
  if (error !== null) throw error
  return registeredSchema.parse(data)
}

export const locations = async (db: Supabase): Promise<readonly Location[]> =>
  z.array(locationSchema).min(1).parse((await db.from('locations').select('id, state, city_lga').order('state').order('city_lga').throwOnError()).data)

export const myProfile = async (db: Supabase): Promise<MyProfile> =>
  myProfileSchema.parse((await db.from('my_profile').select('dealer_ref, contact_name, business_name, email, state, city_lga, created_at').single().throwOnError()).data)
