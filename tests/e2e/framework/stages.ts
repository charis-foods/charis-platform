import { type AdminApp } from '../pages/admin/app'
import { type PortalApp } from '../pages/portal/app'

export const paidShort = async (portal: PortalApp, staff: AdminApp): Promise<string> => {
  const { id } = await portal.withPlacedOrder()
  await portal.reportPayment(id, { amount: '100000' })
  await staff.as()
  const review = staff.review(id)
  await review.open()
  await review.credit.fillChecked({ amount: '100000' })
  await review.waitForBalance('Please send the rest')
  return id
}

export const paidInFull = async (portal: PortalApp, staff: AdminApp): Promise<string> => {
  const { id } = await portal.withPlacedOrder()
  await portal.reportPayment(id)
  await staff.as()
  await staff.review(id).accept()
  return id
}
