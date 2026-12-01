import { sql } from '../../../auth/local'
import { fits, isPhone } from '../../support/checks'
import { beside, box, ordered, portal } from '../../support/money'
import { expect, test } from '../../support/test'
import { png, receipt } from '../../support/world'

test('pay: the order is named, the steps are beside the form, and files can be dropped', async ({ page }) => {
  const { id, number, dealer } = await ordered(page)
  await page.goto(`${portal}/orders/${id}/pay`)
  const summary = page.locator('.pay-summary')
  await expect(summary.locator('dd')).toHaveText([number.replace('INV', 'ORD'), number, '₦102,500.00', `${dealer} ${number}`])
  await expect(summary).toHaveCSS('background-color', 'rgb(255, 246, 214)')
  const steps = page.getByRole('complementary', { name: 'What happens next' })
  await expect(steps.locator('li strong')).toHaveText(['Payment under review', 'Payment confirmed', 'Delivery date set'])
  await expect(steps).toContainText('At least 7 days after confirmation.')
  await beside(page, page.locator('form'), steps)
  const [amount, date] = [await box(page.getByLabel('Amount you paid (₦)')), await box(page.getByLabel('Date of payment'))]
  expect(Math.abs(amount.y - date.y) < 4).toBe(!isPhone(page))
  const input = page.getByLabel('Receipt or proof of transfer')
  await input.focus()
  await expect(page.locator('.picker')).toHaveCSS('outline-style', 'solid')
  await input.setInputFiles(receipt())
  const files = page.getByRole('list', { name: 'Your files' })
  await expect(files.getByText('Uploaded', { exact: true })).toHaveCount(1)
  const dropped = await page.evaluateHandle((bytes) => {
    const data = new DataTransfer()
    data.items.add(new File([new Uint8Array(bytes)], 'dropped.png', { type: 'image/png' }))
    return data
  }, [...png])
  await page.locator('.picker').dispatchEvent('drop', { dataTransfer: dropped })
  await expect(files.getByText('dropped.png', { exact: false })).toBeVisible()
  await expect(files.getByText('Uploaded', { exact: true })).toHaveCount(2)
  await fits(page)
  await page.getByRole('button', { name: 'Remove dropped.png' }).click()
  await expect(files.getByRole('listitem')).toHaveCount(1)
})

test('pay: a missing receipt marks the picker, and the Charis message is shown', async ({ page }) => {
  const { id } = await ordered(page)
  sql(`update public.orders set status = 'payment_needs_attention', attention_category = 'no_payment_found', attention_message = 'Please check the date' where id = '${id}'`)
  await page.goto(`${portal}/orders/${id}/pay`)
  await expect(page.locator('.message')).toHaveText("We can't find your payment. If you have paid, do not pay again: send another receipt. If you have not paid, pay ₦102,500.00 to this exact account by bank transfer outside this site, then tell us.")
  await expect(page.getByText('From Charis: Please check the date')).toBeVisible()
  await page.getByRole('button', { name: 'Submit payment' }).click()
  await expect(page.getByText('Add 1 to 3 files, and wait until each is uploaded')).toBeVisible()
  await expect(page.locator('.picker')).toHaveCSS('border-top-color', 'rgb(198, 40, 40)')
})
