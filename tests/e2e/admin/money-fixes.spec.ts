import { randomUUID } from 'node:crypto'
import type { Locator, Page } from '@playwright/test'
import { sql } from '../../auth/local'
import { variants } from '../framework/catalogue'
import { expect, test } from '../framework/fixtures'
import { expectNoSideScroll } from '../framework/layout'
import { outletsDb } from '../framework/outlets'
import { people } from '../framework/people'
import { step } from '../framework/step'
import { smDb } from '../framework/supermarkets'

const unique = (words: string): string => `${words} ${randomUUID().slice(0, 8)}`
const openPanel = async (page: Page, name: string): Promise<Locator> => {
  const found = page.locator('main details, main section.next-step', { has: page.locator('summary, h3', { hasText: new RegExp(`^(Next step: )?${name}$`) }) })
  await expect(async () => {
    await expect(found).toHaveCount(1)
    if (await found.evaluate((el) => el.tagName === 'DETAILS' && !el.hasAttribute('open'))) await found.locator('summary').click({ timeout: 2000 })
    await expect(found.locator('.form').first()).toBeVisible({ timeout: 2000 })
  }).toPass({ timeout: 20_000 })
  return found
}
const refetch = async (page: Page): Promise<void> => { await page.evaluate(() => { window.dispatchEvent(new Event('visibilitychange')) }) }
const accountId = (name: string): string => sql(`select id from public.sm_accounts where name = '${name}'`)

test('a new order refuses a price changed after the screen was shown, sizes with no unit cannot be picked, and the tabs show counts', async ({ admin }) => {
  const syrup = smDb.setPrices()
  const noUnit = smDb.noUnit()
  const town = outletsDb.town('Rivers', unique('Pricetown'))
  const account = unique('E2E Price Account')
  smDb.forget(account)
  const shop = smDb.shop(town, unique('E2E Price Shop'))
  smDb.seedOrder(account, shop)
  await admin.as()
  await admin.goto('/supermarkets/orders/new')

  await step('A size with no ordering unit or pack size is shown but cannot be chosen (B06)', async () => {
    await admin.field('Account', true).selectOption(accountId(account))
    await admin.field('Branch', true).selectOption(shop)
    const option = admin.field('Product and size').locator(`option[value="${noUnit}"]`)
    await expect(option).toHaveText(/no ordering unit or pack size: set it in Settings/)
    await expect(option).toBeDisabled()
  })

  await step('A price changed while the confirmation is open is refused; confirming again uses the new price (B01)', async () => {
    await admin.field('Product and size').selectOption(syrup)
    await admin.field('Quantity').fill('2')
    await admin.field('Delivery charge (Charis\'s cost, not on the invoice)').fill('0')
    await admin.button('Save and issue invoice').click()
    sql(`update public.variant_sm_prices set price_kobo = price_kobo + 100000 where variant_id = '${syrup}'`)
    await refetch(admin.page)
    await expect(admin.main.getByText('₦30,000.00').first()).toBeVisible()
    await expect(admin.main.getByRole('group', { name: 'Confirm: Save and issue invoice' }).getByText('Invoice total ₦28,000.00', { exact: false })).toBeVisible()
    await admin.button('Yes, issue the invoice').click()
    await expect(admin.text('A price changed since this screen was shown. The figures are refreshed: check them and confirm again. No order was made.')).toBeVisible()
    expect(sql(`select count(*) from public.sm_orders o join public.sm_accounts a on a.id = o.account_id where a.name = '${account}'`)).toBe('1')
    await expect(admin.main.getByText('₦30,000.00').first()).toBeVisible()
    await admin.confirm('Save and issue invoice', 'Yes, issue the invoice')
    await expect(admin.page).toHaveURL(/\/supermarkets\/orders\/[0-9a-f-]{36}$/)
    expect(sql(`select l.sm_unit_price_kobo from public.sm_order_lines l join public.sm_orders o on o.id = l.order_id join public.sm_accounts a on a.id = o.account_id where a.name = '${account}' and l.variant_id = '${syrup}'`)).toBe(String(smDb.syrupDistKobo() + 500000))
  })

  await step('The order tabs show how many orders each holds (S08)', async () => {
    await admin.goto(`/supermarkets/orders?q=${encodeURIComponent(account)}`)
    await expect(admin.button('To deliver (2)', true)).toBeVisible()
    await expect(admin.button('Delivered, not paid (0)', true)).toBeVisible()
    await expect(admin.button('All (2)', true)).toBeVisible()
    await expectNoSideScroll(admin.page)
  })
})

