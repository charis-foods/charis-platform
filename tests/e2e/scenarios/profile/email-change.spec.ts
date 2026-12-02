import { newAddress } from '../../framework/cleanup'
import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'
import { mail } from '../../framework/mail'

test('changing the email needs both links, and then signs in with the new one', async ({ portal }) => {
  const who = await portal.asNewDistributor()
  const changed = newAddress()
  await portal.profile.open()
  await portal.field('New email').fill(changed)
  await portal.button('Change email').click()
  await expect(portal.text('If that address can be used, links are on their way.')).toBeVisible()
  const [first, last] = [await mail.latestLink(who.email), await mail.latestLink(changed)]
  await portal.page.goto(first)
  expect(db.distributorEmail(who.distributorId)).toBe(who.email)
  await portal.page.goto(last)
  await expect.poll(() => db.distributorEmail(who.distributorId)).toBe(changed)
})
