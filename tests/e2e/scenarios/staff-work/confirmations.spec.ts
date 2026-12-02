import { confirmStep } from '../../components/confirmation'
import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'
import { orderFor, people } from '../../framework/people'

test('a confirmation goes back with Escape and Go back, and sends nothing', async ({ admin }) => {
  const id = await orderFor(await people.distributor())
  await admin.as()
  const order = admin.order(id)
  await order.open()
  const cancel = order.action('Cancel order')
  await cancel.open()
  await cancel.explain({ message: 'Message', reason: 'Reason' })
  const button = order.button('Cancel order', true)
  await button.click()
  await expect(order.field('Reason (admin only)')).toBeDisabled()
  await expect(confirmStep(order.page, 'Cancel order')).toContainText('₦102,500.00')
  await order.page.keyboard.press('Escape')
  await expect(button).toBeFocused()
  await expect(order.field('Reason (admin only)')).toHaveValue('Reason')
  await button.click()
  await order.button('Go back').click()
  await expect(button).toBeFocused()
  expect(db.status(id)).toBe('awaiting_payment')
})
