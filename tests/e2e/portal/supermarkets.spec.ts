import { randomUUID } from 'node:crypto'
import { sql } from '../../auth/local'
import { expect, test } from '../framework/fixtures'
import { outletsDb } from '../framework/outlets'
import { people } from '../framework/people'
import { smDb } from '../framework/supermarkets'
import { expectNoSideScroll, smallTargets } from '../framework/layout'
import type { Distributor } from '../../auth/orders'

const unique = (words: string): string => `${words} ${randomUUID().slice(0, 8)}`

const linkedWithDue = async (paid: boolean): Promise<Readonly<{ who: Distributor; account: string; order: string }>> => {
  const account = unique('E2E Mart')
  const shop = smDb.shop(outletsDb.town('Rivers', unique('Duetown')), account)
  smDb.forget(account)
  const who = await people.distributor()
  const order = smDb.seedOrder(account, shop, { distributor: who.distributorId, delivered: true, paid, branch: account, label: 'Rumuola' })
  return { who, account, order }
}

test('item 2 and 23: the shop filter is readable pill chips, with the shop named once and "1 order"', async ({ portal }) => {
  const { who, account } = await linkedWithDue(false)
  await portal.signIn.as(who)
  await portal.goto('/supermarkets')
  const filter = portal.page.getByRole('group', { name: 'Filter by shop' })
  const chip = filter.getByRole('button', { name: new RegExp(account) })
  await expect(chip).toContainText(`${account} · `)
  await expect(chip).toContainText(' · 1 order')
  await expect(chip).not.toContainText(`${account} · ${account}`)
  await expect(chip).not.toContainText('1 orders')
  const box = await chip.boundingBox()
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(44)
  expect(box?.width ?? 0).toBeGreaterThan(60)
  await expect(chip).toHaveCSS('border-radius', '100px')
  await chip.click()
  await expect(chip).toHaveAttribute('aria-pressed', 'true')
  await expect(chip).toHaveCSS('background-color', 'rgb(77, 70, 55)')
  await expect(portal.page.locator('table.sm-orders tbody tr').first()).toContainText(`${account}, Rumuola`)
  await expect(portal.page.locator('table.sm-orders tbody tr').first()).not.toContainText(`${account}, ${account}`)
  await expect(portal.page.locator('section.card', { has: portal.page.getByRole('heading', { name: 'Waiting for the supermarket' }) })).toContainText('1 order')
  await expect(portal.page.locator('section.card', { has: portal.page.getByRole('heading', { name: 'Paid to you' }) })).toContainText('0 payouts')
  expect(await smallTargets(portal.page)).toEqual([])
  await expectNoSideScroll(portal.page)
})

test('item 21: the dashboard shows money due, the payout account step, and how Charis pays', async ({ portal }) => {
  const { who } = await linkedWithDue(true)
  await portal.signIn.as(who)
  const card = portal.page.locator('section.card', { has: portal.page.getByRole('heading', { name: 'Supermarket earnings' }) })
  await expect(card).toContainText('Due to you: ₦8,000.00 (1 order)')
  await expect(card).not.toContainText('owed back')
  await expect(card).toContainText('Add your payout account under Profile so Charis can pay you.')
  await expect(card).toContainText('Charis pays your share into your payout account once the supermarket has paid its invoice in full. Charis will phone you to confirm this account before paying.')
  await card.getByRole('link', { name: 'See My supermarkets' }).click()
  await expect(portal.page).toHaveURL(/\/supermarkets$/)
  const due = portal.page.locator('section.card', { has: portal.page.getByRole('heading', { name: 'Due to you' }) })
  await expect(due.locator('strong')).toHaveText('₦8,000.00')
  await expect(due).toContainText('1 order')
  await expectNoSideScroll(portal.page)
})

const share = (status: 'due' | 'adjusted', owed: number): Record<string, unknown> => ({
  order_id: randomUUID(), invoice_number: `CHR-INV-${status}`, account_name: 'E2E Mart', branch_name: 'E2E Mart', branch_label: 'Rumuola', town: 'Duetown', state: 'Rivers',
  delivery_status: 'delivered', delivery_date: null, delivered_on: '2026-12-01', payment_status: 'paid', invoice_total_kobo: 2800000, margin_kobo: 800000, delivery_part_kobo: 0, part_limited: false,
  share_kobo: status === 'due' ? owed : 0, owed_kobo: owed, paid_out_kobo: status === 'due' ? 0 : -owed, share_status: status, forfeit_cause: null, distributor_reason: status === 'adjusted' ? 'Return of 1 carton' : null,
  paid_on: status === 'due' ? null : '2026-11-20', outlet_id: randomUUID(), settled_kobo: 0, settled_outside_kobo: 0,
})

