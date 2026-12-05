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
const panel = (page: Page, name: string): Locator => page.locator('main details, main section.next-step', { has: page.locator('summary, h3', { hasText: new RegExp(`^(Next step: )?${name}$`) }) })
const openPanel = async (page: Page, name: string): Promise<Locator> => {
  const found = panel(page, name)
  await expect(async () => {
    await expect(found).toHaveCount(1)
    if (await found.evaluate((el) => el.tagName === 'DETAILS' && !el.hasAttribute('open'))) await found.locator('summary').click({ timeout: 2000 })
    await expect(found.locator('.form')).toBeVisible({ timeout: 2000 })
  }).toPass({ timeout: 20_000 })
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
  const second = await people.distributor()
  const shopTwo = smDb.shop(town, `${shopName} Two`)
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
    await admin.page.locator('summary', { hasText: '+ Add branch' }).click()
    await admin.field('Pick a shop already in Outlets').fill(shopName)
    await admin.field('Shop', true).selectOption(shop)
    await admin.field('Earns on orders').first().selectOption(who.distributorId)
    await admin.button('Add branch', true).click()
    await expect(admin.text('Branch added.')).toBeVisible()
    await expect(admin.main.getByRole('link', { name: shopName, exact: true })).toBeVisible()
    await admin.field('Pick a shop already in Outlets').fill(`${shopName} Two`)
    await admin.field('Shop', true).selectOption(shopTwo)
    await admin.field('Earns on orders').last().selectOption(second.distributorId)
    await admin.button('Add branch', true).click()
    await expect(admin.main.getByRole('link', { name: `${shopName} Two` })).toBeVisible()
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

  await step('The distributor sees the due share and saves a payout account after signing in again', async () => {
    await otherPortal.signIn.as(who)
    await otherPortal.goto('/supermarkets')
    await expect(otherPortal.text('Due to you', true).first()).toBeVisible()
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

  const pay = async (amount: string): Promise<void> => {
    await admin.goto(`/supermarkets/payouts/${who.distributorId}`)
    await expect(admin.text(`Call ${trusted} (the number Charis trusts).`, false)).toBeVisible()
    await expect(admin.button('Copy account number: 0123456789')).toBeVisible()
    await admin.field('Number you called').fill(trusted)
    await admin.field(/^I phoned .* and confirmed this account$/).check()
    await admin.confirm(`Record payout of ${amount}`, 'Yes, record it')
    await expect(admin.text('Payout recorded. We\'ve emailed the distributor.')).toBeVisible()
  }

  await step('Staff phone the trusted number, pay from the bank and record the payout', async () => {
    await pay('₦29,000.00')
    expect(smDb.payouts(who.distributorId)).toBe('2900000')
    expect(smDb.jobs(who.distributorId, 'payout_recorded')).toBe('1')
  })

  await step('A return after the payout leaves an adjustment for the next payout', async () => {
    await admin.goto(`/supermarkets/orders/${order}`)
    const back = await openPanel(admin.page, 'Record return')
    await back.getByLabel('Quantity').fill('1')
    await back.getByLabel('Reason (staff only)').fill('Damaged in the shop')
    await back.getByLabel('Reason the distributor sees').fill('Return of 1 damaged carton')
    await expect(back.getByText('The distributor\'s share will change from ₦29,000.00 to ₦25,000.00.', { exact: false })).toBeVisible()
    await admin.confirm('Record return', 'Yes, record it')
    await expect(admin.text('Return recorded.')).toBeVisible()
    expect(smDb.figures(order)).toBe('(9800000,2500000,overpaid,adjusted,-400000)')
  })

  await step('A second order for the branch is delivered and paid', async () => {
    await admin.goto('/supermarkets/orders/new')
    await admin.field('Account', true).selectOption(accountId)
    await admin.field('Branch', true).selectOption(shop)
    await admin.field('Product and size').selectOption(variants.syrup)
    await admin.field('Quantity').fill('5')
    await admin.field('Delivery charge (Charis\'s cost, not on the invoice)').fill('0')
    await admin.field('Distributor carries').fill('0')
    await admin.confirm('Save and issue invoice', 'Yes, issue the invoice')
    await expect(admin.page).toHaveURL(/\/supermarkets\/orders\/[0-9a-f-]{36}$/)
    const deliver = await openPanel(admin.page, 'Mark delivered')
    await deliver.getByLabel('Received by').fill('Store keeper')
    await admin.confirm('Mark delivered', 'Yes, delivered')
    await expect(admin.text('Marked delivered.')).toBeVisible()
    const money = await openPanel(admin.page, 'Record payment')
    await money.getByLabel('Amount', { exact: true }).fill('70000')
    await money.getByLabel('Bank reference').fill(unique('FT-E2E'))
    await money.getByLabel('I checked the bank and this money has arrived').check()
    await money.getByRole('button', { name: 'Record payment', exact: true }).click()
    await expect(admin.text('Payment recorded.')).toBeVisible()
  })

  await step('The next payout is the new share less the adjustment, with its reason', async () => {
    await admin.goto(`/supermarkets/payouts/${who.distributorId}`)
    await expect(admin.text('Payout: ₦20,000.00 − ₦4,000.00 = ₦16,000.00', false)).toBeVisible()
    await expect(admin.text(/Return of 1 damaged carton/).first()).toBeVisible()
    await pay('₦16,000.00')
    expect(smDb.payouts(who.distributorId)).toBe('2900000,1600000')
  })

  await step('The weekly payout check is recorded', async () => {
    await admin.goto('/supermarkets/payouts')
    await admin.field('Payouts matched').fill('2')
    await admin.button('Record this week\'s check').click()
    await expect(admin.text('Payout check recorded.')).toBeVisible()
  })

  await step('The statement closes on the account balance', async () => {
    await admin.goto(`/supermarkets/accounts/${accountId}`)
    await admin.button('Statement', true).click()
    await expect(admin.main.getByRole('table')).toContainText('Payment')
    await expect(admin.main.getByRole('table')).toContainText('₦14,000.00')
  })

  await step('The distributor sees both payouts and the adjustment reason', async () => {
    await otherPortal.goto('/supermarkets/payouts')
    await expect(otherPortal.text('₦29,000.00', false).first()).toBeVisible()
    await expect(otherPortal.text('₦16,000.00', false).first()).toBeVisible()
    for (const summary of await otherPortal.page.getByText('What this covered').all()) await summary.click()
    await expect(otherPortal.text(/Return of 1 damaged carton/).first()).toBeVisible()
  })

  const plain = unique('E2E No Distributor')
  smDb.forget(plain)
  const shopThree = smDb.shop(town, unique('E2E Plain Shop'))
  await step('A second account whose branch has no distributor goes through the cycle with no share', async () => {
    await admin.goto('/supermarkets/accounts/new')
    await admin.field('Business name').fill(plain)
    await admin.field('Billing contact').fill('Mrs Eze')
    await admin.field('Phone', true).fill(`081${String(Math.floor(10000000 + Math.random() * 89999999))}`)
    await admin.field('Billing address').fill('3 Aba Road')
    await admin.field('State').selectOption('Rivers')
    await admin.button('Save and add branches').click()
    await expect(admin.title).toHaveText(plain)
    await admin.page.locator('summary', { hasText: '+ Add branch' }).click()
    await admin.field('Shop', true).selectOption(shopThree)
    await admin.button('Add branch', true).click()
    await expect(admin.text('Branch added.')).toBeVisible()
    await admin.goto('/supermarkets/orders/new')
    await admin.field('Account', true).selectOption(sql(`select id from public.sm_accounts where name = '${plain}'`))
    await admin.field('Branch', true).selectOption(shopThree)
    await expect(admin.text('No distributor. Charis keeps all the margin and carries the whole delivery charge.')).toBeVisible()
    await admin.field('Product and size').selectOption(variants.syrup)
    await admin.field('Quantity').fill('1')
    await admin.field('Delivery charge (Charis\'s cost, not on the invoice)').fill('2000')
    await admin.confirm('Save and issue invoice', 'Yes, issue the invoice')
    await expect(admin.page).toHaveURL(/\/supermarkets\/orders\/[0-9a-f-]{36}$/)
    await expect(admin.text('No distributor on this order.')).toBeVisible()
    expect(smDb.figures(smDb.order(plain))).toBe('(1400000,0,unpaid,none,0)')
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
