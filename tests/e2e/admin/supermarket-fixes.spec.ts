import { randomUUID } from 'node:crypto'
import type { Locator, Page } from '@playwright/test'
import { sql } from '../../auth/local'
import { expect, test } from '../framework/fixtures'
import { outletsDb } from '../framework/outlets'
import { people } from '../framework/people'
import { step } from '../framework/step'
import { smDb } from '../framework/supermarkets'
import { saveOutletPage } from '../pages/admin/billing'

const unique = (words: string): string => `${words} ${randomUUID().slice(0, 8)}`
const openPanel = async (page: Page, name: string): Promise<Locator> => {
  const found = page.locator('main section.sm-action-panel', { has: page.locator(':scope > h3, :scope > .panel-head > h3', { hasText: new RegExp(`^(Next step: )?${name}$`) }) })
  await expect(async () => {
    await expect(found).toHaveCount(1)
    if (await found.isHidden()) await page.locator(`main button[aria-controls="${await found.getAttribute('id') ?? ''}"]`).click({ timeout: 2000 })
    await expect(found.locator('.form').first()).toBeVisible({ timeout: 2000 })
  }).toPass({ timeout: 20_000 })
  return found
}
const received = (orderId: string): string => sql(`select private.sm_received(o.id) from public.sm_orders o where o.id = '${orderId}'`)

test('staff write off a delivered debt and undo it, and cancel a prepaid order with its refund', async ({ admin }) => {
  const town = outletsDb.town('Rivers', unique('Fixtown'))
  const [owing, prepaid] = [unique('E2E Owing'), unique('E2E Prepaid')]
  smDb.forget(owing)
  smDb.forget(prepaid)
  const debt = smDb.seedOrder(owing, smDb.shop(town, unique('E2E Owing Shop')), { delivered: true })
  const paid = smDb.seedOrder(prepaid, smDb.shop(town, unique('E2E Prepaid Shop')), { paid: true })
  await admin.as()

  await step('Write off a delivered debt', async () => {
    await admin.goto(`/supermarkets/orders/${debt}`)
    const off = await openPanel(admin.page, 'Write off debt')
    await off.getByLabel('Reason (staff only)').fill('Shop closed down')
    await admin.confirm('Write off debt', 'Yes, write it off')
    await expect(admin.text('Debt written off.')).toBeVisible()
    expect(smDb.figures(debt)).toContain('written_off')
  })

  await step('Undo the write-off when the money arrives', async () => {
    const undo = await openPanel(admin.page, 'Undo write-off')
    await undo.getByLabel('Reason (staff only)').fill('They paid after all')
    await admin.confirm('Undo write-off', 'Yes, undo')
    await expect(admin.text('Write-off undone.')).toBeVisible()
    expect(smDb.figures(debt)).toContain('unpaid')
  })

  await step('Cancel a prepaid order and record its refund', async () => {
    await admin.goto(`/supermarkets/orders/${paid}`)
    const cancel = await openPanel(admin.page, 'Cancel')
    await expect(cancel.getByText('₦28,000.00 received will be refunded.')).toBeVisible()
    await cancel.getByLabel('Reason (staff only)').fill('Ordered by mistake')
    await cancel.getByLabel('I have sent this money back').check()
    await admin.confirm('Cancel order', 'Yes, cancel it')
    await expect(admin.text('Order cancelled.')).toBeVisible()
    expect(sql(`select status from public.sm_orders where id = '${paid}'`)).toBe('cancelled')
    expect(received(paid)).toBe('0')
  })
})

