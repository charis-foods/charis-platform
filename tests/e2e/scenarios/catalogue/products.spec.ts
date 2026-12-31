import { randomUUID } from 'node:crypto'
import { catalogue } from '../../framework/catalogue'
import { png } from '../../framework/data'
import { expect, test } from '../../framework/fixtures'
import { photoLoaded } from '../../framework/layout'
import { people } from '../../framework/people'
import { step } from '../../framework/step'
import { adminUrl } from '../../framework/urls'
import { portalApp } from '../../pages/portal/app'

// Part P, PR 2 (PRD FR-75): a product, its picked size and pack and its prices in one Save, then on sale in the portal.
test('products: add a product with a picked size, pack and price in one Save, then distributors see it', async ({ admin }) => {
  const name = `Test product ${randomUUID().slice(0, 8)}`
  catalogue.retireAfter(name)
  await admin.as()
  const products = admin.products
  const first = products.size(/^(New size|1 litre bottle)$/)

  await step('An empty Save marks what is needed and saves nothing', async () => {
    await products.open()
    await admin.link('+ Add a product').click()
    await expect(admin.page).toHaveURL(`${adminUrl}/products/new`)
    await products.save.click()
    await expect(admin.text('Enter the name', true)).toBeVisible()
    await expect(admin.text('Enter the group', true)).toBeVisible()
    await expect(first.getByText('Enter the amount, for example 500')).toBeVisible()
    await expect(admin.text('Check the marked fields. Nothing was saved.', true)).toBeVisible()
  })

  await step('The size and pack are picked, and their words are written', async () => {
    await admin.field('Name', true).fill(name)
    await admin.field('Group', true).fill('Tests')
    await admin.field('Photo (JPG or PNG)').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: png })
    await expect(admin.text('Uploaded. Press Save product to use it.', true)).toBeVisible()
    await first.getByLabel('Amount').fill('1')
    await first.getByLabel('Measure').selectOption('litre')
    await first.getByLabel('Container').selectOption('bottle')
    await expect(first.locator('.shows').first()).toContainText('1 litre bottle')
    await first.getByLabel('Sold as').selectOption('carton')
    await first.getByLabel('How many inside').fill('12')
    await expect(first.locator('.shows').nth(1)).toContainText('Carton of 12 bottles')
    await first.getByLabel('Sold as').selectOption('unit')
    await expect(first.getByLabel('How many inside')).toHaveCount(0)
    await expect(first.locator('.shows').nth(1)).toContainText('One bottle')
    await first.getByLabel('Sold as').selectOption('carton')
    await first.getByLabel('How many inside').fill('12')
    await first.getByLabel('Smallest order').fill('2')
    await first.getByLabel('Wholesale price (₦)').fill('₦1,999.15')
    await first.getByLabel('On sale').check()
    await admin.products.fits()
  })

  await step('One Save saves the product, the size and its price, and puts it on sale', async () => {
    await products.save.click()
    await expect(admin.text('Saved. New orders use these prices. Invoices already issued don\'t change.', true)).toBeVisible()
    await expect(admin.page).toHaveURL(new RegExp(`${adminUrl}/products/[0-9a-f-]{36}$`))
    const size = products.size('1 litre bottle')
    await expect(size.getByText('On sale', { exact: true }).first()).toBeVisible()
    await expect.poll(() => catalogue.variantAvailable(name)).toBe('t')
    await expect.poll(() => catalogue.shown(name)).toBe('t')
    expect(catalogue.prices(name)).toBe('199915 199915')
    await expect(size.getByText(/^Last changed .* by /)).toBeVisible()
  })

  await step('A size ticked On sale without its pack is saved off sale, saying what it needs', async () => {
    await admin.button('+ Add a size').click()
    const second = admin.page.locator('fieldset.size-block').nth(1)
    await second.getByLabel('Amount').fill('500')
    await second.getByLabel('Measure').selectOption('ml')
    await second.getByLabel('Container').selectOption('bottle')
    await second.getByLabel('Wholesale price (₦)').fill('900')
    await second.getByLabel('On sale').check()
    await products.save.click()
    await expect(admin.text('Saved, but 1 size is not on sale yet. See the fields marked below.', true)).toBeVisible()
    const saved = products.size('500 ml bottle')
    await expect(saved.getByText('Needed before it can go on sale.').first()).toBeVisible()
    await expect(saved.getByText('Not on sale', { exact: true })).toBeVisible()
    await expect(saved.getByLabel('On sale')).not.toBeChecked()
  })

  await step('A delivery restriction is saved when ticked', async () => {
    await products.size('1 litre bottle').getByLabel('FCT').click()
    await expect.poll(() => catalogue.restrictions(name)).toBe('1')
  })

  await step('The list shows the product on sale for one of its two sizes, and the price history has it', async () => {
    await products.open()
    await expect(products.row(name).getByRole('cell')).toHaveText(['2', 'None', 'On sale: 1 of 2 sizes'])
    await products.history()
    await admin.field('Product', true).selectOption({ label: name })
    await expect(admin.page.getByRole('region', { name: 'Price history table' })).toContainText(`${name}, 1 litre bottle`)
    await products.fits()
  })

  const portal = portalApp(admin.page)
  await portal.signIn.as(await people.distributor(), 'Welcome back, Ada Test')
  await portal.products.open()
  await portal.products.search(name)
  await expect(portal.text('₦1,999.15 per carton')).toBeVisible()
  await expect(portal.text('Carton of 12')).toBeVisible()
  await expect(portal.page.locator('.variant').filter({ hasText: '500 ml bottle' })).toContainText('Currently unavailable. Check back soon.')
  await expect.poll(() => photoLoaded(portal.page.locator('.product-photo img'))).toBe(true)
  await portal.fits()
})
