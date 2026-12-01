import { type Page } from '@playwright/test'
import { createUser, newEmail, type TestUser } from '../../auth/local'
import { remember } from './test'

export const admin = 'http://localhost:4174'

export const person = async (): Promise<TestUser> => {
  const email = newEmail()
  remember(email)
  return createUser(email)
}

export const enter = async (page: Page, email: string, password: string): Promise<void> => {
  await page.goto(`${admin}/sign-in`)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}
