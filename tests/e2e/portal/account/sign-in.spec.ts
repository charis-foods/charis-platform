import { makeStaff } from '../../../auth/local'
import { storedKeys } from '../../framework/browser'
import { newAddress } from '../../framework/cleanup'
import { newPassword, words } from '../../framework/data'
import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'
import { people, setApproval } from '../../framework/people'

test('a wrong password, an unknown email and a closed account show the same message', async ({ portal }) => {
  const user = await people.registered()
  const login = portal.signIn
  await login.enter({ email: user.email, password: 'wrong-password-1' })
  await expect(login.alert).toContainText(words.signInFailed)
  await expect(login.field('Email')).toHaveValue(user.email)
  await login.fits()
  const wrong = await login.alert.textContent()
  await login.enter({ email: newAddress(), password: newPassword })
  await expect(login.alert).toContainText(words.signInFailed)
  expect(await login.alert.textContent()).toBe(wrong)
  setApproval(user, 'closed')
  await login.enter(user)
  await expect(login.alert).toContainText(words.signInFailed)
  expect(await login.alert.textContent()).toBe(wrong)
  await expect(login.link('Contact Charis')).toHaveAttribute('href', 'https://foodsfromcharis.com/contact')
  await expect.poll(() => storedKeys(portal.page)).toEqual([])
})

test('a banned login shows the same message', async ({ portal }) => {
  const user = await people.registered()
  db.ban(user.id)
  await portal.signIn.enter(user)
  await expect(portal.alert).toContainText(words.signInFailed)
})

test('a staff login is told, and signed out', async ({ portal }) => {
  const user = await people.user()
  makeStaff(user)
  await portal.signIn.as(user, 'This is an admin account')
  await expect.poll(() => storedKeys(portal.page)).toEqual([])
  await portal.fits()
  await portal.button('Back to sign in').click()
  await portal.expectTitle('Welcome back')
  expect(db.sessions(user.id)).toBe('0')
})
