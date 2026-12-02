import { db } from '../../framework/db'
import { staffTwo } from '../../framework/data'
import { expect, test } from '../../framework/fixtures'

test('two staff at once: the second is told who already did it', async ({ portal, staff, otherStaff }) => {
  const { id } = await portal.withPlacedOrder()
  await portal.reportPayment(id)
  await staff.as()
  await otherStaff.as(staffTwo)
  const late = otherStaff.review(id)
  await staff.review(id).open()
  await late.open()
  await late.credit.fillChecked({ amount: '102500' })
  await staff.review(id).accept()
  await late.record.click()
  await expect(late.text(/^Already confirmed by Test Staff at .* Nothing was changed\.$/)).toBeVisible()
  expect(db.credits(id)).toBe('1')
})

test('double-clicking Accept records one payment', async ({ portal, staff }) => {
  const { id } = await portal.withPlacedOrder()
  await portal.reportPayment(id)
  await staff.as()
  const review = staff.review(id)
  await review.open()
  await review.credit.fillChecked({ amount: '102500' })
  await review.record.dblclick()
  await expect.poll(() => db.orderState(id)).toBe('payment_confirmed')
  expect(db.credits(id)).toBe('1')
})
