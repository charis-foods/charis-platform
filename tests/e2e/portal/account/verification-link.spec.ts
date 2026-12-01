import { fits } from '../../support/checks'
import { apply, enter, heading, latestLink, newAddress, newUser, stored } from '../../support/signup'
import { expect, test } from '../../support/test'

test('the link can be sent again', async ({ page }) => {
  const email = newAddress()
  await apply(page, email)
  await page.waitForTimeout(1200)
  await page.getByRole('button', { name: 'Send again' }).click()
  await expect(page.getByRole('status')).toHaveText('If that address can be used, a link is on its way.')
  await page.goto(await latestLink(email, 2))
  await heading(page, 'Email verified. Finish your application')
})

test('a used link says so and offers a new one', async ({ page, browser }) => {
  const email = newAddress()
  const link = await apply(page, email)
  const other = await browser.newContext()
  await (await other.newPage()).goto(link)
  await other.close()
  await page.goto(link)
  await heading(page, 'This link no longer works')
  await expect(page).toHaveURL('/complete-profile')
  await fits(page)
  await page.getByRole('link', { name: 'Send a new link' }).click()
  await heading(page, 'Become a Charis distributor')
})

test('on another device the form is empty, and another email never sees the details', async ({ page, browser }) => {
  const email = newAddress()
  const link = await apply(page, email)
  const other = await browser.newContext()
  const elsewhere = await other.newPage()
  await elsewhere.goto(link)
  await heading(elsewhere, 'Email verified. Finish your application')
  await expect(elsewhere.getByLabel('Contact name')).toHaveValue('')
  await other.close()
  const second = await newUser()
  await enter(page, second.email, second.password)
  await heading(page, 'Email verified. Finish your application')
  await expect(page.getByLabel('Contact name')).toHaveValue('')
})

test('details older than 7 days, or damaged, are removed', async ({ page }) => {
  const email = newAddress()
  await apply(page, email)
  await page.evaluate((name) => {
    const draft: unknown = JSON.parse(localStorage.getItem(name) ?? '')
    if (typeof draft !== 'object') return
    localStorage.setItem(name, JSON.stringify({ ...draft, savedAt: Date.now() - 7 * 24 * 3600 * 1000 - 1000 }))
    localStorage.setItem('charis-application:bad', '{')
  }, `charis-application:${email}`)
  await page.reload()
  await heading(page, 'Become a Charis distributor')
  expect(await stored(page)).toEqual([])
})
