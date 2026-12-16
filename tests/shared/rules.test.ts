import { expect, test } from 'vitest'
import { z } from 'zod'
import { lagosDay } from '../../packages/shared/lib/dates'
import { checkEnv } from '../../packages/shared/lib/env'
import { checkProfile, normalPhone, type ProfileEntries } from '../../packages/shared/lib/profile'
import { termsVersion } from '../../packages/shared/lib/terms'
import { sql } from '../auth/local'

const good: ProfileEntries = { contact_name: 'Ada', business_name: 'Ada Foods', phone: '08031234567', location_id: '1', delivery_address: '1 Street' }
const dbSchema = z.object({ profile: z.record(z.string(), z.unknown()), errors: z.record(z.string(), z.string()) })
const quote = (value: string): string => `'${value.replaceAll("'", "''")}'`
const askDatabase = (entries: ProfileEntries): z.infer<typeof dbSchema> => {
  const json = JSON.stringify({ ...entries, location_id: /^\d+$/.test(entries.location_id) ? Number(entries.location_id) : null })
  return dbSchema.parse(JSON.parse(sql(`select row_to_json(r) from private.read_profile(${quote(json)}::jsonb) r`)))
}

const cases: readonly Partial<ProfileEntries>[] = [
  {}, { contact_name: '' }, { contact_name: '   ' }, { contact_name: '---' }, { contact_name: ' Ada ' }, { contact_name: "O'Neil" }, { contact_name: 'Ọlúfẹ́mi' }, { contact_name: 'x'.repeat(120) }, { contact_name: 'x'.repeat(121) },
  { contact_name: 'é'.repeat(120) }, { contact_name: `a${'😀'.repeat(119)}` }, { contact_name: `a${'😀'.repeat(120)}` },
  { business_name: 'x'.repeat(160) }, { business_name: 'x'.repeat(161) }, { delivery_address: 'x'.repeat(300) }, { delivery_address: 'x'.repeat(301) }, { delivery_address: 'a\nb' }, { location_id: '' },
  ...['', ' ', '0803 123', '+234 803 123 4567', '2348031234567', '+234 (0) 803-123-4567', '0803.123.4567', '8031234567', '08231234567', '05031234567', '080312345678', '07012345678', '09112345678', 'abc', '+2340803123456', '٠٨٠٣١٢٣٤٥٦٧'].map((phone) => ({ phone })),
]

test.each(cases)('the browser and the database agree: %o', (changes) => {
  const entries = { ...good, ...changes }
  const here = checkProfile(entries)
  const there = askDatabase(entries)
  expect('errors' in here ? here.errors : {}).toEqual(there.errors)
  if ('profile' in here) expect(here.profile).toEqual(there.profile)
})

test.each(['+234 803 123 4567', '(0803) 123-4567', '234 0803 123 4567', '0803'])('phone numbers are tidied the same way: %s', (phone) => {
  expect(normalPhone(phone)).toBe(sql(`select private.normal_phone(${quote(phone)})`))
})

test('every wrong field is found at once', () => {
  expect(checkProfile({ contact_name: '', business_name: '', phone: '1', location_id: '', delivery_address: '' })).toEqual({ errors: { contact_name: 'required', phone: 'invalid', location_id: 'required', delivery_address: 'required' } })
  expect(checkProfile({ ...good, contact_name: 'Ada Obi', business_name: '  ' })).toEqual({ profile: { ...good, contact_name: 'Ada Obi', business_name: 'Ada Obi', location_id: 1 } })
  expect(checkProfile({ ...good, business_name: 'x'.repeat(161) })).toEqual({ errors: { business_name: 'too_long' } })
})

test('the terms version on screen is one the database accepts', () => {
  expect(sql(`select count(*) from public.terms_versions where version = ${quote(termsVersion)} and retired_at is null`)).toBe('1')
})

test('dates are Nigerian days', () => {
  expect([lagosDay('2026-11-30T22:59:59Z'), lagosDay('2026-11-30T23:00:00Z')]).toEqual(['30 Nov 2026', '1 Dec 2026'])
})

const local = { VITE_SUPABASE_URL: 'http://127.0.0.1:54321', VITE_SUPABASE_ANON_KEY: 'sb_publishable_x', VITE_GOOGLE_ENABLED: 'false' }
const hosted = { ...local, VITE_SUPABASE_URL: 'https://project.example.test' }

test('good settings build', () => {
  expect(() => { checkEnv(local, false) }).not.toThrow()
  expect(() => { checkEnv(hosted, true) }).not.toThrow()
  expect(() => { checkEnv({ ...local, VITE_GOOGLE_ENABLED: undefined }, false) }).not.toThrow()
})

test.each([
  ['a hosted address on this computer', hosted, false], ['a local address when hosted', local, true], ['http when hosted', { ...hosted, VITE_SUPABASE_URL: 'http://project.example.test' }, true],
  ['a look-alike address', { ...local, VITE_SUPABASE_URL: 'http://127.0.0.1.example.test' }, false], ['no address', { ...local, VITE_SUPABASE_URL: undefined }, false], ['an empty address', { ...local, VITE_SUPABASE_URL: '' }, false],
  ['no key', { ...local, VITE_SUPABASE_ANON_KEY: undefined }, false], ['the server key', { ...local, VITE_SUPABASE_ANON_KEY: 'sb_secret_x' }, false], ['an old-style key', { ...local, VITE_SUPABASE_ANON_KEY: 'eyJx' }, false],
  ['an unclear Google switch', { ...local, VITE_GOOGLE_ENABLED: 'yes' }, false],
] as const)('the build refuses %s', (_name, env, isHosted) => {
  expect(() => { checkEnv(env, isHosted) }).toThrow(z.ZodError)
})
