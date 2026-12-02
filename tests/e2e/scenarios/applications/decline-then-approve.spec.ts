import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'
import { people, renameDistributor } from '../../framework/people'

test('decline an application, then approve it later', async ({ portal, staff }) => {
  const who = await people.applicant()
  renameDistributor(who, { business: `Decline Foods ${who.distributorId.slice(0, 6)}` })
  await staff.as()
  await staff.applications.open('pending', who.distributorId)
  await staff.button('Decline application').click()
  await expect(staff.fieldErrors).toHaveText('Write a message for the applicant')
  await staff.applications.declineMessage.fill('We do not deliver there yet')
  await staff.confirm('Decline application', 'Yes, decline')
  await expect.poll(() => db.approval(who.distributorId)).toBe('declined')
  await portal.signIn.as(who, 'Charis could not approve your application')
  await expect(portal.text('From Charis: We do not deliver there yet')).toBeVisible()
  for (const path of ['/products', '/cart', '/orders', '/profile']) {
    await portal.goto(path)
    await portal.expectTitle('Charis could not approve your application')
  }
  await staff.applications.open('declined', who.distributorId)
  await staff.confirm('Approve distributor', 'Yes, approve')
  await expect.poll(() => db.approval(who.distributorId)).toBe('approved')
  await portal.goto()
  await portal.expectTitle('Welcome back, Ada Test')
})
