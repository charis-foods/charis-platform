import { fits } from '../../support/checks'
import { sql } from '../../../auth/local'
import { placed, portal } from '../../support/orders'
import { expect, test } from '../../support/test'
import { receipt } from '../../support/world'

test('reporting a payment: every wrong field is named, and bad files are refused', async ({ page }) => {
  const { id } = await placed(page)
  await page.goto(`${portal}/orders/${id}/pay`)
  await page.getByRole('button', { name: 'Submit payment' }).click()
  await expect(page.locator('.field-error')).toHaveText(['Add 1 to 3 files, and wait until each is uploaded', 'Enter the amount you paid, in naira', 'Enter the date you paid, not in the future', 'Enter the name on the account that sent the money'])
  await fits(page)
  await page.getByLabel('Receipt or proof of transfer').setInputFiles({ name: 'photo.heic', mimeType: 'image/heic', buffer: Buffer.from('x') })
  await expect(page.getByText("photo.heic couldn't be added. Use PDF, JPG or PNG. On an iPhone, take a screenshot of the receipt and choose that.")).toBeVisible()
  await page.getByLabel('Receipt or proof of transfer').setInputFiles({ name: 'big.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(10 * 1024 * 1024 + 1) })
  await expect(page.getByText("big.pdf couldn't be added.", { exact: false })).toBeVisible()
  await page.getByLabel('Receipt or proof of transfer').setInputFiles([receipt('1.png'), receipt('2.png'), receipt('3.png'), receipt('4.png')])
  await expect(page.getByText("4.png couldn't be added. You can send up to 3 files.")).toBeVisible()
  await expect(page.getByRole('list', { name: 'Your files' }).getByRole('listitem')).toHaveCount(3)
  await expect(page.getByText('Uploaded', { exact: true })).toHaveCount(3)
  await page.getByRole('button', { name: 'Remove 2.png' }).click()
  await expect(page.getByRole('list', { name: 'Your files' }).getByRole('listitem')).toHaveCount(2)
  await page.getByLabel('Amount you paid (₦)').fill('12.345')
  await page.getByRole('button', { name: 'Submit payment' }).click()
  await expect(page.getByText('Enter the amount you paid, in naira')).toBeVisible()
  expect(sql(`select count(*) from public.payment_submissions where order_id = '${id}'`)).toBe('0')
})