test('an old edit of an order\'s lines never overwrites newer lines, and an order with no distributor asks for no distributor reason', async ({ admin }) => {
  const town = outletsDb.town('Rivers', unique('Linetown'))
  const [account, other] = [unique('E2E Line Account'), unique('E2E Return Account')]
  smDb.forget(account)
  smDb.forget(other)
  const order = smDb.seedOrder(account, smDb.shop(town, unique('E2E Line Shop')))
  const delivered = smDb.seedOrder(other, smDb.shop(town, unique('E2E Return Shop')), { delivered: true })
  await admin.as()
  await admin.goto(`/supermarkets/orders/${order}`)

  await step('Start editing the lines, then a colleague adds a line and the page refreshes (B02)', async () => {
    const change = await openPanel(admin.page, 'Change order')
    await change.getByLabel('Quantity').first().fill('3')
    sql(`begin;
      insert into public.sm_order_lines (order_id, line_no, variant_id, product_name, variant_label, ordering_unit, units_per_ordering_unit, sm_unit_price_kobo, dist_unit_price_kobo, qty_ordered)
        values ('${order}', 2, '${variants.oats}', 'Oats', 'TEST 1 kg', 'pack', 6, 900000, 750050, 1);
      update public.sm_orders set version = version + 1 where id = '${order}';
      commit;`)
    const date = await openPanel(admin.page, 'Set delivery date')
    await date.getByLabel('Delivery date').fill(new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos' }).format(new Date()))
    await admin.confirm('Set date', 'Yes, save')
    await expect(date.getByText('Nothing was changed.', { exact: false })).toBeVisible()
    await expect(change.getByText('This order changed after you started editing its lines.', { exact: false })).toBeVisible()
  })

  await step('Saving the old edit is refused and the colleague\'s line stays', async () => {
    const change = await openPanel(admin.page, 'Change order')
    await change.getByLabel('Reason (staff only)').fill('More syrup')
    await admin.confirm('Issue changed invoice', 'Yes, issue it')
    await expect(change.getByText('Nothing was changed.', { exact: false })).toBeVisible()
    expect(sql(`select string_agg(line_no || ':' || qty_ordered || ':' || removed, ',' order by line_no) from public.sm_order_lines where order_id = '${order}'`)).toBe('1:2:false,2:1:false')
    await change.getByRole('button', { name: 'Start again from the current lines' }).click()
    await expect(change.getByLabel('Quantity')).toHaveCount(2)
  })

  await step('A short delivery on an order with no distributor asks only the staff reason', async () => {
    const deliver = await openPanel(admin.page, 'Mark delivered')
    await deliver.getByLabel('Received by').fill('Store keeper')
    await deliver.getByLabel(/^Delivered: Premium Date Fruit Syrup/).fill('1')
    await deliver.getByLabel(/^Delivered: Oats/).fill('1')
    await expect(deliver.getByLabel('Reason the distributor sees')).toHaveCount(0)
    await deliver.getByLabel('Reason (staff only)').fill('One carton short')
    await admin.confirm('Mark delivered', 'Yes, delivered')
    await expect(admin.text('Marked delivered.')).toBeVisible()
  })

  await step('A return on an order with no distributor asks no distributor reason; the line and history read in words (18)', async () => {
    await admin.goto(`/supermarkets/orders/${delivered}`)
    const back = await openPanel(admin.page, 'Record return')
    await expect(back.getByLabel('Reason the distributor sees')).toHaveCount(0)
    await back.getByLabel('Reason (staff only)').fill('Damaged')
    await admin.confirm('Record return', 'Yes, record it')
    await expect(admin.text('Return recorded.')).toBeVisible()
    await expect(admin.main.getByText('Returned 1 × Premium Date Fruit Syrup, TEST 500 ml · Damaged', { exact: false })).toBeVisible()
    await expect(admin.main.getByText('Return: line', { exact: false })).toHaveCount(0)
    await expect(admin.main.locator('li.event strong', { hasText: 'Return recorded' }).first()).toBeVisible()
    await expectNoSideScroll(admin.page)
  })
})

test('a change of lines is refused when only the order header has refreshed to a newer version (USER-1)', async ({ admin }) => {
  const town = outletsDb.town('Rivers', unique('Headtown'))
  const account = unique('E2E Head Account')
  smDb.forget(account)
  const order = smDb.seedOrder(account, smDb.shop(town, unique('E2E Head Shop')))
  await admin.as()
  await admin.goto(`/supermarkets/orders/${order}`)
  const change = await openPanel(admin.page, 'Change order')
  await admin.page.route((url) => url.pathname.endsWith('/rest/v1/sm_orders') && url.search.includes('sm_order_lines'), () => undefined)
  sql(`begin;
    insert into public.sm_order_lines (order_id, line_no, variant_id, product_name, variant_label, ordering_unit, units_per_ordering_unit, sm_unit_price_kobo, dist_unit_price_kobo, qty_ordered)
      values ('${order}', 2, '${variants.oats}', 'Oats', 'TEST 1 kg', 'pack', 6, 900000, 750050, 1);
    update public.sm_orders set version = version + 1 where id = '${order}';
    commit;`)
  await refetch(admin.page)
  await change.getByLabel('Quantity').first().fill('3')
  await expect(change.getByText('This order changed after you started editing its lines.', { exact: false })).toBeVisible()
  await change.getByLabel('Reason (staff only)').fill('More syrup')
  await admin.confirm('Issue changed invoice', 'Yes, issue it')
  await expect(change.getByText('Nothing was changed.', { exact: false })).toBeVisible()
  expect(sql(`select string_agg(line_no || ':' || qty_ordered || ':' || removed, ',' order by line_no) from public.sm_order_lines where order_id = '${order}'`)).toBe('1:2:false,2:1:false')
  await admin.page.unrouteAll({ behavior: 'ignoreErrors' })
})

test('a further payment can be recorded after the invoice is settled, a changed method clears the tick, a refund clears its form, and a written-off order says why no copy is sent', async ({ admin }) => {
  const town = outletsDb.town('Rivers', unique('Paytown'))
  const [account, owing] = [unique('E2E Pay Account'), unique('E2E Off Account')]
  smDb.forget(account)
  smDb.forget(owing)
  const order = smDb.seedOrder(account, smDb.shop(town, unique('E2E Pay Shop')), { delivered: true, paid: true })
  const debt = smDb.seedOrder(owing, smDb.shop(town, unique('E2E Off Shop')), { delivered: true })
  sql(`update public.sm_invoices set pdf_status = 'ready', pdf_sha256 = repeat('a', 64), pdf_ready_at = now() where order_id = '${debt}'`)
  await admin.as()
  await admin.goto(`/supermarkets/orders/${order}`)

  await step('A changed method, reference, No reference or cheque number clears the tick (B14)', async () => {
    const pay = await openPanel(admin.page, 'Record a further payment')
    const bank = pay.getByLabel('I checked the bank and this money has arrived')
    await bank.check()
    await pay.getByLabel('Bank reference').fill('FT-CHANGED')
    await expect(bank).not.toBeChecked()
    await bank.check()
    await pay.getByLabel('No reference on the bank line').check()
    await expect(bank).not.toBeChecked()
    await pay.getByLabel('No reference on the bank line').uncheck()
    await bank.check()
    await pay.getByLabel('Cheque', { exact: true }).check()
    const cleared = pay.getByLabel('This cheque has cleared')
    await expect(cleared).not.toBeChecked()
    await cleared.check()
    await pay.getByLabel('Cheque number').fill('000123')
    await expect(cleared).not.toBeChecked()
  })

  await step('Record a separate payment on a settled order (B07)', async () => {
    const pay = await openPanel(admin.page, 'Record a further payment')
    await pay.getByLabel('Cash', { exact: true }).check()
    await pay.getByLabel('Amount', { exact: true }).fill('5000')
    await admin.confirm('Record payment', 'Yes, record it')
    await expect(admin.text('Payment recorded.')).toBeVisible()
    expect(sql(`select private.sm_received('${order}')`)).toBe('3300000')
  })

  await step('A refund confirmed after the order changed is refused as stale (B13)', async () => {
    const refund = await openPanel(admin.page, 'Refund credit')
    await refund.getByLabel('Amount', { exact: true }).fill('3000')
    await refund.getByLabel('Reason (staff only)').fill('Paid twice')
    await refund.getByLabel('I have sent this money back').check()
    await refund.getByRole('button', { name: 'Record refund' }).click()
    sql(`update public.sm_orders set version = version + 1 where id = '${order}'`)
    await refetch(admin.page)
    await refund.getByRole('button', { name: 'Yes, record it' }).click()
    await expect(refund.getByText('Nothing was changed.', { exact: false })).toBeVisible()
    expect(sql(`select count(*) from public.sm_refunds where order_id = '${order}'`)).toBe('0')
  })

  await step('After a partial refund the form is cleared, so it cannot be recorded twice (B13)', async () => {
    const refund = await openPanel(admin.page, 'Refund credit')
    await refund.getByLabel('Amount', { exact: true }).fill('3000')
    await refund.getByLabel('Reason (staff only)').fill('Paid twice')
    await refund.getByLabel('I have sent this money back').check()
    await admin.confirm('Record refund', 'Yes, record it')
    await expect(admin.text('Refund recorded.')).toBeVisible()
    const again = await openPanel(admin.page, 'Refund credit')
    await expect(again.getByLabel('Amount', { exact: true })).toHaveValue('')
    await expect(again.getByLabel('I have sent this money back')).not.toBeChecked()
    expect(sql(`select count(*) from public.sm_refunds where order_id = '${order}'`)).toBe('1')
  })

  await step('A written-off order says no copy can be sent (#46 QA-5)', async () => {
    await admin.goto(`/supermarkets/orders/${debt}`)
    const off = await openPanel(admin.page, 'Write off debt')
    await off.getByLabel('Reason (staff only)').fill('Shop closed down')
    await admin.confirm('Write off debt', 'Yes, write it off')
    await expect(admin.text('Debt written off.')).toBeVisible()
    await expect(admin.text('This order\'s debt is written off, so no invoice copy can be sent. Undo the write-off to send one.')).toBeVisible()
    await expect(admin.button('Download PDF')).toHaveCount(0)
  })
})

test('staff record a payout to a different account than the saved one, and the phone evidence is the one shown when they confirmed', async ({ admin }) => {
  const who = await people.distributor()
  smDb.trust(who.distributorId)
  sql(`insert into public.payout_accounts (distributor_id, bank_name, account_name, account_number, changed_at, version) values ('${who.distributorId}', 'Zenith', 'Ada Foods', '1112223334', now(), 1)`)
  const town = outletsDb.town('Rivers', unique('Paidtown'))
  const account = unique('E2E Paid Account')
  smDb.forget(account)
  smDb.seedOrder(account, smDb.shop(town, unique('E2E Paid Shop')), { distributor: who.distributorId, delivered: true, paid: true })
  const trusted = sql(`select trusted_phone from public.distributors where id = '${who.distributorId}'`)
  await admin.as()
  await admin.goto(`/supermarkets/payouts/${who.distributorId}`)

  await step('Say a different account was paid and type it (B08)', async () => {
    await admin.field('I paid a different account', true).click()
    await expect(admin.field(/^I paid a different account from the one saved/)).toBeChecked()
    await admin.field('Bank', true).fill('GTBank')
    await admin.field('Account name', true).fill('Ada Foods Ltd')
    await admin.field('Account number', true).fill('0123456789')
  })

  await step('Clearing the number after the confirmation opens does not change what is recorded (B15)', async () => {
    await admin.field('Number you called').fill(trusted)
    await admin.field(/^I phoned/).check()
    await admin.button('Record payout of ₦8,000.00').click()
    await expect(admin.text(`You phoned ${trusted} and confirmed the account.`, false)).toBeVisible()
    await expect(admin.text('to GTBank ••••6789', false)).toBeVisible()
    await admin.field('Number you called').fill('')
    await admin.button('Yes, record it').click()
    await expect(admin.text('Payout recorded.', false)).toBeVisible()
    expect(sql(`select phone_number_called || ' ' || (account_snapshot ->> 'account_number') || ' ' || (account_snapshot ->> 'bank_name') from public.distributor_payouts where distributor_id = '${who.distributorId}'`)).toBe(`${trusted} 0123456789 GTBank`)
    await expectNoSideScroll(admin.page)
  })
})

test('restoring shares gives back only the orders the confirmation showed, each with the part staff typed', async ({ admin }) => {
  const who = await people.distributor()
  const town = outletsDb.town('Rivers', unique('Givetown'))
  const account = unique('E2E Give Account')
  smDb.forget(account)
  const shop = smDb.shop(town, unique('E2E Give Shop'))
  smDb.seedOrder(account, shop, { distributor: who.distributorId, delivered: true })
  await admin.as()

  await step('Close and reopen the distributor; an order was entered meanwhile', async () => {
    await admin.goto(`/distributors/${who.distributorId}`)
    await admin.field('Message to distributor (they will see this)').fill('Your account is closed')
    await admin.field('Reason (admin only)').fill('Asked to close')
    await admin.button('Close account').click()
    await admin.button('Yes, close account').click()
    await expect(admin.page.getByRole('heading', { name: 'Reopen account' })).toBeVisible()
    smDb.seedOrder(account, shop, { existing: true })
    await admin.confirm('Reopen account', 'Yes, reopen account')
    await expect(admin.page.getByRole('heading', { name: 'Close account' })).toBeVisible()
  })

  await step('The part has no default and must be typed (B05)', async () => {
    const restore = admin.main.locator('.credit', { hasText: 'Shares forfeited when this account closed' })
    const part = restore.getByLabel(/^Their part of delivery: /)
    await expect(part).toHaveValue('')
    await restore.getByLabel('Reason', { exact: true }).fill('Closed by mistake')
    await restore.getByRole('button', { name: 'Restore shares' }).click()
    await expect(restore.getByText('Enter their part in naira, for example 5000, or 0.')).toBeVisible()
    await part.fill('0')
  })

  await step('An order added after the confirmation opened is refused, then the shown list is restored', async () => {
    const restore = admin.main.locator('.credit', { hasText: 'Shares forfeited when this account closed' })
    await restore.getByRole('button', { name: 'Restore shares' }).click()
    const late = smDb.seedOrder(account, shop, { existing: true })
    const closedAt = sql(`select at from public.sm_events where distributor_id = '${who.distributorId}' and type = 'shares_forfeited' order by id desc limit 1`)
    sql(`begin; set local session_replication_role = replica; update public.sm_orders set created_at = '${closedAt}'::timestamptz where id = '${late}'; commit;`)
    await restore.getByRole('button', { name: 'Yes, restore' }).click()
    await expect(restore.getByText('The orders to give back changed while you were deciding.', { exact: false })).toBeVisible()
    expect(sql(`select count(*) from public.sm_orders o join public.sm_accounts a on a.id = o.account_id where a.name = '${account}' and o.distributor_id = '${who.distributorId}'`)).toBe('1')
    await expect(restore.getByLabel(/^Their part of delivery: /)).toHaveCount(2)
    for (const field of await restore.getByLabel(/^Their part of delivery: /).all()) await field.fill('0')
    await admin.confirm('Restore shares', 'Yes, restore')
    await expect(admin.text('Shares restored.')).toBeVisible()
    expect(sql(`select count(*) from public.sm_orders o join public.sm_accounts a on a.id = o.account_id where a.name = '${account}' and o.distributor_id = '${who.distributorId}'`)).toBe('3')
  })
})

test('the account page asks for no orders of a branch with no distributor, and adding a branch hides existing branches and comes back from a new outlet', async ({ admin }) => {
  const town = outletsDb.town('Rivers', unique('Branchtown'))
  const account = unique('E2E Branch Account')
  smDb.forget(account)
  const branchName = unique('E2E Already Branch')
  smDb.seedOrder(account, smDb.shop(town, branchName))
  const freeName = unique('E2E Free Shop')
  const free = smDb.shop(town, freeName)
  sql(`update public.sm_accounts set billing_mode = 'head_office' where name = '${account}'`)
  const id = accountId(account)
  const empty: string[] = []
  admin.page.on('request', (request) => { if (request.url().includes('distributor_id=eq.&') || request.url().endsWith('distributor_id=eq.')) empty.push(request.url()) })
  await admin.as()

  await step('A branch with no distributor sends no request for an empty distributor (5)', async () => {
    await admin.goto(`/supermarkets/accounts/${id}`)
    await expect(admin.main.getByText('Earns on orders: None', { exact: false })).toBeVisible()
    expect(empty).toEqual([])
  })

  await step('The shop picker leaves out shops that are already branches (13)', async () => {
    await admin.main.locator('summary', { hasText: '+ Add branch' }).click()
    await admin.field('Pick a shop already in Outlets').fill(branchName)
    await expect(admin.field('Shop', true).locator('option').first()).toHaveText('No shop matches')
    await expect(admin.main.getByRole('link', { name: 'Create a new outlet' })).toHaveAttribute('href', `/outlets/new?account=${id}`)
  })

  await step('From the outlet page staff come back to the account with the shop chosen, and the panel closes once added', async () => {
    await admin.goto(`/outlets/${free}?account=${id}`)
    await admin.page.getByRole('link', { name: '← Back to the supermarket account to add this shop as a branch' }).click()
    await expect(admin.title).toHaveText(account)
    await expect(admin.field('Shop', true)).toHaveValue(free)
    await admin.button('Add branch', true).click()
    await expect(admin.text('Branch added.')).toBeVisible()
    await expect(admin.main.getByRole('link', { name: freeName })).toBeVisible()
    await expect(admin.field('Pick a shop already in Outlets')).toBeHidden()
    expect(empty).toEqual([])
  })
})

test('a partial undo of a kept-money void shows staff "Voided: they kept part of it" and the distributor the part still settled', async ({ admin, otherPortal }) => {
  const who = await people.distributor()
  smDb.trust(who.distributorId)
  const town = outletsDb.town('Rivers', unique('Parttown'))
  const account = unique('E2E Part Account')
  smDb.forget(account)
  const shop = smDb.shop(town, unique('E2E Part Shop'))
  const first = smDb.seedOrder(account, shop, { distributor: who.distributorId, delivered: true, paid: true })
  const second = smDb.seedOrder(account, shop, { distributor: who.distributorId, delivered: true, paid: true, existing: true })
  const payout = sql(`begin;
    insert into public.distributor_payouts (distributor_id, idempotency_key, request_hash, paid_on, method, reference, account_snapshot, phone_number_called, phone_confirmed, total_kobo, recorded_by, recorded_at)
      values ('${who.distributorId}', gen_random_uuid(), 'seed', (now() at time zone 'Africa/Lagos')::date, 'transfer', 'SEED-TWO', '{"bank_name": "GTBank", "account_name": "Ada Foods", "account_number": "0123456789"}', '08031234567', true, 1600000, (select user_id from public.admins limit 1), now());
    insert into public.payout_lines (payout_id, order_id, amount_kobo) select id, unnest(array['${first}', '${second}']::uuid[]), 800000 from public.distributor_payouts where distributor_id = '${who.distributorId}' and reference = 'SEED-TWO';
    commit;
    select id from public.distributor_payouts where distributor_id = '${who.distributorId}' and reference = 'SEED-TWO';`).split('\n').at(-1) ?? ''
  await admin.as()

  await step('Void the payout as kept money', async () => {
    await admin.goto(`/supermarkets/payouts/${who.distributorId}`)
    const drop = await openPanel(admin.page, 'Void')
    await drop.getByLabel('Ada Foods got this money; the record was wrong').check()
    await drop.getByLabel('Reason (the distributor sees this)').fill('Recorded twice')
    await admin.confirm('Void payout', 'Yes, void it')
    await expect(admin.text('Payout voided.')).toBeVisible()
    expect(sql(`select count(*) from public.sm_adjustment_settlements where payout_id = '${payout}' and undone_at is null`)).toBe('2')
  })

  await step('Undo the settlement on one of the two orders', async () => {
    await admin.goto(`/supermarkets/orders/${first}`)
    const undo = await openPanel(admin.page, 'Undo settlement of ₦8,000.00')
    await undo.getByLabel('Reason (staff only)').fill('They returned this part')
    await admin.confirm('Undo settlement', 'Yes, undo it')
    await expect(admin.text('Settlement undone.')).toBeVisible()
  })

  await step('Staff see "Voided: they kept part of it"', async () => {
    await admin.goto(`/supermarkets/payouts/${who.distributorId}`)
    const row = admin.main.locator('li.credit', { hasText: 'Recorded twice' })
    await expect(row.getByText('Voided: they kept part of it', { exact: true })).toBeVisible()
    await expect(row.getByText('some shares are still settled outside the site, the rest are due again', { exact: false })).toBeVisible()
    await expectNoSideScroll(admin.page)
  })

  await step('The distributor sees the voided payout with the part still settled', async () => {
    await otherPortal.signIn.as(who)
    await otherPortal.goto('/supermarkets/payouts')
    const card = otherPortal.page.locator('li.card', { hasText: 'Reason: Recorded twice' })
    await expect(card.getByText('₦8,000.00 of this is still settled outside the site (listed above), so only the rest is shown again under My supermarkets.')).toBeVisible()
  })
})

test('Mark delivered tells staff when the lines change while it is open, and confirming records every line or is refused visibly', async ({ admin }) => {
  const town = outletsDb.town('Rivers', unique('Deliverytown'))
  const account = unique('E2E Deliver Account')
  smDb.forget(account)
  const order = smDb.seedOrder(account, smDb.shop(town, unique('E2E Deliver Shop')))
  const delivered = (): string => sql(`select o.status || ' ' || string_agg(l.line_no || ':' || coalesce(l.qty_delivered::text, 'none'), ',' order by l.line_no) from public.sm_orders o join public.sm_order_lines l on l.order_id = o.id where o.id = '${order}' group by o.status`)
  await admin.as()
  await admin.goto(`/supermarkets/orders/${order}`)

  await step('A change before the panel is opened is simply shown, with no "changed" message', async () => {
    sql(`begin; update public.sm_order_lines set qty_ordered = 3 where order_id = '${order}' and line_no = 1; update public.sm_orders set version = version + 1 where id = '${order}'; commit;`)
    await refetch(admin.page)
    await expect(admin.main.getByText('ordered 3', { exact: false })).toBeVisible()
  })

  const deliver = await openPanel(admin.page, 'Mark delivered')
  const changed = deliver.getByText('The order changed. Check the lines below.', { exact: false })
  const again = deliver.getByRole('alert').filter({ hasText: 'The order changed. Check the lines and confirm again.' })
  await expect(deliver.getByLabel(/^Delivered: Premium Date Fruit Syrup/)).toHaveValue('3')
  await expect(changed).toHaveCount(0)
  await deliver.getByLabel('Received by').fill('Store keeper')

  await step('A colleague adds a line after the panel opened: the panel says so and shows the line with the quantity ordered', async () => {
    sql(`begin;
      insert into public.sm_order_lines (order_id, line_no, variant_id, product_name, variant_label, ordering_unit, units_per_ordering_unit, sm_unit_price_kobo, dist_unit_price_kobo, qty_ordered)
        values ('${order}', 2, '${variants.oats}', 'Oats', 'TEST 1 kg', 'pack', 6, 900000, 750050, 1);
      update public.sm_orders set version = version + 1 where id = '${order}';
      commit;`)
    await refetch(admin.page)
    await expect(changed).toBeVisible()
    await expect(deliver.getByLabel(/^Delivered: Oats/)).toHaveValue('1')
    await expectNoSideScroll(admin.page)
  })

  await step('Opening the confirm step keeps the message, beside the Yes button', async () => {
    await deliver.getByRole('button', { name: 'Mark delivered', exact: true }).last().click()
    await expect(changed).toBeVisible()
    await expect(again).toBeVisible()
  })

  await step('The lines change again while the confirm step is open: Yes saves nothing, the confirm stays open and its message is in view', async () => {
    sql(`begin; update public.sm_order_lines set qty_ordered = 2 where order_id = '${order}' and line_no = 2; update public.sm_orders set version = version + 1 where id = '${order}'; commit;`)
    await refetch(admin.page)
    await expect(deliver.getByLabel(/^Delivered: Oats/)).toHaveValue('2')
    await admin.page.evaluate(() => { window.scrollTo(0, 0) })
    await deliver.getByRole('button', { name: 'Yes, delivered' }).click()
    await expect(again).toBeInViewport()
    await expect(deliver.getByRole('button', { name: 'Yes, delivered' })).toBeVisible()
    expect(delivered()).toBe('invoiced 1:none,2:none')
  })

  await step('A change the screen has not loaded yet: the server refuses the stale confirm and says so', async () => {
    sql(`update public.sm_orders set version = version + 1 where id = '${order}'`)
    await deliver.getByRole('button', { name: 'Yes, delivered' }).click()
    await expect(deliver.getByText('Nothing was changed.', { exact: false })).toBeVisible()
    expect(delivered()).toBe('invoiced 1:none,2:none')
  })

  await step('Confirming again records every line and clears the message', async () => {
    await admin.confirm('Mark delivered', 'Yes, delivered')
    await expect(admin.text('Marked delivered.')).toBeVisible()
    expect(delivered()).toBe('delivered 1:3,2:2')
  })
})

test('Mark delivered refuses a Yes, with its message in view, when the lines changed and changed back while the confirm step was open', async ({ admin }) => {
  const town = outletsDb.town('Rivers', unique('Backtown'))
  const account = unique('E2E Back Account')
  smDb.forget(account)
  const order = smDb.seedOrder(account, smDb.shop(town, unique('E2E Back Shop')))
  const delivered = (): string => sql(`select o.status || ' ' || string_agg(l.line_no || ':' || coalesce(l.qty_delivered::text, 'none'), ',' order by l.line_no) from public.sm_orders o join public.sm_order_lines l on l.order_id = o.id where o.id = '${order}' group by o.status`)
  await admin.as()
  await admin.goto(`/supermarkets/orders/${order}`)
  const deliver = await openPanel(admin.page, 'Mark delivered')
  const again = deliver.getByRole('alert').filter({ hasText: 'The order changed. Check the lines and confirm again.' })
  await deliver.getByLabel('Received by').fill('Store keeper')

  await step('A line is added and the confirm step opened, then the line is removed again', async () => {
    sql(`begin;
      insert into public.sm_order_lines (order_id, line_no, variant_id, product_name, variant_label, ordering_unit, units_per_ordering_unit, sm_unit_price_kobo, dist_unit_price_kobo, qty_ordered)
        values ('${order}', 2, '${variants.oats}', 'Oats', 'TEST 1 kg', 'pack', 6, 900000, 750050, 1);
      update public.sm_orders set version = version + 1 where id = '${order}';
      commit;`)
    await refetch(admin.page)
    await expect(deliver.getByLabel(/^Delivered: Oats/)).toHaveValue('1')
    await deliver.getByRole('button', { name: 'Mark delivered', exact: true }).last().click()
    await expect(again).toBeVisible()
    sql(`begin; update public.sm_order_lines set removed = true where order_id = '${order}' and line_no = 2; update public.sm_orders set version = version + 1 where id = '${order}'; commit;`)
    await refetch(admin.page)
    await expect(deliver.getByLabel(/^Delivered: Oats/)).toHaveCount(0)
    await expect(admin.button('Refresh order details', true)).toHaveCount(0)
  })

  await step('Yes is refused and its message is in view; a second Yes records the delivery', async () => {
    await admin.page.evaluate(() => { window.scrollTo(0, 0) })
    await deliver.getByRole('button', { name: 'Yes, delivered' }).click()
    await expect(again).toBeInViewport()
    expect(delivered()).toBe('invoiced 1:none,2:none')
    await deliver.getByRole('button', { name: 'Yes, delivered' }).click()
    await expect(admin.text('Marked delivered.')).toBeVisible()
    expect(delivered()).toBe('delivered 1:2,2:none')
  })
})
