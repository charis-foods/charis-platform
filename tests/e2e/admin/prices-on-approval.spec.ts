import { randomUUID } from 'node:crypto'
import { type Locator, type Page } from '@playwright/test'
import { sql } from '../../auth/local'
import { variants } from '../framework/catalogue'
import { db } from '../framework/db'
import { expect, test } from '../framework/fixtures'
import { outletsDb } from '../framework/outlets'
import { people } from '../framework/people'
import { step } from '../framework/step'
import { smDb } from '../framework/supermarkets'
import { saveOutletPage } from '../pages/admin/billing'

// Part P, PR 3b (PRD AC-77, AC-78; DESIGN §P4): a new customer's own prices are set while approving or billing it.

const unique = (words: string): string => `${words} ${randomUUID().slice(0, 8)}`
const syrup = 'Premium Date Fruit Syrup, TEST 500 ml'
const cell = (page: Page, label: string): Locator => page.getByRole('group', { name: label })

test('approving with "Set their own prices now" saves the approval and the prices together', async ({ admin }) => {
  const who = await people.applicant()
  const own = (): string => sql(`select coalesce(string_agg(kind || '=' || price_kobo, ' ' order by kind), 'none') from public.own_prices where distributor_id = '${who.distributorId}'`)
  const business = sql(`select business_name from public.distributors where id = '${who.distributorId}'`)
  await admin.as()
  await admin.applications.open('pending', who.distributorId)

  await step('Base prices is chosen first; Set their own prices now shows the price table', async () => {
    await expect(admin.page.getByRole('group', { name: `Which prices does ${business} pay?` }).getByLabel('Base prices')).toBeChecked()
    await admin.field('Set their own prices now').check()
    await expect(cell(admin.page, `Wholesale price for ${syrup}`)).toContainText('Base ₦10,000.00')
  })

  await step('A wrong price stops the approval and nothing is saved', async () => {
    const wholesale = cell(admin.page, `Wholesale price for ${syrup}`)
    await wholesale.getByLabel('Own price', { exact: true }).check()
    await wholesale.getByLabel(`Wholesale price for ${syrup} (₦)`).fill('0')
    await admin.button('Approve distributor', true).click()
    await expect(admin.text('Check the prices marked below. Nothing was saved yet.', true)).toBeVisible()
    await expect(wholesale.getByText('Enter a price above ₦0, in naira and kobo.')).toBeVisible()
    expect(db.approval(who.distributorId)).toBe('pending')
  })

  await step('With a right price, one approval saves both', async () => {
    await cell(admin.page, `Wholesale price for ${syrup}`).getByLabel(`Wholesale price for ${syrup} (₦)`).fill('9,500')
    await admin.confirm('Approve distributor', 'Yes, approve')
    await expect.poll(() => db.approval(who.distributorId)).toBe('approved')
    await expect.poll(own).toBe('wholesale=950000')
    expect(sql(`select count(*) from public.own_prices where variant_id = '${variants.syrup}' and distributor_id = '${who.distributorId}' and kind = 'middleman'`)).toBe('0')
    await admin.fits()
  })
})

test('a new supermarket can start with its own prices; a branch is told it pays its head office\'s prices', async ({ admin }) => {
  const variant = smDb.setPrices()
  const product = sql(`select p.name || ', ' || v.label from public.product_variants v join public.products p on p.id = v.product_id where v.id = '${variant}'`)
  const base = Number(sql(`select price_kobo from public.variant_sm_prices where variant_id = '${variant}'`))
  const town = outletsDb.town('Rivers', unique('Pricestown'))
  const account = unique('E2E Own Price Mart')
  smDb.forget(account)
  const shop = outletsDb.outlet(town, unique('E2E Own Price Shop'), 'published')
  const headOffice = unique('E2E Head Mart')
  smDb.forget(headOffice)
  smDb.seedOrder(headOffice, smDb.shop(town, unique('E2E Head Shop')))
  await admin.as()
  await admin.goto(`/outlets/${shop}`)
  await admin.field('This shop buys from Charis').check()

  await step('Added as a branch, it pays its head office\'s prices', async () => {
    const head = admin.field('Supermarket it belongs to')
    await head.selectOption(sql(`select id from public.sm_accounts where name = '${headOffice}'`))
    await expect(admin.text(`It pays ${headOffice}'s prices. You can give this shop its own prices on its supermarket page.`, true)).toBeVisible()
    await expect(admin.field('Set its own prices now')).toHaveCount(0)
  })

  await step('As a new supermarket, it saves its own price with its billing', async () => {
    await admin.field('It is a new supermarket and pays its own invoices').check()
    await admin.field('Name on invoices').fill(account)
    await admin.field('Billing address').fill('1 Market Road')
    await admin.field('Billing state').selectOption('Rivers')
    await expect(admin.field('Base supermarket prices')).toBeChecked()
    await admin.field('Set its own prices now').check()
    const sm = cell(admin.page, `Supermarket price for ${product}`)
    await sm.getByLabel('Own price', { exact: true }).check()
    await sm.getByLabel(`Supermarket price for ${product} (₦)`).fill(String((base - 50000) / 100))
    await saveOutletPage(admin)
    await expect(admin.text('Saved. This shop now buys from Charis.')).toBeVisible()
    await expect.poll(() => sql(`select coalesce(string_agg(o.price_kobo::text, ' '), 'none') from public.own_prices o join public.sm_accounts a on a.id = o.sm_account_id where a.name = '${account}'`)).toBe(String(base - 50000))
  })
})
