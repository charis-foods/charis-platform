import { type Locator, type Page } from '@playwright/test'
import { confirm } from '../../components/confirmation'
import { type Screen, screen } from '../../components/screen'
import { lagosToday } from '../../framework/data'
import { step } from '../../framework/step'
import { adminUrl } from '../../framework/urls'

export type Schedule = Screen & Readonly<{
  open: () => Promise<void>
  date: Locator
  approve: Locator
  tryDate: (days: number) => Promise<void>
  set: (days?: number, note?: string) => Promise<void>
}>

export const schedule = (page: Page, id: string): Schedule => {
  const base = screen(page)
  const date = base.field('Delivery date', true)
  const approve = base.button('Approve for delivery')
  return {
    ...base,
    open: () => step('Open the delivery schedule', async () => { await page.goto(`${adminUrl}/orders/${id}/schedule`) }),
    date,
    approve,
    tryDate: (days) => step(`Try a delivery date ${String(days)} days from today`, async () => {
      await date.fill(lagosToday(days))
      await approve.click()
    }),
    set: (days = 7, note) => step(`Set the delivery date ${String(days)} days from today`, async () => {
      await date.fill(lagosToday(days))
      if (note !== undefined) await base.field('Note to distributor (optional, they will see this)').fill(note)
      await confirm(page, 'Approve for delivery', 'Yes, approve')
      await base.expectSaved('Ready for delivery.')
    }),
  }
}

export type Complete = Screen & Readonly<{
  open: () => Promise<void>
  delivered: Locator
  markDone: Locator
  tryDelivered: (days: number) => Promise<void>
  deliver: (days?: number, receivedBy?: string) => Promise<void>
  reschedule: (days: number, message: string, reason: string) => Promise<void>
}>

export const complete = (page: Page, id: string): Complete => {
  const base = screen(page)
  const delivered = base.field('Actual delivery date')
  const markDone = base.button('Mark delivered / done')
  return {
    ...base,
    open: () => step('Open "Record delivery"', async () => { await page.goto(`${adminUrl}/orders/${id}/complete`) }),
    delivered,
    markDone,
    tryDelivered: (days) => step(`Try recording delivery ${String(days)} days from today`, async () => {
      await delivered.fill(lagosToday(days))
      await markDone.click()
    }),
    deliver: (days = 0, receivedBy) => step(`Record the order delivered ${days === 0 ? 'today' : `${String(days)} days from today`}`, async () => {
      await delivered.fill(lagosToday(days))
      if (receivedBy !== undefined) await base.field('Received by (optional, admin only)').fill(receivedBy)
      await confirm(page, 'Mark delivered / done', 'Yes, mark delivered')
      await base.expectSaved('Delivered / Done.')
    }),
    reschedule: (days, message, reason) => step(`Move the delivery date to ${String(days)} days from today`, async () => {
      await base.field('Delivery date', true).fill(lagosToday(days))
      await base.field('Message to distributor (they will see this)').fill(message)
      await base.field('Reason (admin only)').fill(reason)
      await confirm(page, 'Save new date', 'Yes, change the date')
      await base.expectSaved('Ready for delivery.')
    }),
  }
}
