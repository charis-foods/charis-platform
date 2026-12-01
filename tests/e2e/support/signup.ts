import { expect, type Page } from '@playwright/test'
import { z } from 'zod'
import { call, createUser, emailsTo, newEmail, signIn, sql, type TestUser } from '../../auth/local'
import { isPhone } from './checks'
import { remember } from './test'

export const password = 'a-long-password-1'

export const failed = "We couldn't sign you in. Check your email and password, or contact Charis."

export const offline = "We couldn't reach Charis. Check your connection and try again."

export const newAddress = (): string => {
  const email = newEmail()
  remember(email)
  return email
}

export const heading = (page: Page, text: string): Promise<void> => expect(page.getByRole('heading', { level: 1 })).toHaveText(text)

export const linkIn = (text: string): string => z.url({ protocol: /^http$/, hostname: /^127\.0\.0\.1$/ }).parse(/https?:\/\/\S+\/auth\/v1\/verify\?[^\s)]+/.exec(text)?.[0])

export const latestLink = async (email: string, count = 1): Promise<string> => {
  await expect.poll(async () => (await emailsTo(email)).length, { timeout: 15_000 }).toBe(count)
  return linkIn((await emailsTo(email))[0] ?? '')
}

export const fill = async (page: Page, email: string): Promise<void> => {
  await page.getByLabel('Contact name').fill('Ada Test')
  await page.getByLabel('Business or trading name').fill('Ada Foods')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Phone number').fill('+234 803 123 4567')
  await page.getByLabel('State or FCT').selectOption('Lagos')
  await page.getByLabel('City / LGA').selectOption({ label: 'Ikeja' })
  await page.getByLabel('Delivery address').fill('14 Test Street')
}

export const apply = async (page: Page, email: string): Promise<string> => {
  await page.goto('/register')
  await fill(page, email)
  await page.getByRole('button', { name: 'Continue' }).click()
  await heading(page, 'Check your email')
  return latestLink(email)
}

export const setPasswords = async (page: Page, value: string, again = value): Promise<void> => {
  await page.getByLabel(/^(New p|P)assword$/).fill(value)
  await page.getByLabel(/^Confirm/).fill(again)
}

export const submit = (page: Page): Promise<void> => page.getByRole('button', { name: 'Submit application' }).click()

export const enter = async (page: Page, email: string, value: string): Promise<void> => {
  await page.goto('/sign-in')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(value)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

export const signOut = async (page: Page): Promise<void> => {
  if (isPhone(page)) await page.getByRole('button', { name: 'Open menu' }).click()
  const profile = page.getByRole('navigation', { name: isPhone(page) ? 'Account menu' : 'Account', exact: true }).getByRole('link', { name: 'Profile' })
  const direct = page.getByRole('button', { name: 'Sign out' })
  await expect(profile.or(direct).first()).toBeVisible()
  if (await profile.isVisible()) await profile.click()
  const reply = page.waitForEvent('requestfinished', { predicate: (request) => request.url().includes('/auth/v1/logout') && request.method() === 'POST', timeout: 10_000 }).catch(() => null)
  const lost = page.waitForEvent('requestfailed', { predicate: (request) => request.url().includes('/auth/v1/logout'), timeout: 10_000 }).catch(() => null)
  await page.getByRole('button', { name: 'Sign out' }).click()
  expect(await Promise.race([reply, lost])).not.toBeNull()
  await heading(page, 'Welcome back')
  await expect(page).toHaveURL(/\/sign-in$/)
  await page.waitForLoadState('networkidle')
}

export const profile = { contact_name: 'Ada Test', business_name: 'Ada Foods', phone: '08031234567', location_id: 1, delivery_address: '14 Test Street' }

export const newUser = async (): Promise<TestUser> => createUser(newAddress())

export const newDistributor = async (): Promise<TestUser> => {
  const user = await newUser()
  await call(z.object({ status: z.literal('pending') }), { path: '/rest/v1/rpc/register_distributor', token: await signIn(user), body: { profile, terms_version: '2026-11-30-draft' } })
  return user
}

export const reference = (email: string): string => sql(`select dealer_ref from public.distributors where email = '${email}'`)

export const count = (email: string): string => sql(`select count(*) from public.distributors where email = '${email}'`)

export const stored = (page: Page): Promise<readonly string[]> => page.evaluate(() => [...Object.keys(localStorage).map((k) => `local ${k}`), ...Object.keys(sessionStorage).map((k) => `session ${k}`)].sort())
