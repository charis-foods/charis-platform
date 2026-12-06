import { randomUUID } from 'node:crypto'
import type { Locator, Page } from '@playwright/test'
import { sql } from '../../auth/local'
import { expect, test } from '../framework/fixtures'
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

test('a correction that leaves no share points staff to Void; staff void the payout with a reason and the distributor sees it voided', async ({ admin, otherPortal }) => {
  const who = await people.distributor()
  smDb.trust(who.distributorId)
  const town = outletsDb.town('Rivers', unique('Voidtown'))
  const account = unique('E2E Void Account')
  smDb.forget(account)
  const order = smDb.seedOrder(account, smDb.shop(town, unique('E2E Void Shop')), { distributor: who.distributorId, delivered: true, paid: true })
  const invoice = sql(`select invoice_number from public.sm_orders where id = '${order}'`)
  const payout = smDb.payOut(who.distributorId, order, 800000, 'cash')
  await admin.as()
  await admin.goto(`/supermarkets/payouts/${who.distributorId}`)

  await step('A correction setting the only share to 0 is refused beside the field, pointing to Void', async () => {
    const fix = await openPanel(admin.page, 'Correct')
    await fix.getByLabel(`${invoice} amount`).fill('0')
    await expect(fix.getByText('No share is left on this payout. To take the whole payout off, void it instead (below).')).toBeVisible()
    await fix.getByLabel('Reason').fill('Wrong distributor')
    await fix.getByRole('button', { name: 'Correct payout' }).click()
    await expect(fix.getByRole('button', { name: 'Yes, correct it' })).toHaveCount(0)
    expect(sql(`select voided_at is null from public.distributor_payouts where id = '${payout}'`)).toBe('t')
  })

  await step('Void needs a choice of what happened to the money, and a reason (owner, 6 December 2026)', async () => {
    const drop = await openPanel(admin.page, 'Void')
    await expect(drop.getByRole('group', { name: 'What happened to this money?' })).toBeVisible()
    await drop.getByLabel('Reason (the distributor sees this)').fill('Never sent from the bank')
    await drop.getByRole('button', { name: 'Void payout' }).click()
    await expect(drop.getByText('Choose what happened to this money.', { exact: true })).toBeVisible()
    await expect(drop.getByRole('button', { name: 'Yes, void it' })).toHaveCount(0)
    expect(sql(`select voided_at is null from public.distributor_payouts where id = '${payout}'`)).toBe('t')
    await drop.getByLabel('Ada Foods did not get this money').check()
    await expect(drop.getByText('Choose what happened to this money.', { exact: true })).toHaveCount(0)
    await admin.confirm('Void payout', 'Yes, void it')
    await expect(admin.text('Payout voided.')).toBeVisible()
    expect(sql(`select void_reason from public.distributor_payouts where id = '${payout}'`)).toBe('Never sent from the bank')
    expect(smDb.shareStatus(order)).toBe('due')
    expect(smDb.jobs(who.distributorId, 'payout_voided')).toBe('1')
  })

  await step('The voided payout stays listed for staff, marked Voided with its reason', async () => {
    const row = admin.main.locator('li.credit', { hasText: 'Never sent from the bank' })
    await expect(row.getByText('Voided', { exact: true })).toBeVisible()
    await expect(row.getByText('Cash', { exact: false })).toBeVisible()
  })

  await step('The distributor sees the voided payout with its reason', async () => {
    await otherPortal.signIn.as(who)
    await otherPortal.goto('/supermarkets/payouts')
    await expect(otherPortal.page.getByRole('heading', { name: 'Voided payouts' })).toBeVisible()
    const card = otherPortal.page.locator('li.card', { hasText: 'Reason: Never sent from the bank' })
    await expect(card.getByText('Voided', { exact: true })).toBeVisible()
    await expect(card.getByText('Cash', { exact: false })).toBeVisible()
    await expect(otherPortal.page.getByText('No payouts yet.')).toBeVisible()
  })
})

