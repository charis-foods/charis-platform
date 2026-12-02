import { newAddress } from '../../framework/cleanup'
import { newPassword, words } from '../../framework/data'
import { expect, test } from '../../framework/fixtures'
import { mail } from '../../framework/mail'
import { people } from '../../framework/people'

test('forgot password: set a new one, and the old one stops', async ({ portal }) => {
  const user = await people.registered()
  const reset = portal.passwords
  await portal.signIn.open()
  await portal.link('Forgot password?').click()
  await reset.button('Send reset link').click()
  await expect(reset.fieldErrors).toHaveText('Enter your email address')
  await reset.field('Email').fill(user.email)
  await reset.button('Send reset link').click()
  await expect(reset.page.getByRole('status')).toHaveText(words.resetSent)
  await reset.fits()
  const link = await mail.latestLink(user.email)
  await portal.page.goto(link)
  await reset.expectTitle('Set a new password')
  await reset.fits()
  await expect(reset.link('Dashboard')).toHaveCount(0)
  for (const path of ['/', '/sign-in', '/complete-profile', '/update-password']) {
    await portal.goto(path)
    await reset.expectTitle('Set a new password')
  }
  await reset.setNew('short')
  await expect(reset.fieldErrors).toHaveText('Use at least 12 characters.')
  await reset.setNew(newPassword, `${newPassword}x`)
  await expect(reset.fieldErrors).toHaveText('The two passwords are not the same.')
  await portal.page.waitForTimeout(500)
  await reset.expectTitle('Set a new password')
  await reset.setNew(user.password)
  await expect(reset.fieldErrors).toHaveText('Choose a password you have not used here before.')
  await reset.setNew(newPassword)
  await reset.expectTitle(words.reviewing)
  await portal.goto('/update-password')
  await reset.expectTitle(words.reviewing)
  await portal.header.signOut()
  await portal.signIn.enter(user)
  await expect(portal.alert).toContainText(words.signInFailed)
  await portal.signIn.as({ email: user.email, password: newPassword }, words.reviewing)
  await portal.header.signOut()
  await portal.page.goto(link)
  await reset.expectTitle('This link no longer works')
  await reset.link('Send a new link').click()
  await reset.expectTitle('Reset your password')
})

test('a reset for an unknown email looks the same', async ({ portal }) => {
  await portal.passwords.askForReset(newAddress())
  await expect(portal.page.getByRole('status')).toHaveText(words.resetSent)
})

test('a person who lost the first session finishes through Forgot password', async ({ portal }) => {
  const email = newAddress()
  await portal.register.apply({ email })
  await portal.page.goto(await mail.latestLink(email))
  await portal.expectTitle(words.verified)
  await portal.header.signOut()
  await portal.passwords.askForReset(email)
  await portal.page.goto(await mail.latestLink(email, 2))
  await portal.passwords.setNew(newPassword)
  await portal.expectTitle(words.verified)
  await expect(portal.field('Contact name')).toHaveValue('')
  await expect(portal.text('Your password is saved.')).toBeVisible()
  await expect(portal.field(/^Password/)).toHaveCount(0)
})
