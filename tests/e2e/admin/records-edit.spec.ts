import { randomUUID } from 'node:crypto'
import type { Locator, Page } from '@playwright/test'
import { sql } from '../../auth/local'
import { expect, test } from '../framework/fixtures'
import { expectNoSideScroll } from '../framework/layout'
import { outletsDb } from '../framework/outlets'
import { people } from '../framework/people'
import { step } from '../framework/step'
import { smDb } from '../framework/supermarkets'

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

test('staff settle a due share outside the site and undo it; the distributor never sees it as due while it is settled', async ({ admin, otherPortal }) => {
  const who = await people.distributor()
  smDb.trust(who.distributorId)
  const town = outletsDb.town('Rivers', unique('Settledtown'))
  const account = unique('E2E Outside Account')
  smDb.forget(account)
  const order = smDb.seedOrder(account, smDb.shop(town, unique('E2E Outside Shop')), { distributor: who.distributorId, delivered: true, paid: true })
  await admin.as()
  await admin.goto(`/supermarkets/orders/${order}`)

  await step('Settle outside the site warns what will happen and needs a note', async () => {
    const settle = await openPanel(admin.page, 'Settle outside the site')
    await expect(settle.getByText('Use this when Ada Foods was paid this share another way, or the share was waived.')).toBeVisible()
    await expect(settle.locator('.panel-waiting', { hasText: 'Ada Foods\'s share of ₦8,000.00 is marked settled outside the site. It no longer shows as due to them' })).toBeVisible()
    await expectNoSideScroll(admin.page)
    await admin.confirm('Mark settled outside the site', 'Yes, it is settled')
    await expect(settle.getByText('Write a note saying how it was settled.')).toBeVisible()
    expect(smDb.shareStatus(order)).toBe('due')
    await settle.getByLabel('Note (staff only)').fill('Paid in cash at the depot')
    await admin.confirm('Mark settled outside the site', 'Yes, it is settled')
    await expect(admin.text('Settled outside the site.')).toBeVisible()
    await expect(admin.text('Share of ₦8,000.00 settled outside the site on', false)).toContainText('Paid in cash at the depot')
    expect(smDb.figures(order)).toContain('paid_out,0')
    expect(smDb.jobs(who.distributorId, 'payout_voided')).toBe('0')
    await expect(admin.main.getByText('Settled outside the site', { exact: true })).toBeVisible()
  })

  await step('The distributor sees it settled outside the site, never as due, and not the note', async () => {
    await otherPortal.signIn.as(who)
    await otherPortal.goto('/supermarkets')
    await expect(otherPortal.page.getByText('Settled outside the site: ₦8,000.00')).toBeVisible()
    await expect(otherPortal.page.locator('section.card', { has: otherPortal.page.getByRole('heading', { name: 'Due to you' }) }).getByText('₦0.00')).toBeVisible()
    await expect(otherPortal.page.getByText('Paid in cash at the depot')).toHaveCount(0)
    await otherPortal.goto('/supermarkets/payouts')
    await expect(otherPortal.page.getByRole('heading', { name: 'Settled outside the site' })).toBeVisible()
    await expect(otherPortal.page.getByText('Share of ₦8,000.00', { exact: false })).toBeVisible()
    await expectNoSideScroll(otherPortal.page)
  })

  await step('Undo settlement needs a reason beside the field, then the share is due again', async () => {
    const undo = await openPanel(admin.page, 'Undo settlement of ₦8,000.00')
    await expect(undo.getByText('The ₦8,000.00 counts as not paid again: it can show as due to Ada Foods again.', { exact: false }).first()).toBeVisible()
    await expect(undo.getByText('Ada Foods is not emailed about this.', { exact: false }).first()).toBeVisible()
    await admin.confirm('Undo settlement', 'Yes, undo it')
    await expect(undo.locator('.field-error')).toBeVisible()
    expect(smDb.shareStatus(order)).toBe('paid_out')
    await undo.getByLabel('Reason (staff only)').fill('It was never paid')
    await admin.confirm('Undo settlement', 'Yes, undo it')
    await expect(admin.text('Settlement undone.')).toBeVisible()
    await expect(admin.text('Undone on', false)).toContainText('It was never paid')
    expect(smDb.shareStatus(order)).toBe('due')
    expect(sql(`select count(*) from public.sm_adjustment_settlements where order_id = '${order}' and undone_at is not null`)).toBe('1')
    expect(sql(`select count(*) from public.sm_events where order_id = '${order}' and type = 'settlement_undone'`)).toBe('1')
  })

  await step('The distributor sees the share due again', async () => {
    await otherPortal.goto('/supermarkets')
    await expect(otherPortal.page.getByText('Due to you', { exact: true }).last()).toBeVisible()
    await expect(otherPortal.page.locator('section.card', { has: otherPortal.page.getByRole('heading', { name: 'Due to you' }) }).getByText('₦8,000.00', { exact: true })).toBeVisible()
    await expect(otherPortal.page.getByText('Settled outside the site: ₦8,000.00')).toHaveCount(0)
  })
})