test('staff record a payout, correct it to take off a share sent by mistake, and trust a new phone', async ({ admin }) => {
  const who = await people.distributor()
  smDb.trust(who.distributorId)
  const town = outletsDb.town('Rivers', unique('Paytown'))
  const account = unique('E2E Payout Account')
  smDb.forget(account)
  const shop = smDb.shop(town, unique('E2E Payout Shop'))
  const first = smDb.seedOrder(account, shop, { distributor: who.distributorId, delivered: true, paid: true })
  const second = smDb.seedOrder(account, shop, { distributor: who.distributorId, delivered: true, paid: true, existing: true })
  const secondInvoice = sql(`select invoice_number from public.sm_orders where id = '${second}'`)
  const trusted = sql(`select trusted_phone from public.distributors where id = '${who.distributorId}'`)
  await admin.as()

  await step('Record a payout of both shares to the account typed by staff', async () => {
    await admin.goto(`/supermarkets/payouts/${who.distributorId}`)
    await admin.field('Bank', true).fill('GTBank')
    await admin.field('Account name', true).fill('Ada Foods')
    await admin.field('Account number', true).fill('0123456789')
    await admin.field('Number you called').fill(trusted)
    await admin.field(/^I phoned .* and confirmed this account$/).check()
    await admin.confirm('Record payout of ₦16,000.00', 'Yes, record it')
    await expect(admin.text('Payout recorded. We\'ve emailed the distributor.')).toBeVisible()
    expect(smDb.payouts(who.distributorId)).toBe('1600000')
  })

  await step('A blank amount blocks the correction; 0 takes the share off', async () => {
    const fix = await openPanel(admin.page, 'Correct')
    await fix.getByLabel(`${secondInvoice} amount`).fill('')
    await expect(fix.getByText('Check this: enter an amount in naira, for example 20000, or 0 to take this share off.')).toBeVisible()
    await fix.getByLabel(`${secondInvoice} amount`).fill('0')
    await fix.getByLabel('Reason').fill('Only one share was sent')
    await fix.getByRole('button', { name: 'Correct payout' }).click()
    await expect(fix.getByText(`New total ₦8,000.00. Taken off: ${secondInvoice} (due again).`, { exact: false })).toBeVisible()
    await fix.getByRole('button', { name: 'Yes, correct it' }).click()
    await expect(admin.text('Payout corrected.')).toBeVisible()
    expect(smDb.payouts(who.distributorId)).toBe('800000')
    expect(smDb.shareStatus(first)).toBe('paid_out')
    expect(smDb.shareStatus(second)).toBe('due')
  })

  await step('Trust a new phone checked in person', async () => {
    const phone = `0803${String(Math.floor(1000000 + Math.random() * 8999999))}`
    const trust = await openPanel(admin.page, 'Trust new number')
    await trust.getByLabel('Number', { exact: true }).fill(phone)
    await trust.getByLabel('How it was checked').selectOption('in_person')
    await trust.getByLabel('Reason').fill('Came to the office')
    await admin.confirm('Trust this number', 'Yes, trust it')
    await expect(admin.text('Number trusted. We\'ve emailed them.')).toBeVisible()
    expect(sql(`select trusted_phone from public.distributors where id = '${who.distributorId}'`)).toBe(phone)
  })
})

test('closing a distributor shows the shares it forfeits, and after reopening staff restore them', async ({ admin }) => {
  const who = await people.distributor()
  const town = outletsDb.town('Rivers', unique('Closetown'))
  const account = unique('E2E Close Account')
  smDb.forget(account)
  const order = smDb.seedOrder(account, smDb.shop(town, unique('E2E Close Shop')), { distributor: who.distributorId, delivered: true })
  await admin.as()

  await step('Close the account; the confirmation names the forfeited share', async () => {
    await admin.goto(`/distributors/${who.distributorId}`)
    await admin.field('Message to distributor (they will see this)').fill('Your account is closed')
    await admin.field('Reason (admin only)').fill('Asked to close')
    await admin.button('Close account').click()
    await expect(admin.text('Closing forfeits 1 unpaid supermarket share, ₦8,000.00.', false)).toBeVisible()
    await admin.button('Yes, close account').click()
    await expect(admin.page.getByRole('heading', { name: 'Reopen account' })).toBeVisible()
    expect(smDb.shareStatus(order)).toBe('forfeited')
  })

  await step('Reopen the account and restore the forfeited share', async () => {
    await admin.confirm('Reopen account', 'Yes, reopen account')
    await expect(admin.page.getByRole('heading', { name: 'Close account' })).toBeVisible()
    const restore = admin.main.locator('.restore-close', { hasText: 'Account closed' })
    await restore.getByLabel('Reason', { exact: true }).fill('Closed by mistake')
    const yes = restore.getByRole('button', { name: 'Yes, restore' })
    await expect(async () => {
      if (await yes.count() === 0) await restore.getByRole('button', { name: 'Restore shares' }).click()
      await expect(yes).toBeVisible({ timeout: 2000 })
    }).toPass({ timeout: 20_000 })
    await yes.click()
    await expect(admin.text('Shares restored.')).toBeVisible()
    expect(smDb.shareStatus(order)).toBe('pending')
  })
})

