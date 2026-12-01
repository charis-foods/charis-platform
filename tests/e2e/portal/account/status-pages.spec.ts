import { fits } from '../../support/checks'
import { setStatus } from '../../../auth/local'
import { enter, heading, newDistributor, reference, stored } from '../../support/signup'
import { expect, test } from '../../support/test'

test('declined people see only the reason and contact details', async ({ page }) => {
  const user = await newDistributor()
  setStatus(user.email, 'declined', 'We do not deliver there yet.')
  await enter(page, user.email, user.password)
  await heading(page, 'Charis could not approve your application')
  await expect(page.locator('main')).toContainText('From Charis: We do not deliver there yet.')
  await expect(page.locator('main')).toContainText('08000000000 · contact@example.test')
  await expect(page.locator('main')).not.toContainText(reference(user.email))
  await fits(page)
  await page.locator('main').getByRole('button', { name: 'Sign out' }).click()
  await heading(page, 'Welcome back')
})

test('an account closed while signed in is put out', async ({ page }) => {
  const user = await newDistributor()
  await enter(page, user.email, user.password)
  await heading(page, 'Thanks, Ada Test. Charis is reviewing your application')
  setStatus(user.email, 'closed')
  await page.reload()
  await heading(page, 'Welcome back')
  await expect.poll(() => stored(page)).toEqual([])
})

test('an approved person gets the approved page', async ({ page }) => {
  const user = await newDistributor()
  setStatus(user.email, 'approved')
  await enter(page, user.email, user.password)
  await heading(page, 'Welcome back, Ada Test')
})
