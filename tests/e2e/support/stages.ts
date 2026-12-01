import { expect, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { accept, admin, pay, placed, review } from './orders'
import { confirmWith, credit, lagosToday, staffIn } from './world'

export const paidShort = async (page: Page, staff: Page): Promise<string> => {
  const { id } = await placed(page)
  await pay(page, id, '100000')
  await staffIn(staff)
  await review(staff, id)
  await credit(staff, randomUUID(), '100000')
  await staff.getByLabel(/^Wait for the balance/).check()
  await staff.getByLabel('Message to distributor (they will see this)').fill('Please send the rest')
  await confirmWith(staff, 'Record payment', 'Yes, record payment')
  await expect(staff.getByText('Saved. Payment needs attention.')).toBeVisible()
  return id
}

export const confirmed = async (page: Page, staff: Page): Promise<string> => {
  const { id } = await placed(page)
  await pay(page, id)
  await staffIn(staff)
  await accept(staff, id)
  return id
}

export const schedule = async (staff: Page, id: string, days = 7): Promise<void> => {
  await staff.goto(`${admin}/orders/${id}/schedule`)
  await staff.getByLabel('Delivery date', { exact: true }).fill(lagosToday(days))
  await confirmWith(staff, 'Approve for delivery', 'Yes, approve')
  await expect(staff.getByText('Saved. Ready for delivery.')).toBeVisible()
}
