import { staffOne } from '../../framework/data'
import { expect, test } from '../../framework/fixtures'
import { adminUrl } from '../../framework/urls'

test('staff sign in and out, and nothing is left behind', async ({ admin }) => {
  await admin.orders.open('status=delivered')
  await admin.expectTitle('Staff sign in')
  await admin.fits()
  await admin.signIn.submit(staffOne)
  await admin.signIn.enterCode(staffOne.email)
  await admin.expectTitle('Orders')
  await expect(admin.page.getByRole('radio', { name: /^Delivered \/ Done/ })).toBeChecked()
  await expect(admin.text('Signed in as Test Staff · Admin')).toBeVisible()
  await admin.signOut()
  await admin.expectTitle('Staff sign in')
  await expect(admin.page).toHaveURL(`${adminUrl}/sign-in`)
  expect(await admin.page.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage)])).toEqual([[], []])
})

test('a wrong password and an unknown email show one message', async ({ admin }) => {
  for (const [email, password] of [['staff@example.test', 'wrong-password-1'], ['nobody@example.test', 'wrong-password-1']] as const) {
    await admin.signIn.enter({ email, password })
    await expect(admin.alert).toHaveText("We couldn't sign you in. Check your email and password, or contact the lead developer.")
  }
})
