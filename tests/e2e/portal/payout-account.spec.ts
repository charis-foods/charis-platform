import type { Page } from '@playwright/test'
import { sql } from '../../auth/local'
import { newPassword } from '../framework/data'
import { expect, test } from '../framework/fixtures'
import { mail } from '../framework/mail'
import { people } from '../framework/people'
import { step } from '../framework/step'

const drafts = (page: Page): Promise<number> => page.evaluate(() => Object.keys(localStorage).filter((name) => name.startsWith('charis-payout-draft:')).length)

test('a payout account typed before a password reset is still there after it, and is cleared once saved', async ({ portal }) => {
  const who = await people.distributor()
  await portal.signIn.as(who)
  const card = portal.page.locator('section.card', { has: portal.page.getByRole('heading', { name: 'Payout account' }) })

  await step('Type a payout account and ask to save it', async () => {
    await portal.goto('/profile')
    await card.getByLabel('Bank', { exact: true }).selectOption('GTBank')
    await card.getByLabel('Account name').fill('Ada Foods Ventures')
    await card.getByLabel('Account number (10 digits)').fill('0123456789')
    await card.getByRole('button', { name: 'Save payout account' }).click()
    await expect(card.getByLabel('Your password')).toBeVisible()
  })

  await step('Forgot the password: ask for a reset link from the same step', async () => {
    await card.getByText('Forgot it?').click()
    await expect(card.getByRole('status').filter({ hasText: 'reset link' })).toContainText(who.email)
  })

  await step('Open the reset link and set a new password', async () => {
    await portal.page.goto(await mail.latestLink(who.email))
    await portal.passwords.setNew(newPassword)
  })

  await step('Back on Profile, the typed account is still there', async () => {
    await expect(portal.page).toHaveURL(/\/profile$/)
    await expect(card.getByLabel('Bank', { exact: true })).toHaveValue('GTBank')
    await expect(card.getByLabel('Account name')).toHaveValue('Ada Foods Ventures')
    await expect(card.getByLabel('Account number (10 digits)')).toHaveValue('0123456789')
    await expect(card.getByText('We kept the payout account you were typing on this device.', { exact: false })).toBeVisible()
    expect(sql(`select count(*) from public.payout_accounts where distributor_id = '${who.distributorId}'`)).toBe('0')
  })

  await step('Save it with the new password; the kept copy is cleared', async () => {
    await card.getByLabel('Your password').fill(newPassword)
    await card.getByRole('button', { name: 'Yes, save' }).click()
    await expect(card.getByText('Payout account saved.', { exact: false })).toBeVisible()
    expect(sql(`select account_number from public.payout_accounts where distributor_id = '${who.distributorId}'`)).toBe('0123456789')
    expect(await drafts(portal.page)).toBe(0)
    await portal.page.reload()
    await expect(card.getByLabel('Account name')).toHaveValue('')
  })
})

test('a payout account the distributor walks away from is not kept', async ({ portal }) => {
  const who = await people.distributor()
  await portal.signIn.as(who)
  const card = portal.page.locator('section.card', { has: portal.page.getByRole('heading', { name: 'Payout account' }) })
  await portal.goto('/profile')
  await card.getByLabel('Bank', { exact: true }).selectOption('Zenith Bank')
  await card.getByLabel('Account name').fill('Ada Foods Ventures')
  await card.getByLabel('Account number (10 digits)').fill('0123456789')
  await card.getByRole('button', { name: 'Save payout account' }).click()
  await expect(card.getByLabel('Your password')).toBeVisible()
  await card.getByRole('button', { name: 'Go back' }).click()
  expect(await drafts(portal.page)).toBe(0)
  await portal.page.reload()
  await expect(card.getByLabel('Account name')).toHaveValue('')
  await expect(card.getByLabel('Your password')).toHaveCount(0)
})

test('a payout account being typed survives the session ending, and comes back after signing in again', async ({ portal }) => {
  const who = await people.distributor()
  await portal.signIn.as(who)
  const card = portal.page.locator('section.card', { has: portal.page.getByRole('heading', { name: 'Payout account' }) })

  await step('Type a payout account, without pressing Save', async () => {
    await portal.goto('/profile')
    await card.getByLabel('Bank', { exact: true }).selectOption('Access Bank')
    await card.getByLabel('Account name').fill('Ada Foods Ventures')
    await card.getByLabel('Account number (10 digits)').fill('0123456789')
    await expect.poll(() => drafts(portal.page)).toBe(1)
  })

  await step('The session ends on this device', async () => {
    await portal.page.evaluate(() => {
      for (const place of [localStorage, sessionStorage]) Object.keys(place).filter((name) => name.startsWith('charis-portal')).forEach((name) => { place.removeItem(name) })
    })
    await portal.page.reload()
    await expect(portal.page).toHaveURL(/\/sign-in/)
  })

  await step('Sign in again: the typed account is back on Profile', async () => {
    await portal.signIn.as(who)
    await portal.goto('/profile')
    await expect(card.getByLabel('Bank', { exact: true })).toHaveValue('Access Bank')
    await expect(card.getByLabel('Account name')).toHaveValue('Ada Foods Ventures')
    await expect(card.getByLabel('Account number (10 digits)')).toHaveValue('0123456789')
    await expect(card.getByText('We kept the payout account you were typing on this device.', { exact: false })).toBeVisible()
    expect(sql(`select count(*) from public.payout_accounts where distributor_id = '${who.distributorId}'`)).toBe('0')
  })
})