const lagosDay = (offset: number): string => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos' }).format(new Date(Date.now() + offset * 86_400_000))

test('staff set and correct a delivery date, change an order, apply held credit to the next order, and confirm a duplicate account', async ({ admin }) => {
  const town = outletsDb.town('Rivers', unique('Changetown'))
  const [first, second] = [unique('E2E Change'), unique('E2E Credit')]
  smDb.forget(first)
  smDb.forget(second)
  const order = smDb.seedOrder(first, smDb.shop(town, unique('E2E Change Shop')), {})
  const creditShop = smDb.shop(town, unique('E2E Credit Shop'))
  const held = smDb.seedOrder(second, creditShop, { paid: true })
  sql(`insert into public.sm_payments (order_id, method, received_on, amount_kobo, bank_checked, by, at) values ('${held}', 'cash', (now() at time zone 'Africa/Lagos')::date, 1000000, true, (select user_id from public.admins limit 1), now())`)
  const next = smDb.seedOrder(second, creditShop, { existing: true })
  await admin.as()

  await step('Set a delivery date, then correct it with a reason', async () => {
    await admin.goto(`/supermarkets/orders/${order}`)
    const set = await openPanel(admin.page, 'Set delivery date')
    await set.getByLabel('Delivery date').fill(lagosDay(1))
    await admin.confirm('Set date', 'Yes, save')
    await expect(admin.text('Delivery date saved.')).toBeVisible()
    const fix = await openPanel(admin.page, 'Correct date')
    await fix.getByLabel('Delivery date').fill(lagosDay(2))
    await fix.getByLabel('Reason (staff only)').fill('Shop asked for a later day')
    await admin.confirm('Correct date', 'Yes, save')
    await expect(admin.text('Delivery date saved.')).toBeVisible()
    expect(sql(`select delivery_date::text from public.sm_orders where id = '${order}'`)).toBe(lagosDay(2))
  })

  await step('A blank delivery charge is refused, not saved as ₦0', async () => {
    const charge = await openPanel(admin.page, 'Change delivery charge')
    await charge.getByLabel('Delivery charge (₦)').fill('')
    await expect(charge.getByText('Enter an amount in naira, or 0.')).toBeVisible()
    await charge.getByRole('button', { name: 'Change delivery charge' }).click()
    await expect(charge.getByRole('button', { name: 'Yes, change it' })).toHaveCount(0)
  })

  await step('Change the order before any money is recorded', async () => {
    const change = await openPanel(admin.page, 'Change order')
    await change.getByLabel('Quantity').fill('3')
    await change.getByLabel('Reason (staff only)').fill('Shop wants one more carton')
    await admin.confirm('Issue changed invoice', 'Yes, issue it')
    await expect(admin.text('Order changed and new invoice issued.')).toBeVisible()
    expect(sql(`select private.sm_total('${order}')`)).toBe('4200000')
  })

  await step('Apply the credit held on one order to the next order of the same account', async () => {
    await admin.goto(`/supermarkets/orders/${held}`)
    const apply = await openPanel(admin.page, 'Apply credit to another order')
    await apply.getByLabel('Order').selectOption(next)
    await apply.getByLabel('Amount').fill('10000')
    await apply.getByLabel('Reason (staff only)').fill('Overpaid last time')
    await admin.confirm('Apply credit', 'Yes, apply it')
    await expect(admin.text('Credit applied.')).toBeVisible()
    expect(sql(`select private.sm_received('${next}')`)).toBe('1000000')
  })

  await step('A second account with the same name asks first, then saves when staff confirm', async () => {
    await admin.goto(`/outlets/${smDb.shop(town, unique('E2E Same Name Shop'))}`)
    await admin.field('This shop buys from Charis').check()
    await admin.field('It is a new supermarket and pays its own invoices').check()
    await admin.field('Name on invoices').fill(second)
    await admin.field('Billing contact').fill('Mrs Eze')
    await admin.field('Billing phone').fill(`081${String(Math.floor(10000000 + Math.random() * 89999999))}`)
    await saveOutletPage(admin)
    await expect(admin.text('Another account has the same name or phone', false)).toBeVisible()
    await admin.button('It is a different business: save').click()
    await expect(admin.text('Saved. This shop now buys from Charis.')).toBeVisible()
    expect(sql(`select count(*) from public.sm_accounts where name = '${second}'`)).toBe('2')
  })
})
