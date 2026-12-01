import { newEmail } from '../../../auth/local'
import { apply, count, enter, fill, heading, newAddress, newDistributor, offline, password, reference, setPasswords, signOut, stored, submit } from '../../support/signup'
import { expect, test } from '../../support/test'

test('when the reply to Submit is lost, nothing says success, and pressing again finds the same account', async ({ page }) => {
  const email = newAddress()
  await page.goto(await apply(page, email))
  await heading(page, 'Email verified. Finish your application')
  await page.route('**/rpc/register_distributor', async (route) => { await route.fetch(); await route.abort() }, { times: 1 })
  await page.route('**/rpc/my_account_status', (route) => route.abort())
  await setPasswords(page, password)
  await page.getByRole('checkbox').check()
  await submit(page)
  await expect(page.getByRole('alert')).toContainText(offline)
  await expect(page.getByLabel('Contact name')).toHaveValue('Ada Test')
  await expect(page.getByText('Your password is saved.')).toBeVisible()
  const saved = reference(email)
  expect(saved).toMatch(/^CHR-D-/)
  await page.unroute('**/rpc/my_account_status')
  await submit(page)
  await heading(page, 'Thanks, Ada Test. Charis is reviewing your application')
  expect(reference(email)).toBe(saved)
  expect(count(email)).toBe('1')
})

test('when Submit never arrives, the password is kept and only the rest is sent again', async ({ page }) => {
  const email = newAddress()
  await page.goto(await apply(page, email))
  await page.route('**/rpc/register_distributor', (route) => route.abort())
  await setPasswords(page, password)
  await page.getByRole('checkbox').check()
  await submit(page)
  await expect(page.getByRole('alert')).toContainText(offline)
  expect(count(email)).toBe('0')
  await page.unroute('**/rpc/register_distributor')
  await submit(page)
  await heading(page, 'Thanks, Ada Test. Charis is reviewing your application')
})

test('with no connection, no form shows success and entries stay', async ({ page, context }) => {
  const user = await newDistributor()
  const pages = [
    { path: '/register', ready: () => fill(page, newEmail()), press: 'Continue' },
    { path: '/reset-password', ready: () => page.getByLabel('Email').fill(user.email), press: 'Send reset link' },
    { path: '/sign-in', ready: async () => { await page.getByLabel('Email').fill(user.email); await page.getByLabel('Password').fill(user.password) }, press: 'Sign in' },
  ]
  for (const { path, ready, press } of pages) {
    await page.goto(path)
    await ready()
    await context.setOffline(true)
    await page.getByRole('button', { name: press }).click()
    await expect(page.getByRole('alert')).toContainText(offline, { timeout: 20_000 })
    await expect(page.getByLabel('Email')).toHaveValue(/@example\.test$/)
    await expect(page.getByRole('status')).toHaveCount(0)
    await context.setOffline(false)
  }
})

test('if the account cannot be read, the page says so, and Sign out still works', async ({ page, context }) => {
  const user = await newDistributor()
  await page.route('**/rpc/my_account_status', (route) => route.abort())
  await enter(page, user.email, user.password)
  await heading(page, 'Something went wrong')
  await expect(page.getByRole('alert')).toContainText(offline)
  await page.route('**/auth/v1/logout*', (route) => route.abort())
  await signOut(page)
  expect(await stored(page)).toEqual([])
  await page.unroute('**/rpc/my_account_status')
  await expect(page).toHaveURL('/sign-in')
  await context.close()
})

test('Try again works once the connection is back', async ({ page }) => {
  const user = await newDistributor()
  await page.route('**/rpc/my_account_status', (route) => route.abort())
  await enter(page, user.email, user.password)
  await heading(page, 'Something went wrong')
  await page.unroute('**/rpc/my_account_status')
  await page.getByRole('button', { name: 'Try again' }).click()
  await heading(page, 'Thanks, Ada Test. Charis is reviewing your application')
})
