import { png, receipt } from '../../framework/data'
import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'
import { beside, box, isPhone } from '../../framework/layout'

test('pay: the order is named, the steps are beside the form, and files can be dropped', async ({ portal }) => {
  const { who, id } = await portal.withOrderReady()
  const [number, dealer] = [db.invoiceNumber(id), db.dealerRef(who.email)]
  const pay = portal.pay(id)
  await pay.open()
  const summary = pay.page.locator('.pay-summary')
  await expect(summary.locator('dd')).toHaveText([number.replace('INV', 'ORD'), number, '₦102,500.00', `${dealer} ${number}`])
  await expect(summary).toHaveCSS('background-color', 'rgb(255, 246, 214)')
  const steps = pay.page.getByRole('complementary', { name: 'What happens next' })
  await expect(steps.locator('li strong')).toHaveText(['Payment under review', 'Payment confirmed', 'Delivery date set'])
  await expect(steps).toContainText('At least 7 days after confirmation.')
  await beside(pay.page, pay.page.locator('form'), steps)
  const [amount, date] = [await box(pay.amount), await box(pay.date)]
  expect(Math.abs(amount.y - date.y) < 4).toBe(!isPhone(pay.page))
  await pay.receiptInput.focus()
  await expect(pay.picker).toHaveCSS('outline-style', 'solid')
  await pay.attach(receipt())
  await expect(pay.files.getByText('Uploaded', { exact: true })).toHaveCount(1)
  const dropped = await pay.page.evaluateHandle((bytes) => {
    const data = new DataTransfer()
    data.items.add(new File([new Uint8Array(bytes)], 'dropped.png', { type: 'image/png' }))
    return data
  }, [...png])
  await pay.picker.dispatchEvent('drop', { dataTransfer: dropped })
  await expect(pay.files.getByText('dropped.png', { exact: false })).toBeVisible()
  await expect(pay.files.getByText('Uploaded', { exact: true })).toHaveCount(2)
  await pay.fits()
  await pay.button('Remove dropped.png').click()
  await expect(pay.files.getByRole('listitem')).toHaveCount(1)
})

test('pay: a missing receipt marks the picker, and the Charis message is shown', async ({ portal }) => {
  const { id } = await portal.withOrderReady()
  db.needsAttention(id, 'no_payment_found', 'Please check the date')
  const pay = portal.pay(id)
  await pay.open()
  await expect(pay.message).toHaveText("We can't find your payment. If you have paid, do not pay again: send another receipt. If you have not paid, pay ₦102,500.00 to this exact account by bank transfer outside this site, then tell us.")
  await expect(pay.text('From Charis: Please check the date')).toBeVisible()
  await pay.submit.click()
  await expect(pay.text('Add 1 to 3 files, and wait until each is uploaded')).toBeVisible()
  await expect(pay.picker).toHaveCSS('border-top-color', 'rgb(198, 40, 40)')
})
