import { emailsTo, newEmail, sql } from '../../../auth/local'
import { buyer, portal } from '../../support/orders'
import { expect, remember, test } from '../../support/test'

test('changing the email needs both links, and then signs in with the new one', async ({ page }) => {
  const who = await buyer(page)
  const changed = newEmail()
  remember(changed)
  await page.goto(`${portal}/profile`)
  await page.getByLabel('New email').fill(changed)
  await page.getByRole('button', { name: 'Change email' }).click()
  await expect(page.getByText('If that address can be used, links are on their way.', { exact: false })).toBeVisible()
  const link = async (email: string): Promise<string> => {
    await expect.poll(async () => (await emailsTo(email)).length).toBe(1)
    return /https?:\/\/\S+\/auth\/v1\/verify\?[^\s)]+/.exec((await emailsTo(email))[0] ?? '')?.[0] ?? ''
  }
  const [first, last] = [await link(who.email), await link(changed)]
  await page.goto(first)
  expect(sql(`select email from public.distributors where id = '${who.distributorId}'`)).toBe(who.email)
  await page.goto(last)
  await expect.poll(() => sql(`select email from public.distributors where id = '${who.distributorId}'`)).toBe(changed)
})
