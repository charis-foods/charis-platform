import { fits } from '../../support/checks'
import { emailsTo, makeStaff } from '../../../auth/local'
import { admin, person } from '../../support/staff'
import { expect, test } from '../../support/test'
import { heading } from '../../support/world'

test('staff reset a forgotten password', async ({ page }) => {
  const user = await person()
  makeStaff(user)
  await page.goto(`${admin}/reset-password`)
  await fits(page)
  await page.getByLabel('Email').fill(user.email)
  await page.getByRole('button', { name: 'Send reset link' }).click()
  await expect(page.getByRole('status')).toContainText('a reset link is on its way')
  await expect.poll(async () => (await emailsTo(user.email)).length).toBe(1)
  const link = /https?:\/\/\S+\/auth\/v1\/verify\?[^\s)]+/.exec((await emailsTo(user.email))[0] ?? '')?.[0] ?? ''
  await page.goto(link)
  await heading(page, 'Set a new password')
  await page.goto(`${admin}/orders`)
  await heading(page, 'Set a new password')
  await page.getByLabel(/^New password$/).fill('another-long-password')
  await page.getByLabel(/^Confirm/).fill('another-long-password')
  await page.getByRole('button', { name: 'Save password' }).click()
  await heading(page, 'Orders dashboard')
  await page.getByRole('button', { name: 'Sign out' }).first().click()
  await page.goto(link)
  await heading(page, 'This link no longer works')
})
