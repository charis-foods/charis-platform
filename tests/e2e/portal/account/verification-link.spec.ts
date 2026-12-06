import { storedKeys } from '../../framework/browser'
import { newAddress } from '../../framework/cleanup'
import { words } from '../../framework/data'
import { expect, test } from '../../framework/fixtures'
import { mail } from '../../framework/mail'
import { people } from '../../framework/people'
import { portalUrl } from '../../framework/urls'
import { portalApp } from '../../pages/portal/app'

test('the link can be sent again', async ({ portal }) => {
  const email = newAddress()
  await portal.register.apply({ email })
  await portal.page.waitForTimeout(1200)
  await portal.button('Send again').click()
  await expect(portal.page.getByRole('status')).toHaveText('If that address can be used, a link is on its way.')
  await portal.page.goto(await mail.latestLink(email, 2))
  await portal.expectTitle(words.verified)
})

test('a used link says so and offers a new one', async ({ portal, browser }) => {
  const email = newAddress()
  await portal.register.apply({ email })
  const link = await mail.latestLink(email)
  const other = await browser.newContext()
  await (await other.newPage()).goto(link)
  await other.close()
  await portal.page.goto(link)
  await portal.expectTitle('This link no longer works')
  await expect(portal.page).toHaveURL(`${portalUrl}/complete-profile`)
  await portal.fits()
  await expect(portal.text('Already opened it once? Use Forgot password with the same email to set a password and finish your application.')).toBeVisible()
  await expect(portal.link('Forgot password')).toHaveAttribute('href', '/reset-password')
  await portal.link('Send a new link').click()
  await portal.expectTitle('Become a Charis distributor')
})

test('on another device the form is empty, and another email never sees the details', async ({ portal, browser }) => {
  const email = newAddress()
  await portal.register.apply({ email })
  await expect(portal.text('Open it in this browser on this device to keep the details you typed. Anywhere else, you fill them in again.')).toBeVisible()
  const link = await mail.latestLink(email)
  const other = await browser.newContext()
  const elsewhere = portalApp(await other.newPage())
  await elsewhere.page.goto(link)
  await elsewhere.expectTitle(words.verified)
  await expect(elsewhere.field('Contact name')).toHaveValue('')
  await expect(elsewhere.page.getByRole('status').filter({ hasText: 'Fill in your details again.' })).toContainText('they are not here if you opened the link somewhere else')
  await expect(elsewhere.text(`Finish in this tab. If it closes before you submit, use Forgot password on the sign-in page with ${email} to come back here.`)).toBeVisible()
  await elsewhere.fits()
  await other.close()
  const second = await people.user()
  await portal.signIn.as(second, words.verified)
  await expect(portal.field('Contact name')).toHaveValue('')
})

test('details older than 7 days, or damaged, are removed', async ({ portal }) => {
  const email = newAddress()
  await portal.register.apply({ email })
  await portal.page.evaluate((name) => {
    const draft: unknown = JSON.parse(localStorage.getItem(name) ?? '')
    if (typeof draft !== 'object') return
    localStorage.setItem(name, JSON.stringify({ ...draft, savedAt: Date.now() - 7 * 24 * 3600 * 1000 - 1000 }))
    localStorage.setItem('charis-application:bad', '{')
  }, `charis-application:${email}`)
  await portal.reload()
  await portal.expectTitle('Become a Charis distributor')
  expect(await storedKeys(portal.page)).toEqual([])
})