test('staff settle a held return adjustment outside the site with a note; it leaves the payouts list and the distributor sees it settled', async ({ admin, otherPortal }) => {
  const who = await people.distributor()
  smDb.trust(who.distributorId)
  const town = outletsDb.town('Rivers', unique('Settletown'))
  const account = unique('E2E Settle Account')
  smDb.forget(account)
  const order = smDb.seedOrder(account, smDb.shop(town, unique('E2E Settle Shop')), { distributor: who.distributorId, delivered: true, paid: true })
  smDb.payOut(who.distributorId, order, 800000, 'transfer')
  await admin.as()
  await admin.goto(`/supermarkets/orders/${order}`)

  await step('A return after the payout leaves an adjustment', async () => {
    const back = await openPanel(admin.page, 'Record return')
    await back.getByLabel('Quantity').fill('1')
    await back.getByLabel('Reason (staff only)').fill('Damaged in transit')
    await back.getByLabel('Reason the distributor sees').fill('Return of 1 carton')
    await admin.confirm('Record return', 'Yes, record it')
    await expect(admin.text('Return recorded.')).toBeVisible()
    expect(smDb.figures(order)).toContain('adjusted,-400000')
  })

  await step('Settle outside the site needs a note, warns what happens, then clears the adjustment', async () => {
    const settle = await openPanel(admin.page, 'Settle outside the site')
    await expect(settle.getByText('The ₦4,000.00 adjustment is marked settled outside the site. It no longer comes off a payout', { exact: false }).first()).toBeVisible()
    await expect(settle.getByText('no payout it is in can be voided or corrected. You can undo the settlement on this page.', { exact: false })).toBeVisible()
    await admin.confirm('Mark settled outside the site', 'Yes, it is settled')
    await expect(settle.getByText('Write a note saying how it was settled.')).toBeVisible()
    await settle.getByLabel('Note (staff only)').fill('Ada paid it back in cash')
    await admin.confirm('Mark settled outside the site', 'Yes, it is settled')
    await expect(admin.text('Settled outside the site.')).toBeVisible()
    await expect(admin.text('Adjustment of ₦4,000.00 settled outside the site on', false)).toContainText('Ada paid it back in cash')
    expect(smDb.figures(order)).toContain('paid_out,0')
    expect(sql(`select count(*) from public.sm_events where order_id = '${order}' and type = 'adjustment_settled'`)).toBe('1')
    await expect(admin.text('This order has a settlement outside the site, so this return cannot be voided. Undo the settlement first (under Distributor share).')).toBeVisible()
    await expect(admin.page.locator('main details summary', { hasText: /^Void return$/ })).toHaveCount(0)
  })

  await step('Its payout can no longer be corrected or voided', async () => {
    await admin.goto(`/supermarkets/payouts/${who.distributorId}`)
    await expect(admin.text('An order in this payout has a settlement outside the site, so this payout cannot be corrected or voided. To change it, first undo the settlement on the order page:', false)).toBeVisible()
    await expect(admin.page.locator('main details summary', { hasText: /^(Correct|Void)$/ })).toHaveCount(0)
  })

  await step('It no longer comes off a payout', async () => {
    await admin.goto('/supermarkets/payouts')
    await expect(admin.main.locator(`a.row-link[href$="/supermarkets/payouts/${who.distributorId}"]`).getByText('Adjustments ₦0.00', { exact: false })).toBeVisible()
  })

  await step('The distributor sees it as settled, and the payout paid by bank transfer', async () => {
    await otherPortal.signIn.as(who)
    await otherPortal.goto('/supermarkets')
    await expect(otherPortal.page.getByText('Adjustment of ₦4,000.00 settled outside the site', { exact: false })).toBeVisible()
    await otherPortal.goto('/supermarkets/payouts')
    await expect(otherPortal.page.getByText('Bank transfer to GTBank ••••6789', { exact: false })).toBeVisible()
  })
})
