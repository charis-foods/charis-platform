import { type Page } from '@playwright/test'
import { type Screen, screen } from '../../components/screen'
import { type StaffAccount, staffOne } from '../../framework/data'
import { step } from '../../framework/step'
import { adminUrl } from '../../framework/urls'

export type StaffSignIn = Screen & Readonly<{
  open: () => Promise<void>
  submit: (account: StaffAccount) => Promise<void>
  enter: (account: StaffAccount) => Promise<void>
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
  return {
    ...base,
    open,
    submit,
    enter,
    as: (account = staffOne) => step(`Staff ${account.email} signs in`, async () => {
      await enter(account)
      await base.expectTitle('Orders dashboard')
    }),
  }
}
