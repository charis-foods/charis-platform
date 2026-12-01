import { sql } from '../../../auth/local'
import { newDistributor, placeOrder } from '../../../auth/orders'
import { fits, watchProblems } from '../../support/checks'
import { expect, remember, test } from '../../support/test'
import { staffIn } from '../../support/world'

test('queues show counts, ages and over 24 hours', async ({ page }) => {
  const who = await newDistributor(remember)
  const id = await placeOrder(who)
  sql(`begin; set local session_replication_role = replica; update public.orders set status = 'payment_confirmed', payment_confirmed_at = now(), earliest_delivery_date = current_date + 7, lead_time_days_applied = 7, status_changed_at = now() - interval '24 hours 1 minute' where id = '${id}'; commit`)
  const problems = watchProblems(page)
  await staffIn(page)
  const tile = page.getByRole('link', { name: /^Confirmed, to schedule/ })
  await expect(tile).toContainText('over 24 hours')
  await tile.click()
  await expect(page.getByRole('link', { name: new RegExp(`^Schedule ${sql(`select order_number from public.orders where id = '${id}'`)}`) })).toBeVisible()
  await fits(page)
  expect(problems).toEqual([])
})
