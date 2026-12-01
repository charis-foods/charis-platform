import { enter, newDistributor, reference } from '../../support/signup'
import { expect, test } from '../../support/test'

test('the dealer reference can be copied, and says so', async ({ page, context, browserName }) => {
  const user = await newDistributor()
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await enter(page, user.email, user.password)
  await page.getByRole('button', { name: 'Copy reference' }).click()
  await expect(page.locator('.copy [role="status"]')).toHaveText(/Copied|Copy it by hand/)
  if (browserName === 'chromium') expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(reference(user.email))
})
