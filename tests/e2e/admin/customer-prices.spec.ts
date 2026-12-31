import { randomUUID } from 'node:crypto'
import { type Locator, type Page } from '@playwright/test'
import { sql } from '../../auth/local'
import { catalogue } from '../framework/catalogue'
import { afterTest } from '../framework/cleanup'
import { expect, test } from '../framework/fixtures'
import { outletsDb } from '../framework/outlets'
import { people } from '../framework/people'
import { step } from '../framework/step'
import { smDb } from '../framework/supermarkets'

// Part P, PR 3 (PRD FR-76, AC-78.3, FR-80; DESIGN §P3, §P3a, §P5): a customer's Prices tab, with one Save.

const unique = (words: string): string => `${words} ${randomUUID().slice(0, 8)}`
const savedFor = (who: string): string => `Saved. New orders for ${who} use these prices. Invoices already issued don't change.`
const row = (page: Page, name: string): Locator => page.getByRole('region', { name: /^Prices for / }).getByRole('row').filter({ has: page.getByRole('rowheader', { name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`) }) })
const cell = (r: Locator, label: string): Locator => r.getByRole('group', { name: label })
const own = (where: string): string => sql(`select coalesce(string_agg(kind || '=' || price_kobo, ' ' order by kind), 'none') from public.own_prices where ${where}`)

test('a distributor\'s own prices: a first price saves at once, changes and a return to base need one reason', async ({ admin }) => {
  const product = unique('Tab product')
  catalogue.retireAfter(product)
  const variant = catalogue.addVariant(catalogue.addProduct(product, 'Tests'), '1 kg', 100000)
  const who = await people.distributor()
  afterTest(() => { sql(`delete from public.own_prices where variant_id = '${variant}'`) })
  const business = sql(`select business_name from public.distributors where id = '${who.distributorId}'`)
  const mine = (): string => own(`variant_id = '${variant}' and distributor_id = '${who.distributorId}'`)
  await admin.as()
  await admin.goto(`/distributors/${who.distributorId}?tab=prices`)
  const r = row(admin.page, `${product}, 1 kg`)
  const wholesale = cell(r, `Wholesale price for ${product}, 1 kg`)
  const middleman = cell(r, `Middleman price for ${product}, 1 kg`)
  const box = (c: Locator, kind: string): Locator => c.getByLabel(`${kind} price for ${product}, 1 kg (₦)`)
  const save = admin.button('Save prices', true)
  const confirm = admin.page.locator('.confirm-prices')

  await step('Every size starts on the base price, its box greyed out', async () => {
    await expect(admin.text(`What ${business} pays. Leave Use base price to follow the base price list.`, true)).toBeVisible()
    await expect(wholesale).toContainText('Base ₦1,000.00')
    await expect(wholesale.getByLabel('Use base price', { exact: true })).toBeChecked()
    await expect(box(wholesale, 'Wholesale')).toBeDisabled()
    await expect(r.getByText('Base prices', { exact: true })).toBeVisible()
  })

  await step('A wrong price is marked and nothing is saved; a first own price saves with no reason', async () => {
    await wholesale.getByLabel('Own price', { exact: true }).check()
    await box(wholesale, 'Wholesale').fill('19.999')
    await save.click()
    await expect(wholesale.getByText('Enter a price above ₦0, in naira and kobo.')).toBeVisible()
    expect(mine()).toBe('none')
    await box(wholesale, 'Wholesale').fill('950')
    await save.click()
    await expect(admin.text(savedFor(business), true)).toBeVisible()
    await expect.poll(mine).toBe('wholesale=95000')
    await expect(admin.button('Own prices only (1)')).toBeVisible()
  })

  await step('Changing a saved price and adding a new one asks once for a reason', async () => {
    await box(wholesale, 'Wholesale').fill('900')
    await middleman.getByLabel('Own price', { exact: true }).check()
    await box(middleman, 'Middleman').fill('800')
    await save.click()
    await expect(confirm.getByRole('heading')).toHaveText(`Save 2 price changes for ${business}?`)
    await expect(confirm.getByRole('row')).toHaveText([/Product/, /Wholesale.*₦950\.00.*₦900\.00.*Change/, /Middleman.*Base price.*₦800\.00.*New own price: no reason needed/])
    await confirm.getByRole('button', { name: 'Yes, save these prices' }).click()
    await expect(confirm.getByText('Give a reason for the change.')).toBeVisible()
    await confirm.getByLabel('Reason for the 1 change to saved prices').fill('Agreed by phone')
    await confirm.getByRole('button', { name: 'Yes, save these prices' }).click()
    await expect(admin.text(savedFor(business), true)).toBeVisible()
    await expect.poll(mine).toBe('middleman=80000 wholesale=90000')
  })

  await step('Back to the base price is a change too, and the record keeps every one', async () => {
    await wholesale.getByLabel('Use base price', { exact: true }).check()
    await save.click()
    await expect(confirm.getByRole('row').nth(1)).toContainText('Back to base price')
    await confirm.getByLabel('Reason for the 1 change to saved prices').fill('Back on the price list')
    await confirm.getByRole('button', { name: 'Yes, save these prices' }).click()
    await expect.poll(mine).toBe('middleman=80000')
    expect(sql(`select string_agg(coalesce(new_kobo::text, 'base') || ' ' || coalesce(reason, '-'), ', ' order by id) from public.price_changes where variant_id = '${variant}' and scope = 'own'`))
      .toBe('95000 -, 90000 Agreed by phone, 80000 -, base Back on the price list')
    await admin.page.getByRole('link', { name: 'See price changes' }).click()
    await expect(admin.page.getByRole('region', { name: 'Price history table' })).toContainText('Back on the price list')
    await admin.fits()
  })
})

test('a supermarket\'s Prices tab shows the linked distributor\'s margin, and a head office shop can have its own price', async ({ admin }) => {
  const variant = smDb.setPrices()
  const product = sql(`select p.name || ', ' || v.label from public.product_variants v join public.products p on p.id = v.product_id where v.id = '${variant}'`)
  const dist = Number(sql(`select price_kobo from public.variant_mm_prices where variant_id = '${variant}'`))
  const who = await people.distributor()
  const linked = sql(`select business_name from public.distributors where id = '${who.distributorId}'`)
  const town = outletsDb.town('Rivers', unique('Shoptown'))
  const account = unique('E2E Head Office')
  smDb.forget(account)
  const [first, second] = [smDb.shop(town, unique('E2E First Shop')), smDb.shop(town, unique('E2E Second Shop'))]
  smDb.seedOrder(account, first, { distributor: who.distributorId })
  sql(`update public.sm_accounts set billing_mode = 'head_office' where name = '${account}';
    insert into public.sm_branches (outlet_id, account_id, distributor_id, linked_since, created_at, updated_at) select '${second}', id, '${who.distributorId}', now(), now(), now() from public.sm_accounts where name = '${account}'`)
  const id = sql(`select id from public.sm_accounts where name = '${account}'`)
  const naira = (kobo: number): string => new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(kobo / 100)
  await admin.as()

  await step('The Prices tab shows the base supermarket price and the margin over the middleman price', async () => {
    await admin.goto(`/supermarkets/accounts/${id}?tab=prices`)
    await expect(admin.text(`These prices apply to both shops billed to ${account}, except where a shop has its own.`, true)).toBeVisible()
    const r = row(admin.page, product)
    await expect(r).toContainText(`Linked distributor ${linked}: middleman price ${naira(dist)}. Margin ${naira(400000)} per carton.`)
    const sm = cell(r, `Supermarket price for ${product}`)
    await sm.getByLabel('Own price', { exact: true }).check()
    await sm.getByLabel(`Supermarket price for ${product} (₦)`).fill(String((dist - 10000) / 100))
    await expect(r).toContainText(`No margin: the price is ${naira(10000)} below the middleman price, so ${linked} earns nothing on this size.`)
    await sm.getByLabel(`Supermarket price for ${product} (₦)`).fill(String((dist + 300000) / 100))
    await admin.button('Save prices', true).click()
    await expect(admin.text(savedFor(account), true)).toBeVisible()
    await expect.poll(() => own(`variant_id = '${variant}' and sm_account_id = '${id}'`)).toBe(`supermarket=${String(dist + 300000)}`)
  })

  await step('Under Shops, one shop gets its own price; the other keeps the head office price', async () => {
    await admin.goto(`/supermarkets/accounts/${id}`)
    const shops = admin.page.locator('.shop-prices')
    await expect(shops.getByRole('listitem')).toHaveText([/Head office prices/, /Head office prices/])
    await shops.getByRole('listitem').first().getByRole('button', { name: /^Set prices/ }).click()
    const r = row(admin.page, product)
    const sm = cell(r, `Supermarket price for ${product}`)
    await expect(sm).toContainText(`Head office's own price ${naira(dist + 300000)}`)
    await expect(sm.getByLabel('Head office price', { exact: true })).toBeChecked()
    await sm.getByLabel('Own price for this shop', { exact: true }).check()
    await sm.getByLabel(`Supermarket price for ${product} (₦)`).fill(String((dist + 200000) / 100))
    await admin.button('Save prices', true).click()
    await expect(shops.getByRole('listitem')).toHaveText([/Own price: 1 size/, /Head office prices/])
    expect(own(`variant_id = '${variant}' and outlet_id in ('${first}', '${second}')`)).toBe(`supermarket=${String(dist + 200000)}`)
    await admin.goto(`/supermarkets/accounts/${id}?tab=prices`)
    await expect(admin.text('1 shop has its own price for 1 size: see it under Shops.')).toBeVisible()
    await admin.fits()
  })
})
