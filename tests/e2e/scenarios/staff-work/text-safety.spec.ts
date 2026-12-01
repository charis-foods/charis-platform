import { sql } from '../../../auth/local'
import { newDistributor, placeOrder } from '../../../auth/orders'
import { admin } from '../../support/staff'
import { expect, remember, test } from '../../support/test'
import { staffIn } from '../../support/world'

test('text typed by anyone is shown as text', async ({ page }) => {
  const who = await newDistributor(remember)
  sql(`update public.distributors set business_name = '<img src=x onerror=alert(1)>', contact_name = '<b>A</b>' where id = '${who.distributorId}'`)
  const id = await placeOrder(who)
  await staffIn(page)
  for (const path of [`/distributors/${who.distributorId}`, `/orders/${id}`, `/orders/${id}/review`]) {
    await page.goto(`${admin}${path}`)
    await expect(page.locator('main')).toContainText('<img src=x onerror=alert(1)>')
    expect(await page.locator('img[src="x"]').count()).toBe(0)
  }
})
