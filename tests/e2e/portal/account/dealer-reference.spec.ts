import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'
import { people } from '../../framework/people'

test('the dealer reference can be copied, and says so', async ({ portal, context, browserName }) => {
  const user = await people.registered()
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await portal.signIn.enter(user)
  await portal.button('Copy reference').click()
  await expect(portal.page.locator('.copy [role="status"]')).toHaveText(/Copied|Copy it by hand/)
  if (browserName === 'chromium') expect(await portal.page.evaluate(() => navigator.clipboard.readText())).toBe(db.dealerRef(user.email))
})
