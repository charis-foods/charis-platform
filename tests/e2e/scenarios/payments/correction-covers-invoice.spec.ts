import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'

const firstMessage = 'Please pay the remaining ₦2,500'
const newMessage = 'Sorry, we misread the bank statement. You have paid in full.'

test('a correction that covers the invoice sends the order back to review, and staff then accept the money already recorded', async ({ portal, staff }) => {
  const { id } = await portal.withPlacedOrder()
  await portal.reportPayment(id, { amount: '102500' })
  await staff.as()
  const review = staff.review(id)
  await review.open()
  await review.credit.fillChecked({ amount: '100,000.00' })
  await review.waitForBalance(firstMessage)
  await expect.poll(() => db.orderState(id)).toBe('payment_needs_attention:short_payment')
  await db.waitForEmailsSent(id)

  const order = staff.order(id)
  await order.open()
  await order.openCorrection()
  await order.fillCorrection({ amount: '102500' }, 'Misread the statement', newMessage)
  await order.button('Save correction').click()
  await expect(order.text(`That covers the invoice, so the order goes back to Payments awaiting review, where you decide what happens. They are emailed: “${newMessage}”`)).toBeVisible()
  await order.button('Yes, save the correction').click()
  await expect.poll(() => db.orderState(id)).toBe('payment_under_review')
  await expect.poll(() => db.emailsOfTemplate(id, 'payment_corrected')).toBe('1')
  await db.waitForEmailsSent(id)

  const mine = portal.order(id)
  await mine.open()
  await expect(mine.text('Receipt received, under review.').first()).toBeVisible()
  await expect(mine.text(/Pending ₦0\.00|Pay only/)).toHaveCount(0)
  await expect(mine.text(`From Charis: ${firstMessage}`)).toHaveCount(0)

  await review.open()
  await review.acceptRecorded()
  await expect.poll(() => db.orderState(id)).toBe('payment_confirmed')
  await mine.open()
  await expect(mine.text(/^Payment confirmed\./).first()).toBeVisible()
})
