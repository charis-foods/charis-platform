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
  await staff.goto(`/products/${product}`)
  await staff.field('Name', true).fill(after)
  await staff.products.size('1 kg').getByLabel('Wholesale price (₦)').fill('2,000')
  await staff.products.save.click()
  await staff.products.confirm.getByLabel('Reason for the 1 change to saved prices').fill('Price went up')
  await staff.products.confirm.getByRole('button', { name: 'Yes, save these prices' }).click()
  await expect(staff.text('Saved. New orders use these prices. Invoices already issued don\'t change.', true)).toBeVisible()
  await expect.poll(() => catalogue.productName(product)).toBe(after)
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
