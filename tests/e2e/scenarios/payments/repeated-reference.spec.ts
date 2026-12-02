import { randomUUID } from 'node:crypto'
import { expect, test } from '../../framework/fixtures'

test('a reference already used names the other order and needs a tick and a reason', async ({ portal, staff }) => {
  test.setTimeout(120_000)
  const { id } = await portal.withPlacedOrder()
  await portal.reportPayment(id)
  const other = await portal.orderThroughScreens()
  await portal.reportPayment(other)
  await staff.as()
  const reference = `FT-${randomUUID()}`
  await staff.review(id).accept({ amount: '102500', whole: '205000', reference })
  const second = staff.review(other)
  await second.open()
  await second.credit.fillChecked({ amount: '102500', whole: '205000', reference: reference.toLowerCase() })
  await second.record.click()
  const alert = second.alert.filter({ hasText: 'This reference is already on' })
  await expect(alert).toContainText('which uses ₦102,500.00 of ₦205,000.00')
  await expect(alert).toContainText('₦102,500.00 is left')
  await expect(alert.getByRole('checkbox')).not.toBeChecked()
  await expect(second.credit.reference).toHaveValue(reference.toLowerCase())
  await second.fits()
  await alert.getByRole('checkbox').check()
  await alert.getByLabel('Reason it is shared (admin only)').fill('One transfer for both')
  await second.record.click()
  await second.expectSaved('Payment confirmed.')
})
