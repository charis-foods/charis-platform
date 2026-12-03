import { newEmail } from '../../../auth/local'
import { cutOff, loseReply, storedKeys } from '../../framework/browser'
import { newAddress } from '../../framework/cleanup'
import { newPassword, words } from '../../framework/data'
import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'
import { mail } from '../../framework/mail'
import { people } from '../../framework/people'
import { portalUrl } from '../../framework/urls'

const register = '**/rpc/register_distributor'
const status = '**/rpc/my_account_status'

test('when the reply to Submit is lost, nothing says success, and pressing again finds the same account', async ({ portal }) => {
  const email = newAddress()
  const form = portal.register
  await form.apply({ email })
  await portal.page.goto(await mail.latestLink(email))
  await form.expectTitle(words.verified)
  await loseReply(portal.page, register, 1)
  await cutOff(portal.page, status)
  await form.finish(newPassword)
  await expect(form.alert).toContainText(words.offline)
  await expect(form.field('Contact name')).toHaveValue('Ada Test')
  await expect(form.text('Your password is saved.')).toBeVisible()
  const saved = db.dealerRef(email)
  expect(saved).toMatch(/^CHR-D-/)
  await portal.page.unroute(status)
  await form.submit.click()
  await form.expectTitle(words.reviewing)
  expect(db.dealerRef(email)).toBe(saved)
  expect(db.distributors(email)).toBe('1')
})

test('when Submit never arrives, the password is kept and only the rest is sent again', async ({ portal }) => {
  const email = newAddress()
  const form = portal.register
  await form.apply({ email })
  await portal.page.goto(await mail.latestLink(email))
  await cutOff(portal.page, register)
  await form.finish(newPassword)
  await expect(form.alert).toContainText(words.offline)
  expect(db.distributors(email)).toBe('0')
  await portal.page.unroute(register)
  await form.submit.click()
  await form.expectTitle(words.reviewing)
})

test('with no connection, no form shows success and entries stay', async ({ portal, context }) => {
  const user = await people.registered()
  const forms = [
    { path: '/register', ready: () => portal.register.fill({ email: newEmail() }), press: 'Continue' },
    { path: '/reset-password', ready: () => portal.field('Email').fill(user.email), press: 'Send reset link' },
    { path: '/sign-in', ready: () => portal.signIn.fillIn(user), press: 'Sign in' },
  ]
  for (const { path, ready, press } of forms) {
    await portal.goto(path)
    await ready()
    await context.setOffline(true)
    await portal.button(press).click()
    await expect(portal.alert).toContainText(words.offline, { timeout: 20_000 })
    await expect(portal.field('Email')).toHaveValue(/@example\.test$/)
    await expect(portal.page.getByRole('status')).toHaveCount(0)
    await context.setOffline(false)
  }
})

test('if the account cannot be read, the page says so, and Sign out still works', async ({ portal, context }) => {
  const user = await people.registered()
  await cutOff(portal.page, status)
  await portal.signIn.as(user, 'Something went wrong')
  await expect(portal.alert).toContainText(words.offline)
  await cutOff(portal.page, '**/auth/v1/logout*')
  await portal.header.signOut()
  expect(await storedKeys(portal.page)).toEqual([])
  await portal.page.unroute(status)
  await expect(portal.page).toHaveURL(`${portalUrl}/sign-in`)
  await context.close()
})

test('Try again works once the connection is back', async ({ portal }) => {
  const user = await people.registered()
  await cutOff(portal.page, status)
  await portal.signIn.as(user, 'Something went wrong')
  await portal.page.unroute(status)
  await portal.button('Try again').click()
  await portal.expectTitle(words.reviewing)
})

test('a page whose file cannot be fetched says so, and Try again loads it', async ({ portal }) => {
  const { page } = portal
  await cutOff(page, '**/assets/Terms-*.js')
  await page.goto(`${portalUrl}/terms`)
  await portal.expectTitle('Something went wrong')
  await expect(portal.alert).toHaveText(words.offline)
  await page.unroute('**/assets/Terms-*.js')
  await portal.button('Try again').click()
  await portal.expectTitle('Distributor terms and privacy notice')
})
