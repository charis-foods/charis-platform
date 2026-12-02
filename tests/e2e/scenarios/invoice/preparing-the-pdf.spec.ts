import { restoreVault } from '../../../auth/local'
import { seededBank } from '../../framework/data'
import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'

test('an invoice read half before and half after its PDF is ready still appears by itself', async ({ portal }) => {
  const { id } = await portal.withPlacedOrder()
  let first = true
  await portal.page.route('**/rest/v1/my_orders*', async (route) => {
    const response = await route.fetch()
    const body = await response.text()
    await route.fulfill({ response, body: first && route.request().url().includes(id) ? body.replace('"wording":"awaiting_payment"', '"wording":"preparing"') : body })
    if (route.request().url().includes(id)) first = false
  })
  await portal.invoice(id).open()
  await expect(portal.main).toContainText(seededBank.accountNumber)
})

test('a PDF that was not made is hidden until Retry makes it', async ({ portal }) => {
  db.breakFunction('invoice_pdf_url')
  await portal.asNewDistributor()
  await portal.products.open()
  await portal.products.add()
  await portal.cart.open()
  await portal.cart.placeOrder()
  await expect(portal.text('Preparing your invoice', true)).toBeVisible()
  await expect(portal.main).not.toContainText(seededBank.accountNumber)
  await portal.fits()
  restoreVault('invoice_pdf_url')
  await portal.button('Retry').click()
  await expect(portal.button('Download invoice (PDF)')).toBeVisible({ timeout: 30_000 })
  await expect(portal.main).toContainText(seededBank.accountNumber)
})
