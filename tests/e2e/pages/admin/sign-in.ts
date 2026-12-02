import { type Page } from '@playwright/test'
import { codeSecret, totp } from '../../../auth/local'
import { type Screen, screen } from '../../components/screen'
import { type StaffAccount, staffOne } from '../../framework/data'
import { step } from '../../framework/step'
import { adminUrl } from '../../framework/urls'

export type StaffSignIn = Screen & Readonly<{
  open: () => Promise<void>
  submit: (account: StaffAccount) => Promise<void>
  enter: (account: StaffAccount) => Promise<void>
  code: (value: string, button?: string) => Promise<void>
  enterCode: (email: string) => Promise<void>
  as: (account?: StaffAccount) => Promise<void>
}>

export const staffSignIn = (page: Page): StaffSignIn => {
  const base = screen(page)
  const open = (): Promise<void> => step('Open staff sign in', async () => { await page.goto(`${adminUrl}/sign-in`) })
  const submit = ({ email, password }: StaffAccount): Promise<void> => step(`Sign in to the staff admin as ${email}`, async () => {
    await base.field('Email').fill(email)
    await base.field('Password').fill(password)
    await base.button('Sign in').click()
  })
  const enter = async (account: StaffAccount): Promise<void> => {
    await open()
    await submit(account)
  }
  const code = (value: string, button = 'Continue'): Promise<void> => step(`Type the code ${value} and press "${button}"`, async () => {
    await base.field('6-digit code').fill(value)
    await base.button(button, true).click()
  })
  const enterCode = (email: string): Promise<void> => step('Enter the second code from the authenticator app', async () => {
    await base.expectTitle('Enter your code')
    await code(totp(codeSecret(email)))
  })
  return {
    ...base,
    open,
    submit,
    enter,
    code,
    enterCode,
    as: (account = staffOne) => step(`Staff ${account.email} signs in with a password and a code`, async () => {
      await enter(account)
      await enterCode(account.email)
      await base.expectTitle('Orders dashboard')
    }),
  }
}
