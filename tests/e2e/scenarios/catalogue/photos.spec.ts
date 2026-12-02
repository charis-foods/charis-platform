import { randomUUID } from 'node:crypto'
import { png } from '../../framework/data'
import { catalogue } from '../../framework/catalogue'
import { expect, test } from '../../framework/fixtures'
import { box, expectPhoto, photoLoaded } from '../../framework/layout'

test('every website product shows its photo, and an unknown product shows an empty box', async ({ portal }) => {
  const mark = randomUUID().slice(0, 8)
  const unknown = `Test product ${mark}`
  const named = [['Multi Grain Cereal', /\/multigrain1/], ['  multi grain WHOLE meal ', /\/wholemeal1/]] as const
  for (const name of [...named.map(([n]) => n), unknown]) catalogue.addProduct(name, mark)
  await portal.asNewDistributor()
  const shop = portal.products
  await shop.open()
  await expectPhoto(shop.photo('Premium Date Fruit Syrup'), /\/syrup1/)
  await expectPhoto(shop.photo('Oats Cereal Mix'), /\/oats1/)
  await expectPhoto(shop.photo('Dates Seed Tea'), /\/datesseed/)
  for (const [name, file] of named) await expectPhoto(shop.photo(name.trim()), file)
  const empty = shop.photo(unknown)
  await expect(empty).toBeVisible()
  await expect(empty.locator('img')).toHaveCount(0)
  await expect(empty).toHaveCSS('background-color', 'rgb(255, 246, 214)')
  const [frame, whole] = [await box(empty), await box(empty.locator('xpath=..'))]
  expect(frame.height).toBe(220)
  expect(frame.width).toBeCloseTo(whole.width - 2, 0)
  expect(frame.y).toBeCloseTo(whole.y + 1, 0)
  for (const each of await shop.page.locator('.product .quantity').all()) expect(await each.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true)
  await shop.fits()
})

test('a photo staff upload replaces the website photo on the card and in the cart', async ({ portal, staff }) => {
  const mark = randomUUID().slice(0, 8)
  const product = catalogue.addProduct('Multi Grain Cereal', mark)
  const variant = catalogue.addVariant(product, mark, 100000)
  const who = await portal.asNewDistributor()
  catalogue.addToCart(who.distributorId, variant, 1)
  await portal.products.open()
  await expectPhoto(portal.products.photo('Multi Grain Cereal'), /\/multigrain1/)
  await staff.as()
  await staff.settings.open('products')
  const row = staff.settings.product('Multi Grain Cereal')
  await row.locator('summary').click()
  await row.getByLabel('Image (JPG or PNG)').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: png })
  await expect(row.getByText('Uploaded. Press Save to use it.')).toBeVisible()
  await row.getByRole('button', { name: 'Save product' }).click()
  await expect.poll(() => catalogue.hasImage(product)).toBe('t')
  const uploaded = new RegExp(`/product-images/${catalogue.imagePath(product)}$`)
  await portal.reload()
  await expect(portal.products.photo('Multi Grain Cereal').locator('img')).toHaveAttribute('src', uploaded)
  await expect.poll(() => photoLoaded(portal.products.photo('Multi Grain Cereal').locator('img'))).toBe(true)
  await portal.cart.open()
  const line = portal.cart.lines.locator('.photo img')
  await expect(line).toHaveAttribute('src', uploaded)
  await expect.poll(() => photoLoaded(line)).toBe(true)
})
