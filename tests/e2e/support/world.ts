import { expect, type Page } from '@playwright/test'
import { sql } from '../../auth/local'
import { testEnv } from '../../env'

export const resetSeedStaff = (): void => { sql(`update public.admins set status = 'active' where email in ('staff@example.test', 'staff-two@example.test')`) }

export const heading = (page: Page, text: string | RegExp): Promise<void> => expect(page.getByRole('heading', { level: 1 })).toHaveText(text)

export const staffIn = async (page: Page, email = 'staff@example.test', password = testEnv.TEST_STAFF_PASSWORD): Promise<void> => {
  await page.goto('http://localhost:4174/sign-in')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await heading(page, 'Orders dashboard')
}

export const distributorIn = async (page: Page, email: string, password: string): Promise<void> => {
  await page.goto('http://localhost:4173/sign-in')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await heading(page, /^Welcome back,/)
}

export const order = (number: string): string => sql(`select id from public.orders where order_number = '${number}'`)
export const orderState = (id: string): string => sql(`select status || coalesce(':' || attention_category, '') from public.orders where id = '${id}'`)
export const emailsFor = (id: string): string => sql(`select string_agg(template || ':' || status, ' ' order by template) from (select distinct template, status from public.notification_jobs where order_id = '${id}' and audience = 'distributor' and replaced_by is null) x`)
export const lagosToday = (days = 0): string => sql(`select ((now() at time zone 'Africa/Lagos')::date + ${String(days)})::text`)

export const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
export const receipt = (name = 'receipt.png'): { name: string; mimeType: string; buffer: Buffer } => ({ name, mimeType: 'image/png', buffer: png })

export const confirmWith = async (page: Page, action: string, yes: string): Promise<void> => {
  await page.getByRole('button', { name: action, exact: true }).last().click()
  await expect(page.getByRole('group', { name: `Confirm: ${action}` })).toBeFocused()
  await page.getByRole('button', { name: yes, exact: true }).click()
}

export const report = async (page: Page, amount: string, payer = 'Ada Test'): Promise<void> => {
  await page.getByLabel('Receipt or proof of transfer').setInputFiles(receipt())
  await expect(page.getByRole('list', { name: 'Your files' }).getByText('Uploaded', { exact: true })).toBeVisible()
  await page.getByLabel('Amount you paid (₦)').fill(amount)
  await page.getByLabel('Date of payment').fill(lagosToday())
  await page.getByLabel('Payer name').fill(payer)
  await page.getByRole('button', { name: 'Submit payment' }).click()
}

export const credit = async (page: Page, reference: string, amount: string, whole = amount): Promise<void> => {
  await page.getByLabel('Bank reference').fill(reference)
  await page.getByLabel('Credit date').fill(lagosToday())
  await page.getByLabel('Whole credit on the statement (₦)').fill(whole)
  await page.getByLabel('Amount for this invoice (₦)').fill(amount)
  await page.getByLabel(/I have checked/).last().check()
}
