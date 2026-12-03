import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'

const firstMessage = 'Please pay the remaining ₦2,500'
const newMessage = 'Sorry, we misread the bank statement. Please pay the remaining ₦12,500.'

test('correcting a payment while waiting for the balance replaces Charis\'s message, and the distributor is told', async ({ portal, staff }) => {
  const { id } = await portal.withPlacedOrder()
  await portal.reportPayment(id, { amount: '100000' })
  await staff.as()
  const review = staff.review(id)
  await review.open()
  await review.credit.fillChecked({ amount: '100,000.00' })
  await review.waitForBalance(firstMessage)
  await expect.poll(() => db.orderState(id)).toBe('payment_needs_attention:short_payment')

  const order = staff.order(id)
  await order.open()
  await order.openCorrection()
  await order.fillCorrection({ amount: '90000' }, 'Misread the statement')
  await order.button('Save correction').click()
  await expect(order.text('Write a message for the distributor')).toBeVisible()

  await order.fillCorrection({ amount: '90000' }, 'Misread the statement', newMessage)
  await order.button('Save correction').click()
  await expect(order.text(`The distributor will then owe ₦12,500.00. They are emailed: “${newMessage}”`)).toBeVisible()
  await expect(order.correctionLocked).toBeDisabled()
  await expect(order.button(/^Void /)).toBeDisabled()
  await order.button('Yes, save the correction').click()
  await expect(order.text(`The distributor is told: “${newMessage}”`)).toBeVisible()
  await expect(order.text('Customer owes ₦12,500.00')).toBeVisible()
  await expect.poll(() => db.emailsOfTemplate(id, 'payment_corrected')).toBe('1')

  const invoice = portal.invoice(id)
  await invoice.open()
  await expect(invoice.text('Received ₦90,000.00. Pending ₦12,500.00.')).toBeVisible()
  await expect(invoice.text(`From Charis: ${newMessage}`)).toBeVisible()
  await expect(invoice.text(`From Charis: ${firstMessage}`)).toHaveCount(0)
  const mine = portal.order(id)
  await mine.open()
  await expect(mine.text('Payment corrected', true).first()).toBeVisible()
})