test('B1 (owner, 6 December 2026): "Due to you" shows the net, with "due, less owed back" under it, and no payout account step at ₦0', async ({ portal }) => {
  const { who } = await linkedWithDue(false)
  await portal.page.route(/\/rest\/v1\/my_sm_shares\?select=\*/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([share('due', 5000), share('adjusted', -8000)]) }))
  await portal.signIn.as(who)
  const card = portal.page.locator('section.card', { has: portal.page.getByRole('heading', { name: 'Supermarket earnings' }) })
  await expect(card).toContainText('Due to you: ₦0.00 (1 order)')
  await expect(card).toContainText('₦50.00 due, less ₦80.00 owed back')
  await expect(card).not.toContainText('Add your payout account')
  await portal.goto('/supermarkets')
  const due = portal.page.locator('section.card', { has: portal.page.getByRole('heading', { name: 'Due to you' }) })
  await expect(due.locator('strong')).toHaveText('₦0.00')
  await expect(due).toContainText('₦50.00 due, less ₦80.00 owed back')
  await expect(portal.page.getByText('Add your payout account under', { exact: false })).toHaveCount(0)
  await portal.page.unroute(/\/rest\/v1\/my_sm_shares\?select=\*/)
  await portal.page.route(/\/rest\/v1\/my_sm_shares\?select=\*/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([share('due', 10000), share('adjusted', -3000)]) }))
  await portal.reload()
  await expect(due.locator('strong')).toHaveText('₦70.00')
  await expect(due).toContainText('₦100.00 due, less ₦30.00 owed back')
  await expect(portal.page.getByText('Add your payout account under', { exact: false }).first()).toBeVisible()
})

test('item 21: a distributor with nothing due is told so, and one with no linked shop sees no card', async ({ portal }) => {
  const { who } = await linkedWithDue(false)
  await portal.signIn.as(who)
  const card = portal.page.locator('section.card', { has: portal.page.getByRole('heading', { name: 'Supermarket earnings' }) })
  await expect(card).toContainText('Nothing is due to you right now.')
  await expect(card).not.toContainText('owed back')
  await portal.header.signOut()
  await portal.signIn.as(await people.distributor())
  await expect(portal.page.getByRole('heading', { name: 'What needs doing' })).toBeVisible()
  await expect(portal.page.getByRole('heading', { name: 'Supermarket earnings' })).toHaveCount(0)
})

test('B12: a failed request shows an error, never ₦0 paid or an empty list', async ({ portal }) => {
  const { who } = await linkedWithDue(true)
  await portal.signIn.as(who)
  await portal.page.route(/\/rest\/v1\/(my_payouts|my_payout_lines|my_settlements|my_voided_payouts)/, (route) => route.fulfill({ status: 500, body: '{}' }))
  await portal.goto('/supermarkets')
  const paid = portal.page.locator('section.card', { has: portal.page.getByRole('heading', { name: 'Paid to you' }) })
  await expect(paid.getByRole('alert')).toBeVisible({ timeout: 30_000 })
  await expect(paid).not.toContainText('₦0.00')
  await expect(paid).not.toContainText('0 payouts')
  await portal.goto('/supermarkets/payouts')
  await expect(portal.page.getByRole('alert').first()).toBeVisible({ timeout: 30_000 })
  await expect(portal.page.getByText('No payouts yet.')).toHaveCount(0)
  await expect(portal.page.getByRole('heading', { name: 'Settled outside the site' })).toBeVisible()
  await expect(portal.page.getByRole('heading', { name: 'Voided payouts' })).toBeVisible()
  await portal.page.unroute(/\/rest\/v1\/(my_payouts|my_payout_lines|my_settlements|my_voided_payouts)/)
  await portal.page.getByRole('button', { name: 'Try again' }).first().click()
  await expect(portal.page.getByText('No payouts yet.')).toBeVisible()
})

