import { randomUUID } from 'node:crypto'
import { sql } from '../../auth/local'
import { expect, test } from '../framework/fixtures'
import { outletsDb } from '../framework/outlets'
import { people } from '../framework/people'
import { step } from '../framework/step'
import { smDb } from '../framework/supermarkets'

// Part P, PR 5 (PRD §P10, DESIGN §P8): staff give a supermarket and one of its shops their own prices, then enter an
// order for each; each line uses the price that shop pays, says "Own price", and the margin uses the middleman price.

const unique = (words: string): string => `${words} ${randomUUID().slice(0, 8)}`
const naira = (kobo: number): string => new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(kobo / 100)

test('orders for a head office shop and for a shop with its own price each use the price that shop pays', async ({ admin }) => {
  const variant = smDb.setPrices()
  const product = sql(`select p.name || ', ' || v.label from public.product_variants v join public.products p on p.id = v.product_id where v.id = '${variant}'`)
  const middleman = Number(sql(`select price_kobo from public.variant_mm_prices where variant_id = '${variant}'`))
  const who = await people.distributor()
  const town = outletsDb.town('Rivers', unique('Ordertown'))
  const account = unique('E2E Price Head Office')
  smDb.forget(account)
  const [first, second] = [smDb.shop(town, unique('E2E Price First')), smDb.shop(town, unique('E2E Price Second'))]
  smDb.seedOrder(account, first, { distributor: who.distributorId })
  sql(`update public.sm_accounts set billing_mode = 'head_office' where name = '${account}';
    insert into public.sm_branches (outlet_id, account_id, distributor_id, linked_since, created_at, updated_at) select '${second}', id, '${who.distributorId}', now(), now(), now() from public.sm_accounts where name = '${account}'`)
  const id = sql(`select id from public.sm_accounts where name = '${account}'`)
  const [headPrice, shopPrice] = [middleman + 300000, middleman + 200000]
  const lineOf = (shop: string): string => sql(`select l.sm_unit_price_kobo || ' ' || l.price_source || ' ' || l.dist_unit_price_kobo from public.sm_order_lines l join public.sm_orders o on o.id = l.order_id where o.outlet_id = '${shop}' and l.variant_id = '${variant}' order by o.created_at desc limit 1`)
  await admin.as()

  await step('Staff give the head office its own price, and the second shop its own', async () => {
    await admin.goto(`/supermarkets/accounts/${id}?tab=prices`)
    const sm = admin.page.getByRole('group', { name: `Supermarket price for ${product}` })
    await sm.getByLabel('Own price', { exact: true }).check()
    await sm.getByLabel(`Supermarket price for ${product} (₦)`).fill(String(headPrice / 100))
    await admin.button('Save prices', true).click()
    await expect(admin.text(`Saved. New orders for ${account} use these prices. Invoices already issued don't change.`, true)).toBeVisible()
    await admin.goto(`/supermarkets/accounts/${id}`)
    await admin.page.locator('.shop-prices').getByRole('listitem').filter({ hasText: 'E2E Price Second' }).getByRole('button', { name: /^Set prices/ }).click()
    const shop = admin.page.getByRole('group', { name: `Supermarket price for ${product}` })
    await shop.getByLabel('Own price for this shop', { exact: true }).check()
    await shop.getByLabel(`Supermarket price for ${product} (₦)`).fill(String(shopPrice / 100))
    await admin.button('Save prices', true).click()
    await expect(admin.page.locator('.shop-prices').getByRole('listitem').filter({ hasText: 'E2E Price Second' })).toContainText('Own price: 1 size')
  })

  for (const [shop, price, name] of [[first, headPrice, 'the first shop pays the head office price'], [second, shopPrice, 'the second shop pays its own price']] as const) {
    await step(`An order: ${name}`, async () => {
      await admin.goto('/supermarkets/orders/new')
      await admin.button('Start again').click()
      await admin.field('Account', true).selectOption(id)
      await admin.field('Branch', true).selectOption(shop)
      await admin.field('Product and size').selectOption(variant)
      await admin.field('Quantity').fill('2')
      const row = admin.main.locator('.sm-products')
      await expect(row).toContainText(`${naira(price)} each`)
      await expect(row.getByText('Own price', { exact: true })).toBeVisible()
      await expect(admin.main.getByRole('row', { name: /Distributor margin/ })).toContainText(naira((price - middleman) * 2))
      await admin.confirm('Save and issue invoice', 'Yes, issue the invoice')
      await expect(admin.page).toHaveURL(/\/supermarkets\/orders\/[0-9a-f-]{36}$/)
      expect(lineOf(shop)).toBe(`${String(price)} own ${String(middleman)}`)
      await expect(admin.main.getByText('Own price', { exact: true }).first()).toBeVisible()
    })
  }

  await step('A price below the middleman price shows the no-margin warning before saving', async () => {
    await admin.goto(`/supermarkets/accounts/${id}?tab=prices`)
    const sm = admin.page.getByRole('group', { name: `Supermarket price for ${product}` })
    await sm.getByLabel(`Supermarket price for ${product} (₦)`).fill(String((middleman - 10000) / 100))
    await admin.button('Save prices', true).click()
    const confirm = admin.page.locator('.confirm-prices')
    await confirm.getByLabel('Reason for the 1 change to saved prices').fill('Clearance')
    await confirm.getByRole('button', { name: 'Yes, save these prices' }).click()
    await expect(admin.text(`Saved. New orders for ${account} use these prices. Invoices already issued don't change.`, true)).toBeVisible()
    await admin.goto('/supermarkets/orders/new')
    await admin.button('Start again').click()
    await admin.field('Account', true).selectOption(id)
    await admin.field('Branch', true).selectOption(first)
    await admin.field('Product and size').selectOption(variant)
    await admin.field('Quantity').fill('1')
    await expect(admin.main.getByText(/^No margin on .+: the price is .+ below the middleman price, so .+ earns nothing on this size\.$/)).toBeVisible()
    await admin.fits()
  })
})
