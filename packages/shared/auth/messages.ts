import { isAuthApiError } from '@supabase/supabase-js'
import type { FieldErrors, ProfileField } from '../lib/rpc'
import { websiteUrl } from '../links'

export const signInFailed = "We couldn't sign you in. Check your email and password, or contact Charis."
export const noConnection = "We couldn't reach Charis. Check your connection and try again."
export const tooMany = 'Too many tries. Wait a minute and try again.'
export const linkOnItsWay = 'If that address can be used, a link is on its way.'
export const contactUrl = `${websiteUrl}/contact`

const passwordWords: Readonly<Record<string, string>> = {
  weak_password: 'Use at least 12 characters.',
  same_password: 'Choose a password you have not used here before.',
}

export const passwordError = (error: unknown): string | null => (isAuthApiError(error) ? (passwordWords[error.code ?? ''] ?? null) : null)
export const tooManyTries = (error: unknown): boolean => isAuthApiError(error) && error.status === 429
export const emailJustSent = (error: unknown): boolean => isAuthApiError(error) && error.code === 'over_email_send_rate_limit'
export const alreadyRegistered = (error: unknown): boolean => isAuthApiError(error) && error.code === 'user_already_exists'
export const refused = (error: unknown): boolean => isAuthApiError(error) && error.status >= 400 && error.status < 500 && error.status !== 429

const required: Readonly<Record<ProfileField, string>> = {
  contact_name: 'Enter your contact name',
  business_name: 'Enter your business or trading name',
  phone: 'Enter your phone number',
  location_id: 'Choose your city or LGA',
  delivery_address: 'Enter your delivery address',
}
const invalid: Readonly<Record<ProfileField, string>> = { ...required, phone: 'Enter an 11-digit Nigerian mobile number' }
const tooLong: Readonly<Record<ProfileField, string>> = {
  ...invalid,
  contact_name: 'Use at most 120 characters',
  business_name: 'Use at most 160 characters',
  delivery_address: 'Use at most 300 characters',
}

export const fieldMessage = (field: ProfileField, errors: FieldErrors): string | undefined => {
  const code = errors[field]
  if (code === undefined) return undefined
  switch (code) {
    case 'required': return required[field]
    case 'invalid': return invalid[field]
    case 'too_long': return tooLong[field]
  }
}

export const checkEmail = (email: string): string | undefined => (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim()) ? undefined : 'Enter your email address')

export const checkSignIn = (email: string, password: string): Readonly<{ email?: string; password?: string }> => ({
  ...(email.trim() === '' ? { email: 'Enter your email address' } : {}),
  ...(password === '' ? { password: 'Enter your password' } : {}),
})

export const checkPasswords = (password: string, again: string): Readonly<{ password?: string; again?: string }> => {
  if (Array.from(password).length < 12) return { password: 'Use at least 12 characters.' }
  if (new TextEncoder().encode(password).length > 72) return { password: 'Use a shorter password.' }
  return password === again ? {} : { again: 'The two passwords are not the same.' }
}
