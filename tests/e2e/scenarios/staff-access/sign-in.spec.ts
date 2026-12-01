import { fits } from '../../support/checks'
import { testEnv } from '../../../env'
import { admin, enter } from '../../support/staff'
import { expect, test } from '../../support/test'
import { heading } from '../../support/world'

test('staff sign in and out, and nothing is left behind', async ({ page }) => {
  await page.goto(`${admin}/orders?status=delivered`)
  await heading(page, 'Staff sign in')
  await fits(page)
  await page.getByLabel('Email').fill('staff@example.test')
  await page.getByLabel('Password').fill(testEnv.TEST_STAFF_PASSWORD)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await heading(page, 'Orders')
  await expect(page.getByLabel('Status')).toHaveValue('delivered')
  await expect(page.getByText('Signed in as Test Staff · Admin')).toBeVisible()
  await page.getByRole('button', { name: 'Sign out' }).first().click()
  await heading(page, 'Staff sign in')
  await expect(page).toHaveURL(`${admin}/sign-in`)
  expect(await page.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage)])).toEqual([[], []])
})

test('a wrong password and an unknown email show one message', async ({ page }) => {
  for (const [email, password] of [['staff@example.test', 'wrong-password-1'], ['nobody@example.test', 'wrong-password-1']] as const) {
    await enter(page, email, password)
    await expect(page.getByRole('alert')).toHaveText("We couldn't sign you in. Check your email and password, or contact the lead developer.")
  }
})
