import { z } from 'zod'
import { sql } from '../../auth/local'
import { testEnv } from '../../env'

export const syrup = 'Premium Date Fruit Syrup, TEST 500 ml'

export const seededBank = { bank: 'TEST BANK (not real)', accountName: 'TEST Charis account', accountNumber: '0000000000' } as const

export const firstOrder = { total: '₦102,500.00', kobo: '102500' } as const

export const staffOne = { email: 'staff@example.test', password: testEnv.TEST_STAFF_PASSWORD, name: 'Test Staff' } as const

export const staffTwo = { email: 'staff-two@example.test', password: testEnv.TEST_STAFF_PASSWORD } as const

export type StaffAccount = Readonly<{ email: string; password: string }>

export const newPassword = 'a-long-password-1'

export const words = {
  reviewing: 'Thanks, Ada Test. Charis is reviewing your application',
  verified: 'Email verified. Finish your application',
  signInFailed: "We couldn't sign you in. Check your email and password, or contact Charis.",
  offline: "We couldn't reach Charis. Check your connection and try again.",
  resetSent: 'If that email has an account, a reset link is on its way.',
} as const

export const registeredProfile = { contact_name: 'Ada Test', business_name: 'Ada Foods', phone: '08031234567', location_id: 1, delivery_address: '14 Test Street' } as const

export const lagosToday = (days = 0): string => sql(`select ((now() at time zone 'Africa/Lagos')::date + ${String(days)})::text`)

export const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')

export type UploadFile = Readonly<{ name: string; mimeType: string; buffer: Buffer }>

export const receipt = (name = 'receipt.png'): UploadFile => ({ name, mimeType: 'image/png', buffer: png })

export const linkIn = (text: string): string => z.url({ protocol: /^http$/, hostname: /^127\.0\.0\.1$/ }).parse(/https?:\/\/\S+\/auth\/v1\/verify\?[^\s)]+/.exec(text)?.[0])
