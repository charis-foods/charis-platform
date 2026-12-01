import { fits } from '../../support/checks'
import { makeStaff, setStatus, sql } from '../../../auth/local'
import { enter, failed, heading, newAddress, newDistributor, newUser, password, stored } from '../../support/signup'
import { expect, test } from '../../support/test'

test('a wrong password, an unknown email and a closed account show the same message', async ({ page }) => {
  const user = await newDistributor()
  await enter(page, user.email, 'wrong-password-1')
  await expect(page.getByRole('alert')).toContainText(failed)
  await expect(page.getByLabel('Email')).toHaveValue(user.email)
  await fits(page)
  const wrong = await page.getByRole('alert').textContent()
  await enter(page, newAddress(), password)
  await expect(page.getByRole('alert')).toContainText(failed)
  expect(await page.getByRole('alert').textContent()).toBe(wrong)
  setStatus(user.email, 'closed')
  await enter(page, user.email, user.password)
  await expect(page.getByRole('alert')).toContainText(failed)
  expect(await page.getByRole('alert').textContent()).toBe(wrong)
  await expect(page.getByRole('link', { name: 'Contact Charis' })).toHaveAttribute('href', 'https://foodsfromcharis.com/contact')
  await expect.poll(() => stored(page)).toEqual([])
})

test('a banned login shows the same message', async ({ page }) => {
  const user = await newDistributor()
  sql(`update auth.users set banned_until = now() + interval '1 day' where id = '${user.id}'`)
  await enter(page, user.email, user.password)
  await expect(page.getByRole('alert')).toContainText(failed)
})

test('a staff login is told, and signed out', async ({ page }) => {
  const user = await newUser()
  makeStaff(user)
  await enter(page, user.email, user.password)
  await heading(page, 'This is an admin account')
  await expect.poll(() => stored(page)).toEqual([])
  await fits(page)
  await page.getByRole('button', { name: 'Back to sign in' }).click()
  await heading(page, 'Welcome back')
  expect(sql(`select count(*) from auth.sessions where user_id = '${user.id}'`)).toBe('0')
})