test('staff void a payout record the distributor did receive; its shares stay settled outside the site and nothing is emailed', async ({ admin, otherPortal }) => {
  const who = await people.distributor()
  smDb.trust(who.distributorId)
  const town = outletsDb.town('Rivers', unique('Kepttown'))
  const account = unique('E2E Kept Account')
  smDb.forget(account)
  const order = smDb.seedOrder(account, smDb.shop(town, unique('E2E Kept Shop')), { distributor: who.distributorId, delivered: true, paid: true })
  const payout = smDb.payOut(who.distributorId, order, 800000, 'transfer')
  await admin.as()
  await admin.goto(`/supermarkets/payouts/${who.distributorId}`)

  await step('Void with "got this money" and a reason', async () => {
    const drop = await openPanel(admin.page, 'Void')
    await drop.getByLabel('Ada Foods got this money; the record was wrong').check()
    await drop.getByLabel('Reason (the distributor sees this)').fill('Recorded twice')
    await expectNoSideScroll(admin.page)
    await drop.getByRole('button', { name: 'Void payout' }).click()
    await expect(drop.getByText('The payout record of ₦8,000.00 is removed. Ada Foods got this money, so its shares stay settled outside the site and are never owed again.', { exact: false })).toBeVisible()
    await drop.getByRole('button', { name: 'Yes, void it' }).click()
    await expect(admin.text('Payout voided.')).toBeVisible()
    expect(sql(`select voided_at is not null from public.distributor_payouts where id = '${payout}'`)).toBe('t')
    expect(smDb.shareStatus(order)).toBe('paid_out')
    expect(sql(`select kind || ' ' || amount_kobo from public.sm_adjustment_settlements where payout_id = '${payout}'`)).toBe('share 800000')
    expect(smDb.jobs(who.distributorId, 'payout_voided')).toBe('0')
  })

  await step('Staff see it voided as kept money', async () => {
    const row = admin.main.locator('tr', { hasText: 'Recorded twice' })
    await expect(row.getByText('Voided: they kept the money', { exact: true })).toBeVisible()
  })

  await step('The distributor sees the share settled outside the site, not a withdrawn payout', async () => {
    await otherPortal.signIn.as(who)
    await otherPortal.goto('/supermarkets/payouts')
    await expect(otherPortal.page.getByRole('heading', { name: 'Settled outside the site' })).toBeVisible()
    await expect(otherPortal.page.getByText('This was recorded as a payout dated', { exact: false })).toBeVisible()
    await expect(otherPortal.page.getByRole('heading', { name: 'Voided payouts' })).toHaveCount(0)
    await otherPortal.goto('/supermarkets')
    await expect(otherPortal.page.getByText('Settled outside the site: ₦8,000.00')).toBeVisible()
    await expect(otherPortal.page.getByText('Also ₦8,000.00 settled outside the site')).toBeVisible()
  })

  await step('Undoing that settlement on the order page makes the share due again', async () => {
    await admin.goto(`/supermarkets/orders/${order}`)
    const undo = await openPanel(admin.page, 'Undo settlement of ₦8,000.00')
    await expect(undo.locator('.panel-waiting', { hasText: 'will show to Ada Foods as voided, with its reason ("Recorded twice"). Ada Foods is not emailed about this, so tell them.' })).toBeVisible()
    await undo.getByLabel('Reason (staff only)').fill('They returned it')
    await admin.confirm('Undo settlement', 'Yes, undo it')
    await expect(admin.text('Settlement undone.')).toBeVisible()
    expect(smDb.shareStatus(order)).toBe('due')
  })

  await step('After the undo, the payout reads as an ordinary voided payout', async () => {
    await admin.goto(`/supermarkets/payouts/${who.distributorId}`)
    const row = admin.main.locator('tr', { hasText: 'Recorded twice' })
    await expect(row.getByText('Voided', { exact: true })).toBeVisible()
    await expect(row.getByText('Voided: they kept the money', { exact: true })).toHaveCount(0)
    await otherPortal.goto('/supermarkets/payouts')
    await expect(otherPortal.page.locator('li.row-item', { hasText: 'Reason: Recorded twice' }).getByText('Voided', { exact: true })).toBeVisible()
  })
})

test('staff void a payout the distributor did not get; the share is due to them again', async ({ admin, otherPortal }) => {
  const who = await people.distributor()
  smDb.trust(who.distributorId)
  const town = outletsDb.town('Rivers', unique('Losttown'))
  const account = unique('E2E Lost Account')
  smDb.forget(account)
  const order = smDb.seedOrder(account, smDb.shop(town, unique('E2E Lost Shop')), { distributor: who.distributorId, delivered: true, paid: true })
  smDb.payOut(who.distributorId, order, 800000, 'transfer')
  await admin.as()
  await admin.goto(`/supermarkets/payouts/${who.distributorId}`)

  await step('Void with "did not get this money"', async () => {
    const drop = await openPanel(admin.page, 'Void')
    await expect(drop.getByText('If an order is in two payouts, void the one Ada Foods did not get before the one they got.')).toBeVisible()
    await drop.getByLabel('Ada Foods did not get this money').check()
    await drop.getByLabel('Reason (the distributor sees this)').fill('The transfer bounced')
    await admin.confirm('Void payout', 'Yes, void it')
    await expect(admin.text('Payout voided.')).toBeVisible()
    expect(smDb.shareStatus(order)).toBe('due')
    expect(smDb.jobs(who.distributorId, 'payout_voided')).toBe('1')
  })

  await step('The distributor sees the share due again and the payout voided', async () => {
    await otherPortal.signIn.as(who)
    await otherPortal.goto('/supermarkets')
    await expect(otherPortal.page.locator('section.card', { has: otherPortal.page.getByRole('heading', { name: 'Due to you' }) }).getByText('₦8,000.00', { exact: true })).toBeVisible()
    await otherPortal.goto('/supermarkets/payouts')
    await expect(otherPortal.page.locator('li.row-item', { hasText: 'Reason: The transfer bounced' }).getByText('Voided', { exact: true })).toBeVisible()
    await expectNoSideScroll(otherPortal.page)
  })
})
