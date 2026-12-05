import { randomUUID } from 'node:crypto'
import { sql } from '../../auth/local'
import { expect, test } from '../framework/fixtures'
import { outletsDb } from '../framework/outlets'
import { people } from '../framework/people'
import { smDb } from '../framework/supermarkets'

const unique = (words: string): string => `${words} ${randomUUID().slice(0, 8)}`

test('My supermarkets is hidden from a distributor with no linked shop', async ({ portal }) => {
  const who = await people.distributor()
  await portal.signIn.as(who)
  await expect(portal.page.getByRole('link', { name: 'Products' }).first()).toBeAttached()
  await expect(portal.page.getByRole('link', { name: 'My supermarkets' })).toHaveCount(0)
})

test('a distributor linked to a shop with no orders sees it, and is asked to add a payout account once something is due', async ({ portal }) => {
  const [account, shopName, townName] = [unique('E2E Portal Account'), unique('E2E Portal Shop'), unique('Portaltown')]
  const town = outletsDb.town('Rivers', townName)
  const shop = smDb.shop(town, shopName)
  smDb.forget(account)
  const who = await people.distributor()
  const order = smDb.seedOrder(account, shop)
  sql(`update public.sm_branches set distributor_id = '${who.distributorId}' where outlet_id = '${shop}'`)
  await portal.signIn.as(who)
  await portal.goto('/supermarkets')
  await expect(portal.text(shopName, false).first()).toBeVisible()
  await expect(portal.text('No orders yet. Charis will show orders here when it delivers to a shop linked to you.', false)).toBeVisible()
  await expect(portal.text('Add your payout account under', false)).toHaveCount(0)
  sql(`update public.sm_orders set distributor_id = '${who.distributorId}' where id = '${order}';
    insert into public.sm_payments (order_id, method, received_on, amount_kobo, by, at) values ('${order}', 'cash', current_date, 2800000, (select user_id from public.admins limit 1), now())`)
  await portal.reload()
  await expect(portal.text('Due to you', true).first()).toBeVisible()
  await expect(portal.text('Add your payout account under', false)).toBeVisible()
})
