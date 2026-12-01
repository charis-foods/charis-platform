import { test as base } from '@playwright/test'
import { newEmail, removeEverythingFor } from '../../auth/local'
import { resetSeedStaff } from './world'

const emails: string[] = []
export const remember = (email: string): void => { emails.push(email) }
export const newAddress = (): string => {
  const email = newEmail()
  remember(email)
  return email
}

export const removeRemembered = (): void => { for (const email of emails.splice(0)) removeEverythingFor(email) }

export { expect } from '@playwright/test'
export const test = base.extend<{ cleanUp: string }>({
  cleanUp: [async ({ browserName }, use) => {
    resetSeedStaff()
    await use(browserName)
    removeRemembered()
  }, { auto: true }],
})
