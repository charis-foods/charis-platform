import { randomUUID } from 'node:crypto'
import { catalogue } from '../../framework/catalogue'
import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'

test('renaming and repricing a product later leaves an existing order and its invoice as they were', async ({ portal, staff }) => {
  const mark = randomUUID().slice(0, 8)
  const before = `Changing product ${mark}`
  const after = `Renamed product ${mark}`
  const product = catalogue.addProduct(before, mark)
  catalogue.addVariant(product, '1 kg', 100000)
  await portal.asNewDistributor()
  await portal.products.open()
  await portal.products.search(mark)
  await expect(portal.text('₦1,000.00 per carton')).toBeVisible()
  await portal.products.add(`${before}, 1 kg`)
  await portal.cart.open()
  const id = await portal.cart.placeOrder()
  const invoice = portal.invoice(id)
  await invoice.waitForPdf()
  const issued = db.invoice(id)
  await expect(invoice.main).toContainText(before)
  await expect(invoice.main).toContainText('₦1,000.00')
  await staff.as()
  await staff.settings.open('products')
  const row = staff.settings.product(before)
  await row.locator('summary').click()
  await row.getByLabel('Product name').fill(after)
  await row.getByRole('button', { name: 'Save product' }).click()
  await expect.poll(() => catalogue.productName(product)).toBe(after)
  await staff.settings.open('prices')
  const edited = staff.settings.price(after, '1 kg')
  await edited.getByLabel(`Distributor price for ${after}, 1 kg (₦)`).fill('2,000')
  await edited.getByRole('button', { name: `Save distributor price for ${after}, 1 kg` }).click()
  await expect(edited.getByText('Now ₦2,000.00')).toBeVisible()
  for (const path of [`/orders/${id}/invoice`, `/orders/${id}`]) {
    await portal.goto(path)
    await expect(portal.main).toContainText(before)
    await expect(portal.main).toContainText('₦1,000.00')
    await expect(portal.main).not.toContainText(after)
    await expect(portal.main).not.toContainText('₦2,000.00')
  }
  expect(db.invoice(id)).toBe(issued)
  expect(db.invoices(id)).toBe('1')
  await portal.products.open()
  await portal.products.search(mark)
  await expect(portal.page.getByRole('heading', { name: after })).toBeVisible()
  await expect(portal.text('₦2,000.00 per carton')).toBeVisible()
})
