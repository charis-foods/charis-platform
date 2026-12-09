import { randomUUID } from 'node:crypto'
import { catalogue } from '../../framework/catalogue'
import { png } from '../../framework/data'
import { expect, test } from '../../framework/fixtures'
import { photoLoaded } from '../../framework/layout'
import { people } from '../../framework/people'
import { portalApp } from '../../pages/portal/app'

test('products: add, image, variant, price, restriction, show to distributors', async ({ admin }) => {
  const name = `Test product ${randomUUID().slice(0, 8)}`
  catalogue.retireAfter(name)
  await admin.as()
  const settings = admin.settings
  await settings.open('products')
  const add = settings.panel('Add product')
  await add.getByRole('button', { name: 'Add product' }).click()
  await expect(add.locator('.field-error')).toHaveText(['Enter the name', 'Enter the category'])
  await add.getByLabel('Product name').fill(name)
  await add.getByLabel('Category').fill('Tests')
  await add.getByLabel('Image (JPG or PNG)').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: png })
  await expect(add.getByText('Uploaded. Press Save to use it.')).toBeVisible()
  await add.getByRole('button', { name: 'Add product' }).click()
  await expect(settings.text('Saved.', true)).toBeVisible()
  const product = settings.product(name)
  await product.locator('summary').click()
  await product.getByLabel('Size or variant').fill('1 kg')
  await product.getByRole('button', { name: 'Add variant' }).click()
  await expect(product.locator('legend').filter({ hasText: '1 kg' })).toBeVisible()
  const variant = settings.variant(product, '1 kg')
  const rules = async (): Promise<void> => {
    await variant.getByLabel('Sold per').selectOption('carton')
    await variant.getByLabel('Units in each').fill('12')
    await variant.getByLabel('Minimum').fill('2')
    await variant.getByLabel('Step').fill('2')
    await variant.getByLabel('Available to order').check()
    await variant.getByRole('button', { name: 'Save ordering rules for 1 kg' }).click()
  }
  const row = settings.price(name, '1 kg')
  const price = async (value: string): Promise<void> => {
    await row.getByLabel(`Distributor price for ${name}, 1 kg (₦)`).fill(value)
    await row.getByRole('button', { name: `Save distributor price for ${name}, 1 kg` }).click()
  }
  await rules()
  await expect(variant.getByText('Set a distributor price first')).toBeVisible()
  await variant.getByRole('link', { name: 'Prices' }).click()
  await expect(row).toContainText('Not set yet.')
  await price('19.999')
  await expect(row.getByText('Enter the price in naira')).toBeVisible()
  await price('0')
  await expect(row.getByText('Enter the price in naira')).toBeVisible()
  await price('₦1,999.15')
  await expect(row.getByText('Now ₦1,999.15')).toBeVisible()
  await settings.fits()
  await settings.open('products')
  await product.locator('summary').click()
  await rules()
  await expect.poll(() => catalogue.variantAvailable(name)).toBe('t')
  await variant.getByLabel('FCT').click()
  await expect.poll(() => catalogue.restrictions(name)).toBe('1')
  await product.getByLabel('Shown to distributors').check()
  await product.getByRole('button', { name: 'Save product' }).click()
  await expect.poll(() => catalogue.shown(name)).toBe('t')
  await settings.fits()
  await settings.open('history')
  const priced = admin.page.getByRole('row').filter({ hasText: `Distributor price: ${name}, 1 kg` }).first()
  await expect(priced).toContainText('Distributor price: ₦1,999.15')
  await expect(priced.getByRole('cell').nth(3)).toHaveText('None')
  await expect(admin.page.getByRole('row').filter({ hasText: `Variant: ${name}, 1 kg` }).first()).toContainText('Sold per: Carton')
  await expect(admin.page.getByRole('region', { name: 'Change history table' }).getByRole('row').filter({ hasText: name })).not.toContainText([/price kobo|variant id|[0-9a-f]{8}-[0-9a-f]{4}-/])
  await settings.fits()
  const portal = portalApp(admin.page)
  await portal.signIn.as(await people.distributor(), 'Welcome back, Ada Test')
  await portal.products.open()
  await portal.products.search(name)
  await expect(portal.text('₦1,999.15 per carton')).toBeVisible()
  await expect(portal.text('Carton of 12')).toBeVisible()
  await expect.poll(() => photoLoaded(portal.page.locator('.product-photo img'))).toBe(true)
  await portal.fits()
})
