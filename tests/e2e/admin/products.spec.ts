import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { sql } from '../../auth/local'
import { catalogue } from '../framework/catalogue'
import { expect, test } from '../framework/fixtures'
import { step } from '../framework/step'
import { adminUrl } from '../framework/urls'

// Part P, PR 2: the Products section (PRD FR-75 and FR-80; DESIGN §P2, §P5 and §P6).

const newProduct = (prefix: string): Readonly<{ name: string; variantId: string }> => {
  const name = `${prefix} ${randomUUID().slice(0, 8)}`
  catalogue.retireAfter(name)
  const variantId = catalogue.addVariant(catalogue.addProduct(name, 'Tests'), '1 kg', 100000)
  catalogue.dropSmPriceAfter(variantId)
  return { name, variantId }
}

test('Products is in the top menu, and the old Settings addresses open it', async ({ admin }) => {
  const { name } = newProduct('Menu product')
  await admin.as()
  for (const path of ['/settings/products', '/settings/prices', '/supermarkets/prices']) {
    await admin.goto(path)
    await expect(admin.page).toHaveURL(`${adminUrl}/products`)
  }
  await expect(admin.page.getByRole('navigation', { name: 'Settings sections' })).toHaveCount(0)
  await expect(admin.page.getByRole('navigation', { name: 'Products' }).getByRole('link')).toHaveText(['Products', 'Price history'])
  const row = admin.products.row(name)
  await expect(row.getByRole('cell')).toHaveText(['1', 'None', 'On sale'])
  await admin.goto('/settings')
  const sections = admin.page.getByRole('navigation', { name: 'Settings sections' })
  await expect(sections).toContainText('General')
  await expect(sections).not.toContainText('Products')
  await expect(sections).not.toContainText('Prices')
  await admin.products.fits()
})

test('two saved prices change together with one reason, and the record and CSV keep it', async ({ admin }) => {
  const { name, variantId } = newProduct('Reason product')
  await admin.as()
  await admin.products.openProduct(name)
  const size = admin.products.size('1 kg')
  const confirm = admin.products.confirm

  await step('The size shows its three base prices, and a first supermarket price needs no reason', async () => {
    await expect(size.getByLabel('Wholesale price (₦)')).toHaveValue('1000.00')
    await expect(size.getByLabel('Middleman price (₦)')).toHaveValue('1000.00')
    await expect(size.getByLabel('Supermarket price (₦)')).toHaveValue('')
    await size.getByLabel('Supermarket price (₦)').fill('1,400')
    await admin.products.save.click()
    await expect(admin.text('Saved. New orders use these prices. Invoices already issued don\'t change.', true)).toBeVisible()
    await expect.poll(() => catalogue.prices(name)).toBe('100000 100000 140000')
  })

  await step('A wrong price is marked beside its box and nothing is saved', async () => {
    await size.getByLabel('Wholesale price (₦)').fill('19.999')
    await admin.products.save.click()
    await expect(size.getByText('Enter a price above ₦0, in naira and kobo.')).toBeVisible()
    await size.getByLabel('Wholesale price (₦)').fill('0')
    await admin.products.save.click()
    await expect(size.getByText('Enter a price above ₦0, in naira and kobo.')).toBeVisible()
    expect(catalogue.prices(name)).toBe('100000 100000 140000')
  })

  await step('Changing two saved prices asks once, in place, for one reason', async () => {
    await size.getByLabel('Wholesale price (₦)').fill('1,100')
    await size.getByLabel('Middleman price (₦)').fill('1,050')
    await admin.products.save.click()
    await expect(confirm.getByRole('heading')).toHaveText(`Save 2 price changes for ${name}?`)
    await expect(confirm.getByRole('row')).toHaveText([/Product.*Kind.*Now.*New/, /Wholesale.*₦1,000\.00.*₦1,100\.00.*Change/, /Middleman.*₦1,000\.00.*₦1,050\.00.*Change/])
    await confirm.getByRole('button', { name: 'Yes, save these prices' }).click()
    await expect(confirm.getByText('Give a reason for the change.')).toBeVisible()
    expect(catalogue.prices(name)).toBe('100000 100000 140000')
    await confirm.getByLabel('Reason for the 2 changes to saved prices').fill('New price list from January')
    await confirm.getByRole('button', { name: 'Yes, save these prices' }).click()
    await expect(admin.text('Saved. New orders use these prices. Invoices already issued don\'t change.', true)).toBeVisible()
    await expect.poll(() => catalogue.prices(name)).toBe('110000 105000 140000')
    await expect(size.getByText(/^Last changed .* by /)).toBeVisible()
    await admin.products.fits()
  })

  await step('Price history lists each change with its reason, and downloads as a CSV', async () => {
    await admin.products.history()
    await admin.field('Product', true).selectOption({ label: name })
    const table = admin.page.getByRole('region', { name: 'Price history table' })
    await expect(table.getByRole('row')).toHaveCount(4)
    await expect(table.getByRole('row').nth(1)).toContainText('New price list from January')
    await expect(table).toContainText('Base')
    await expect(table.getByRole('row').filter({ hasText: 'Supermarket' })).toContainText('None')
    const download = admin.page.waitForEvent('download')
    await admin.button('Download CSV').click()
    const file = readFileSync(await (await download).path(), 'utf8')
    expect(file).toContain('"Reason"')
    expect(file).toContain('"New price list from January"')
    expect(file).toContain('1100.00')
    expect(file.split('\r\n')).toHaveLength(4)
    await admin.field('Kind', true).selectOption({ label: 'Middleman' })
    await expect(table.getByRole('row')).toHaveCount(2)
    await admin.products.fits()
  })
  expect(sql(`select count(*) from public.price_changes where variant_id = '${variantId}' and reason = 'New price list from January'`)).toBe('2')
})

test('a product changed by another admin after the page opened is refused and reloaded, then saves again', async ({ admin }) => {
  const { name, variantId } = newProduct('Stale product')
  await admin.as()
  await admin.products.openProduct(name)
  const size = admin.products.size('1 kg')
  await size.getByLabel('Smallest order').fill('6')
  sql(`update public.product_variants set min_qty = 9, version = version + 1 where id = '${variantId}'`)
  await admin.products.save.click()
  await expect(admin.text('Someone changed this product since you opened it. It has been reloaded. Nothing was saved. Make your changes again.', true)).toBeVisible()
  await expect(size.getByLabel('Smallest order')).toHaveValue('9')
  await size.getByLabel('Smallest order').fill('6')
  await admin.products.save.click()
  await expect(admin.text('Saved. New orders use these prices. Invoices already issued don\'t change.', true)).toBeVisible()
  await expect.poll(() => sql(`select min_qty from public.product_variants where id = '${variantId}'`)).toBe('6')
})
