import { fits } from '../../support/checks'
import { restoreVault, setVault } from '../../../auth/local'
import { addAndPlace, buyer, placed, portal, ready } from '../../support/orders'
import { expect, test } from '../../support/test'

test('an invoice read half before and half after its PDF is ready still appears by itself', async ({ page }) => {
  const { id } = await placed(page)
  let first = true
  await page.route('**/rest/v1/my_orders*', async (route) => {
    const response = await route.fetch()
    const body = await response.text()
    await route.fulfill({ response, body: first && route.request().url().includes(id) ? body.replace('"wording":"awaiting_payment"', '"wording":"preparing"') : body })
    if (route.request().url().includes(id)) first = false
  })
  await page.goto(`${portal}/orders/${id}/invoice`)
  await expect(page.locator('main')).toContainText('0000000000')
})

test('a PDF that was not made is hidden until Retry makes it', async ({ page }) => {
  try {
    setVault('invoice_pdf_url', 'http://supabase_kong_charis:9/none')
    await buyer(page)
    await addAndPlace(page)
    await expect(page.getByText('Preparing your invoice', { exact: true })).toBeVisible()
    await expect(page.locator('main')).not.toContainText('0000000000')
    await fits(page)
  } finally {
    restoreVault('invoice_pdf_url')
  }
  await page.getByRole('button', { name: 'Retry' }).click()
  await ready(page)
  await expect(page.locator('main')).toContainText('0000000000')
})