test('#41: a partly settled void shows its total plainly, how much is still settled outside the site, and neutral words', async ({ portal }) => {
  const { who } = await linkedWithDue(true)
  await portal.signIn.as(who)
  await portal.page.route(/\/rest\/v1\/my_voided_payouts/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([
    { id: randomUUID(), paid_on: '2026-12-01', total_kobo: 1600000, method: 'transfer', reference: 'REF-1', bank_name: 'GTBank', account_last4: '6789', voided_at: '2026-12-02T10:00:00+00:00', void_reason: 'Recorded twice', part_settled: true, settled_kobo: 800000 },
    { id: randomUUID(), paid_on: '2026-12-01', total_kobo: 300000, method: 'cash', reference: null, bank_name: null, account_last4: null, voided_at: '2026-12-02T10:00:00+00:00', void_reason: 'Only the adjustment kept', part_settled: true, settled_kobo: 0 },
    { id: randomUUID(), paid_on: '2026-12-01', total_kobo: 500000, method: 'cash', reference: null, bank_name: null, account_last4: null, voided_at: '2026-12-02T10:00:00+00:00', void_reason: 'Bounced', part_settled: false, settled_kobo: 0 },
  ]) }))
  await portal.goto('/supermarkets/payouts')
  const part = portal.page.locator('li.row-item', { hasText: 'Recorded twice' })
  await expect(part.locator('s')).toHaveCount(0)
  await expect(part).toContainText('₦16,000.00')
  await expect(part).toContainText('₦8,000.00 of this is still settled outside the site (listed above), so only the rest is shown again under My supermarkets.')
  await expect(part).not.toContainText('due to you again')
  const plain = portal.page.locator('li.row-item', { hasText: 'Only the adjustment kept' })
  await expect(plain).toContainText('Part of this payout is still settled outside the site (listed above), so only the rest is shown again under My supermarkets.')
  await expect(plain).not.toContainText('₦0.00 of this')
  await expect(portal.page.locator('li.row-item', { hasText: 'Bounced' }).locator('s')).toHaveText('₦5,000.00')
})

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

const linkedCheck = /\/rest\/v1\/my_sm_branches\?select=outlet_id&limit=1/

test('QA-5: when the linked check fails, the dashboard and Profile say so with Try again, not nothing', async ({ portal }) => {
  const { who } = await linkedWithDue(true)
  await portal.page.route(linkedCheck, (route) => route.fulfill({ status: 500, body: '{}' }))
  await portal.signIn.as(who)
  const failed = portal.page.getByRole('alert').filter({ hasText: 'Supermarket earnings:' })
  await expect(failed).toBeVisible({ timeout: 30_000 })
  await expect(portal.page.getByRole('heading', { name: 'Supermarket earnings' })).toHaveCount(0)
  await portal.goto('/profile')
  const profileFailed = portal.page.getByRole('alert').filter({ hasText: 'Payout account:' })
  await expect(profileFailed).toBeVisible({ timeout: 30_000 })
  await portal.page.unroute(linkedCheck)
  await profileFailed.getByRole('button', { name: 'Try again' }).click()
  await expect(portal.page.getByRole('heading', { name: 'Payout account' })).toBeVisible()
  await portal.goto('/')
  await expect(portal.page.getByRole('heading', { name: 'Supermarket earnings' })).toBeVisible()
})

test('B12: with a payout recorded, a failed "What this covered" shows an error inside the details, not an empty list', async ({ portal }) => {
  const { who, order } = await linkedWithDue(true)
  smDb.payOut(who.distributorId, order, 800000, 'transfer')
  await portal.signIn.as(who)
  await portal.page.route(/\/rest\/v1\/my_payout_lines/, (route) => route.fulfill({ status: 500, body: '{}' }))
  await portal.goto('/supermarkets/payouts')
  const card = portal.page.locator('tr.payout-row', { hasText: 'SEED-REF' })
  await expect(card).toContainText('₦8,000.00')
  await card.getByText('What this covered').click()
  await expect(card.locator('details').getByRole('alert')).toBeVisible({ timeout: 30_000 })
  await expect(card.locator('details li')).toHaveCount(0)
  await expect(portal.page.getByRole('heading', { name: 'Settled outside the site' })).toHaveCount(0)
})

test('B12: a failed "Settled outside the site" shows an error under its heading while the payouts still show', async ({ portal }) => {
  const { who, order } = await linkedWithDue(true)
  smDb.payOut(who.distributorId, order, 800000, 'transfer')
  await portal.signIn.as(who)
  await portal.page.route(/\/rest\/v1\/my_settlements/, (route) => route.fulfill({ status: 500, body: '{}' }))
  await portal.goto('/supermarkets/payouts')
  await expect(portal.page.locator('tr.payout-row', { hasText: 'SEED-REF' })).toContainText('₦8,000.00')
  await expect(portal.page.getByRole('heading', { name: 'Settled outside the site' })).toBeVisible({ timeout: 30_000 })
  await expect(portal.page.getByRole('alert')).toHaveCount(1)
  await expect(portal.page.getByRole('heading', { name: 'Voided payouts' })).toHaveCount(0)
})
