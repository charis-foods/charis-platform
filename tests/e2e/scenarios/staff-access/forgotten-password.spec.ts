import { expect, test } from '../../framework/fixtures'
import { mail } from '../../framework/mail'
import { people } from '../../framework/people'

test('staff reset a forgotten password', async ({ admin }) => {
  const user = await people.staff()
  await admin.goto('/reset-password')
  await admin.fits()
  await admin.field('Email').fill(user.email)
  await admin.button('Send reset link').click()
  await expect(admin.page.getByRole('status')).toContainText('a reset link is on its way')
  const link = await mail.latestLink(user.email)
  await admin.page.goto(link)
  await admin.expectTitle('Set a new password')
  await admin.orders.open()
  await admin.expectTitle('Set a new password')
  await admin.field(/^New password$/).fill('another-long-password')
  await admin.field(/^Confirm/).fill('another-long-password')
  await admin.button('Save password').click()
  await admin.expectTitle('Orders dashboard')
  await admin.signOut()
  await admin.page.goto(link)
  await admin.expectTitle('This link no longer works')
})
