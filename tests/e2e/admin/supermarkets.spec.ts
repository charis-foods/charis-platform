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
const panel = (page: Page, name: string): Locator => page.locator('main details', { has: page.locator('summary', { hasText: new RegExp(`^(Next step: )?${name}$`) }) })
const openPanel = async (page: Page, name: string): Promise<Locator> => {
  const found = panel(page, name)
  await expect(found).toHaveCount(1)
  await page.waitForLoadState('networkidle')
  if (await found.getAttribute('open') === null) await found.locator('summary').click()
  await expect(found).toHaveAttribute('open', '')
  return found
}
const today = (): string => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos' }).format(new Date())

test('a supermarket order goes from entry to a paid-out share, a return comes off the next payout, and the distributor sees it', async ({ admin, otherPortal }) => {
  const [account, shopName, townName] = [unique('E2E Supermarket'), unique('E2E Branch'), unique('Smtown')]
  smDb.setPrices()
  const town = outletsDb.town('Rivers', townName)
  smDb.forget(account)
  const shop = smDb.shop(town, shopName)
  const who = await people.distributor()
  smDb.trust(who.distributorId)
  const trusted = sql(`select trusted_phone from public.distributors where id = '${who.distributorId}'`)
  await admin.as()

  await step('Create a head-office account', async () => {
    await admin.goto('/supermarkets/accounts/new')
    await admin.field('Business name').fill(account)
    await admin.field('Head office pays for all its branches').check()
    await admin.field('Billing contact').fill('Mr Obi')
    await admin.field('Phone', true).fill(`080${String(Math.floor(10000000 + Math.random() * 89999999))}`)
    await admin.field('Billing address').fill('5 Trans Amadi')
    await admin.field('State').selectOption('Rivers')
    await admin.button('Save and add branches').click()
    await expect(admin.title).toHaveText(account)
    await expect(admin.text(/^Reference CHR-S-\d{5}$/)).toBeVisible()
  })

  await step('Add the shop as a branch that earns for the distributor', async () => {
    await admin.text('+ Add branch', true).click()
    await admin.field('Pick a shop already in Outlets').fill(shopName)
    await admin.field('Shop', true).selectOption(shop)
    await admin.field('Earns on orders').first().selectOption(who.distributorId)
    await admin.button('Add branch', true).click()
    await expect(admin.text('Branch added.')).toBeVisible()
    await expect(admin.main.getByRole('link', { name: shopName })).toBeVisible()
  })

  const accountId = sql(`select id from public.sm_accounts where name = '${account}'`)
  await step('Enter an order with a delivery charge and the distributor\'s part', async () => {
    await admin.goto('/supermarkets/orders/new')
    await admin.field('Account', true).selectOption(accountId)
    await admin.field('Branch', true).selectOption(shop)
    await admin.field('Product and size').selectOption(variants.syrup)
    await admin.field('Quantity').fill('10')
    await admin.field('Delivery charge (Charis\'s cost, not on the invoice)').fill('6000')
    await admin.field('Distributor carries').fill('3000')
    await expect(admin.main.getByText('₦140,000.00').first()).toBeVisible()
    await expect(admin.main.getByText('₦37,000.00').first()).toBeVisible()
    await admin.confirm('Save and issue invoice', 'Yes, issue the invoice')
    await expect(admin.page).toHaveURL(/\/supermarkets\/orders\/[0-9a-f-]{36}$/)
  })
  const order = smDb.order(account)
  expect(smDb.figures(order)).toBe('(14000000,3700000,unpaid,pending,0)')

  await step('Set the date and deliver two cartons short', async () => {
    await openPanel(admin.page, 'Set delivery date')
    await admin.field('Delivery date').fill(today())
    await admin.confirm('Set date', 'Yes, save')
    await expect(admin.text('Delivery date saved.')).toBeVisible()
    const deliver = await openPanel(admin.page, 'Mark delivered')
    await deliver.getByLabel('Received by').fill('Store keeper')
    await deliver.getByLabel(/^Delivered: Premium Date Fruit Syrup/).fill('8')
    await expect(deliver.getByText('The invoice will change from ₦140,000.00 to ₦112,000.00.')).toBeVisible()
    await deliver.getByLabel('Reason (staff only)').fill('Two cartons short on the van')
    await deliver.getByLabel('Reason the distributor sees').fill('Two cartons short')
    await admin.confirm('Mark delivered', 'Yes, delivered')
    await expect(admin.text('Marked delivered.')).toBeVisible()
  })
  expect(smDb.figures(order)).toBe('(11200000,2900000,unpaid,pending,0)')

  await step('A part-payment leaves the share pending; the rest makes it due', async () => {
    const pay = await openPanel(admin.page, 'Record payment')
    await pay.getByLabel('Amount', { exact: true }).fill('50000')
    await pay.getByLabel('Bank reference').fill(unique('FT-E2E'))
    await pay.getByLabel('I checked the bank and this money has arrived').check()
    await pay.getByRole('button', { name: 'Record payment', exact: true }).click()
    await pay.getByRole('button', { name: 'Yes, record it', exact: true }).click()
    await expect(admin.text('Payment recorded.')).toBeVisible()
    expect(smDb.figures(order)).toBe('(11200000,2900000,part_paid,pending,0)')
    await pay.getByLabel('Amount', { exact: true }).fill('62000')
    await pay.getByLabel('Bank reference').fill(unique('FT-E2E'))
    await pay.getByLabel('I checked the bank and this money has arrived').check()
    await expect(pay.getByText(/share of ₦29,000\.00 becomes due/)).toBeVisible()
    await pay.getByRole('button', { name: 'Record payment', exact: true }).click()
    await expect.poll(() => smDb.figures(order)).toBe('(11200000,2900000,paid,due,2900000)')
  })

  await step('Pay the distributor after phoning the trusted number', async () => {
    await admin.goto(`/supermarkets/payouts/${who.distributorId}`)
    await expect(admin.text(`Call ${trusted} (the number Charis trusts).`, false)).toBeVisible()
    await admin.field('Bank', true).fill('GTBank')
    await admin.field('Account name', true).fill('Ada Foods')
    await admin.field('Account number', true).fill('0123456789')
    await admin.field('Number you called').fill(trusted)
    await admin.field(/^I phoned .* and confirmed this account$/).check()
    await admin.confirm('Record payout of ₦29,000.00', 'Yes, record it')
    await expect(admin.text('Payout recorded. We\'ve emailed the distributor.')).toBeVisible()
    expect(smDb.payouts(who.distributorId)).toBe('2900000')
    expect(smDb.jobs(who.distributorId, 'payout_recorded')).toBe('1')
  })

  await step('A return after the payout leaves an adjustment for the next payout', async () => {
    await admin.goto(`/supermarkets/orders/${order}`)
    const back = await openPanel(admin.page, 'Record return')
    await back.getByLabel('Quantity').fill('1')
    await back.getByLabel('Reason (staff only)').fill('Damaged in the shop')
    await back.getByLabel('Reason the distributor sees').fill('Return of 1 damaged carton')
    await admin.confirm('Record return', 'Yes, record it')
    await expect(admin.text('Return recorded.')).toBeVisible()
    expect(smDb.figures(order)).toBe('(9800000,2500000,overpaid,adjusted,-400000)')
  })

  await step('The statement closes on the account balance', async () => {
    await admin.goto(`/supermarkets/accounts/${accountId}`)
    await admin.button('Statement', true).click()
    await expect(admin.main.getByRole('table')).toContainText('Payment')
    await expect(admin.main.getByRole('table')).toContainText('₦14,000.00')
  })

  await step('The distributor sees the share, the adjustment and the payout', async () => {
    await otherPortal.signIn.as(who)
    await otherPortal.goto('/supermarkets')
    await expect(otherPortal.text('Adjusted: −₦4,000.00 off your next payout', false)).toBeVisible()
    await expect(otherPortal.text('Return of 1 damaged carton', false)).toBeVisible()
    await otherPortal.goto('/supermarkets/payouts')
    await expect(otherPortal.text('₦29,000.00', false).first()).toBeVisible()
  })

  await step('The distributor saves a payout account after signing in again', async () => {
    await otherPortal.goto('/profile')
    await otherPortal.field('Bank', true).selectOption('GTBank')
    await otherPortal.field('Account name').fill('Ada Foods')
    await otherPortal.field('Account number (10 digits)').fill('0123456789')
    await otherPortal.button('Save payout account').click()
    await otherPortal.field('Your password').fill(who.password)
    await otherPortal.button('Yes, save').click()
    await expect(otherPortal.text('Payout account saved. We\'ve emailed you to confirm the change.')).toBeVisible()
    expect(smDb.jobs(who.distributorId, 'payout_account_changed')).toBe('1')
  })
})

test('the new order and order pages fit a phone with no sideways scrolling', async ({ admin }) => {
  const [account, shopName, townName] = [unique('E2E Phone Shop'), unique('E2E Phone Branch'), unique('Phonetown')]
  smDb.setPrices()
  const town = outletsDb.town('Rivers', townName)
  const shop = smDb.shop(town, shopName)
  smDb.forget(account)
  const order = smDb.seedOrder(account, shop)
  await admin.as()
  await admin.goto(`/supermarkets/orders/${order}`)
  await expect(admin.title).toHaveText(/^CHR-INV-/)
  await openPanel(admin.page, 'Record payment')
  await expectNoSideScroll(admin.page)
  await admin.goto('/supermarkets/orders/new')
  await expect(admin.title).toHaveText('New supermarket order')
  await expectNoSideScroll(admin.page)
  await admin.goto('/supermarkets/orders')
  await expect(admin.title).toHaveText('Supermarket orders')
  await expectNoSideScroll(admin.page)
  await admin.goto('/supermarkets/payouts')
  await expect(admin.title).toHaveText('Distributor payouts')
  await expectNoSideScroll(admin.page)
})
