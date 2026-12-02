import { expect, type Locator, type Page } from '@playwright/test'
import { type Credentials } from '../../../auth/local'
import { type Screen, screen } from '../../components/screen'
import { newPassword } from '../../framework/data'
import { isPhone } from '../../framework/layout'
import { step } from '../../framework/step'
import { portalUrl } from '../../framework/urls'

export type SignIn = Screen & Readonly<{
  keep: Locator
  fillIn: (who: Credentials) => Promise<void>
  open: (path?: string) => Promise<void>
  submit: (who: Credentials) => Promise<void>
  enter: (who: Credentials) => Promise<void>
  as: (who: Credentials, welcome?: string | RegExp) => Promise<void>
}>

export const signIn = (page: Page): SignIn => {
  const base = screen(page)
  const open = (path = '/sign-in'): Promise<void> => step(`Open ${path}`, async () => { await page.goto(`${portalUrl}${path}`) })
  const fillIn = ({ email, password }: Credentials): Promise<void> => step(`Enter the email ${email} and a password`, async () => {
    await base.field('Email').fill(email)
    await base.field('Password').fill(password)
  })
  const submit = (who: Credentials): Promise<void> => step(`Sign in to the portal as ${who.email}`, async () => {
    await fillIn(who)
    await base.button('Sign in').click()
  })
  const enter = async (who: Credentials): Promise<void> => {
    await open()
    await submit(who)
  }
  return {
    ...base,
    keep: page.getByRole('checkbox'),
    fillIn,
    open,
    submit,
    enter,
    as: (who, welcome = /^Welcome back,/) => step(`Distributor ${who.email} signs in`, async () => {
      await enter(who)
      await base.expectTitle(welcome)
    }),
  }
}

export type Applicant = Readonly<{ name?: string; business?: string; email: string; phone?: string; state?: string; city?: string; address?: string }>

export type Register = Screen & Readonly<{
  open: () => Promise<void>
  fill: (applicant: Applicant) => Promise<void>
  apply: (applicant: Applicant) => Promise<void>
  setPasswords: (value: string, again?: string) => Promise<void>
  terms: Locator
  submit: Locator
  finish: (password?: string) => Promise<void>
}>

export const register = (page: Page): Register => {
  const base = screen(page)
  const open = (): Promise<void> => step('Open the application form', async () => { await page.goto(`${portalUrl}/register`) })
  const fill = ({ name = 'Ada Test', business = 'Ada Foods', email, phone = '+234 803 123 4567', state = 'Lagos', city = 'Ikeja', address = '14 Test Street' }: Applicant): Promise<void> => step(`Fill in the application for ${business}, ${email}`, async () => {
    await base.field('Contact name').fill(name)
    await base.field('Business or trading name').fill(business)
    await base.field('Email').fill(email)
    await base.field('Phone number').fill(phone)
    await base.field('State or FCT').selectOption(state)
    await base.field('City / LGA').selectOption({ label: city })
    await base.field('Delivery address').fill(address)
  })
  const setPasswords = (value: string, again = value): Promise<void> => step(again === value ? 'Enter the password twice' : 'Enter two different passwords', async () => {
    await base.field(/^(New p|P)assword$/).fill(value)
    await base.field(/^Confirm/).fill(again)
  })
  return {
    ...base,
    open,
    fill,
    apply: (applicant) => step(`Apply as ${applicant.email}`, async () => {
      await open()
      await fill(applicant)
      await base.button('Continue').click()
      await base.expectTitle('Check your email')
    }),
    setPasswords,
    terms: page.getByRole('checkbox'),
    submit: base.button('Submit application'),
    finish: (password = newPassword) => step('Set the password, agree to the terms and submit the application', async () => {
      await setPasswords(password)
      await page.getByRole('checkbox').check()
      await base.button('Submit application').click()
    }),
  }
}

export type Passwords = Screen & Readonly<{
  fill: (value: string, again?: string) => Promise<void>
  save: Locator
  askForReset: (email: string) => Promise<void>
  setNew: (value: string, again?: string) => Promise<void>
}>

export const passwords = (page: Page): Passwords => {
  const base = screen(page)
  const fill = (value: string, again = value): Promise<void> => step(again === value ? 'Enter the new password twice' : 'Enter two different new passwords', async () => {
    await base.field(/^(New p|P)assword$/).fill(value)
    await base.field(/^Confirm/).fill(again)
  })
  return {
    ...base,
    fill,
    save: base.button('Save password'),
    askForReset: (email) => step(`Ask for a password reset for ${email}`, async () => {
      await page.goto(`${portalUrl}/reset-password`)
      await base.field('Email').fill(email)
      await base.button('Send reset link').click()
    }),
    setNew: (value, again = value) => step('Save a new password', async () => {
      await fill(value, again)
      await base.button('Save password').click()
    }),
  }
}

export type Header = Screen & Readonly<{
  bar: Locator
  menuButton: Locator
  menu: Locator
  signOut: () => Promise<void>
}>

export const header = (page: Page): Header => {
  const base = screen(page)
  const menuButton = base.button('Open menu')
  return {
    ...base,
    bar: page.locator('header'),
    menuButton,
    menu: page.getByRole('navigation', { name: 'Account menu' }),
    signOut: () => step('Distributor signs out', async () => {
      if (isPhone(page)) await menuButton.click()
      const profile = page.getByRole('navigation', { name: isPhone(page) ? 'Account menu' : 'Account', exact: true }).getByRole('link', { name: 'Profile' })
      const direct = base.button('Sign out')
      await expect(profile.or(direct).first()).toBeVisible()
      if (await profile.isVisible()) await profile.click()
      const reply = page.waitForEvent('requestfinished', { predicate: (request) => request.url().includes('/auth/v1/logout') && request.method() === 'POST', timeout: 10_000 }).catch(() => null)
      const lost = page.waitForEvent('requestfailed', { predicate: (request) => request.url().includes('/auth/v1/logout'), timeout: 10_000 }).catch(() => null)
      await base.button('Sign out').click()
      expect(await Promise.race([reply, lost])).not.toBeNull()
      await base.expectTitle('Welcome back')
      await expect(page).toHaveURL(/\/sign-in$/)
      await page.waitForLoadState('networkidle')
    }),
  }
}
