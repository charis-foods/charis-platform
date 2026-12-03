import { z } from 'zod'
import { call } from '../../../auth/local'
import { holdRequests, storedKeys } from '../../framework/browser'
import { words } from '../../framework/data'
import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'
import { mail } from '../../framework/mail'
import { people } from '../../framework/people'
import { portalApp } from '../../pages/portal/app'

test('Keep me signed in starts empty and decides where the session is kept', async ({ portal, context }) => {
  const user = await people.registered()
  await portal.signIn.open()
  await expect(portal.signIn.keep).not.toBeChecked()
  await portal.signIn.as(user, words.reviewing)
  expect(await storedKeys(portal.page)).toEqual(['session charis-portal'])
  const closed = portalApp(await context.newPage())
  await closed.goto('/')
  await closed.expectTitle('Welcome back')
  await portal.header.signOut()
  await portal.signIn.open()
  await portal.signIn.fillIn(user)
  await portal.signIn.keep.check()
  await portal.button('Sign in').click()
  await portal.expectTitle(words.reviewing)
  expect(await storedKeys(portal.page)).toEqual(['local charis-keep', 'local charis-portal'])
  const later = portalApp(await context.newPage())
  await later.goto('/')
  await later.expectTitle(words.reviewing)
})

test('signing in again never shows what was kept from before', async ({ portal }) => {
  const user = await people.registered()
  const reference = portal.page.locator('.reference')
  await portal.signIn.enter(user)
  await expect(reference).toHaveText(db.dealerRef(user.email))
  await portal.header.signOut()
  await holdRequests(portal.page, '**/rest/v1/my_profile*', 2000)
  await portal.signIn.submit(user)
  await expect(portal.main).toContainText('Loading…')
  await portal.page.waitForTimeout(500)
  await expect(reference).toHaveCount(0)
  await expect(reference).toHaveText(db.dealerRef(user.email))
})

test('an emailed link is never kept on the device, even if the last sign-in was', async ({ portal }) => {
  const user = await people.registered()
  await portal.signIn.open()
  await portal.signIn.fillIn(user)
  await portal.signIn.keep.check()
  await portal.button('Sign in').click()
  await portal.expectTitle(words.reviewing)
  await call(z.unknown(), { path: '/auth/v1/recover?redirect_to=http://localhost:4173/update-password', body: { email: user.email } })
  await portal.page.goto(await mail.latestLink(user.email))
  await portal.expectTitle('Set a new password')
  expect(await storedKeys(portal.page)).toEqual(['session charis-portal', 'session charis-recovery'])
})

test('Sign out works when the service answers with an error', async ({ portal }) => {
  const user = await people.registered()
  await portal.signIn.as(user, words.reviewing)
  await portal.page.route('**/auth/v1/logout*', (route) => route.fulfill({ status: 500, json: { code: 500, msg: 'broken' } }))
  await portal.header.signOut()
  expect(await storedKeys(portal.page)).toEqual([])
  await portal.reload()
  await portal.expectTitle('Welcome back')
})

test('a second person on the same screen never sees the first', async ({ portal }) => {
  const [first, second] = [await people.registered(), await people.registered()]
  const reference = portal.page.locator('.reference')
  await portal.signIn.enter(first)
  await expect(reference).toHaveText(db.dealerRef(first.email))
  await portal.header.signOut()
  await holdRequests(portal.page, '**/rest/v1/my_profile*', 1500)
  await portal.signIn.submit(second)
  await expect(portal.main).toContainText('Loading…')
  await expect(portal.text(db.dealerRef(first.email))).toHaveCount(0)
  await expect(reference).toHaveText(db.dealerRef(second.email))
})

test('a press on Sign out while the profile is still loading signs out', async ({ portal }) => {
  const user = await people.registered()
  const { page } = portal
  await portal.signIn.as(user, words.reviewing)
  let release = (): void => undefined
  const held = new Promise<void>((resolve) => { release = () => { resolve() } })
  await page.route('**/rest/v1/distributors*', async (route) => { await held; await route.continue() })
  await portal.profile.open()
  const button = portal.main.getByRole('button', { name: 'Sign out' })
  const before = await button.boundingBox()
  if (before === null) throw new Error('Sign out is not shown')
  await page.mouse.move(before.x + before.width / 2, before.y + before.height / 2)
  await page.mouse.down()
  release()
  await expect(page.getByRole('heading', { name: 'Dealer reference' })).toBeVisible()
  expect(await button.boundingBox()).toEqual(before)
  await page.mouse.up()
  await expect(page).toHaveURL(/\/sign-in$/)
  expect(await storedKeys(page)).toEqual([])
})

test('a quick account check does not flash Sign out in the header where the links then appear', async ({ portal }) => {
  const user = await people.registered()
  const { page } = portal
  await portal.signIn.as(user, words.reviewing)
  await holdRequests(page, '**/rest/v1/rpc/my_account_status*', 600)
  await page.addInitScript(() => {
    new MutationObserver(() => {
      if ([...document.querySelectorAll('header button')].some((b) => b.textContent === 'Sign out')) document.documentElement.dataset['sawSignOut'] = 'yes'
    }).observe(document, { childList: true, subtree: true })
  })
  await page.reload()
  await expect(page.locator('header a[href="/profile"]').first()).toBeAttached()
  expect(await page.evaluate(() => document.documentElement.dataset['sawSignOut'] ?? 'no')).toBe('no')
})

test('a slow account check still offers Sign out in the header', async ({ portal }) => {
  const user = await people.registered()
  const { page } = portal
  await portal.signIn.as(user, words.reviewing)
  await holdRequests(page, '**/rest/v1/rpc/my_account_status*', 5000)
  await page.reload()
  await expect(page.locator('header').getByText('Sign out', { exact: true })).toBeAttached({ timeout: 3000 })
  await expect(page.locator('header a[href="/profile"]')).toHaveCount(0)
})
