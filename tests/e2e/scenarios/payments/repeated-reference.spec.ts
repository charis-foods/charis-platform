import { fits } from '../../support/checks'
import { randomUUID } from 'node:crypto'
import { addAndPlace, pay, placed, ready, review, second } from '../../support/orders'
import { expect, test } from '../../support/test'
import { credit, staffIn } from '../../support/world'

test('a reference already used names the other order and needs a tick and a reason', async ({ page, browser }) => {
  test.setTimeout(120_000)
  const staff = await second(browser, page)
  const { id } = await placed(page)
  await pay(page, id)
  const other = await addAndPlace(page)
  await ready(page)
  await pay(page, other)
  await staffIn(staff)
  const reference = `FT-${randomUUID()}`
  await review(staff, id)
  await credit(staff, reference, '102500', '205000')
  await staff.getByRole('button', { name: 'Record payment', exact: true }).last().click()
  await expect(staff.getByText('Saved. Payment confirmed.')).toBeVisible()
  await review(staff, other)
  await credit(staff, reference.toLowerCase(), '102500', '205000')
  await staff.getByRole('button', { name: 'Record payment', exact: true }).last().click()
  const alert = staff.getByRole('alert').filter({ hasText: 'This reference is already on' })
  await expect(alert).toContainText('which uses ₦102,500.00 of ₦205,000.00')
  await expect(alert).toContainText('₦102,500.00 is left')
  await expect(alert.getByRole('checkbox')).not.toBeChecked()
  await expect(staff.getByLabel('Bank reference')).toHaveValue(reference.toLowerCase())
  await fits(staff)
  await alert.getByRole('checkbox').check()
  await alert.getByLabel('Reason it is shared (admin only)').fill('One transfer for both')
  await staff.getByRole('button', { name: 'Record payment', exact: true }).last().click()
  await expect(staff.getByText('Saved. Payment confirmed.')).toBeVisible()
  await staff.context().close()
})
