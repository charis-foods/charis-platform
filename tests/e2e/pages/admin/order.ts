import { type Locator, type Page } from '@playwright/test'
import { confirm } from '../../components/confirmation'
import { type Credit, creditForm } from '../../components/credit-form'
import { type Screen, screen } from '../../components/screen'
import { type Explained, type StaffAction, staffAction } from '../../components/staff-action'
import { lagosToday } from '../../framework/data'
import { step } from '../../framework/step'
import { adminUrl } from '../../framework/urls'

export type Refund = Readonly<{ amount: string; close?: boolean; message?: string; reason?: string; how?: string; date?: string }>

export type StaffOrder = Screen & Readonly<{
  open: () => Promise<void>
  action: (title: string) => StaffAction
  take: (title: string, yes: string, explained?: Explained) => Promise<void>
  events: Locator
  event: (title: string) => Locator
  note: Locator
  saveNote: Locator
  refundForm: Locator
  openRefund: () => Promise<void>
  completeRefund: (refund: Refund) => Promise<void>
  fillRefund: (refund: Refund) => Promise<void>
  refund: (refund: Refund) => Promise<void>
  correctManualCredit: (credit: Credit, reason: string) => Promise<void>
  correctCredit: (credit: Credit, reason: string, message?: string) => Promise<void>
  email: (name: string) => Locator
  openCorrection: () => Promise<void>
  fillCorrection: (credit: Credit, reason: string, message?: string) => Promise<void>
  correctionLocked: Locator
  voidCredit: (message: string, reason: string) => Promise<void>
  confirm: (action: string, yes: string) => Promise<void>
  pdf: (version: number) => Locator
}>

export const staffOrder = (page: Page, id: string): StaffOrder => {
  const base = screen(page)
  const events = page.locator('.event')
  const refundForm = page.locator('details[open]')
  const openRefund = (): Promise<void> => step('Open "Record a refund"', async () => { await base.text('Record a refund', true).click() })
  const completeRefund = ({ amount, close = false, message = 'We sent it back', reason = 'Overpaid', how = 'Bank transfer', date = lagosToday() }: Refund): Promise<void> => step(`Fill in a refund of ₦${amount}${close ? ', closing the order' : ''}`, async () => {
    await refundForm.getByLabel('Amount refunded (₦)').fill(amount)
    await refundForm.getByLabel('Refund date').fill(date)
    await refundForm.getByLabel('How it was sent (admin only)').fill(how)
    if (close) await refundForm.getByLabel(/^Close the order as refunded/).check()
    await refundForm.getByLabel('Message to distributor (they will see this)').fill(message)
    await refundForm.getByLabel('Reason (admin only)').fill(reason)
  })
  const openCorrection = (): Promise<void> => step('Open "Correct" on the bank credit', async () => { await base.button(/^Correct /).first().click() })
  const correction = page.locator('.form').filter({ has: page.getByRole('heading', { name: /^Correct / }) })
  const fillCorrection = (credit: Credit, reason: string, message?: string): Promise<void> => step(`Fill in a correction to ₦${credit.amount}, because "${reason}"`, async () => {
    await creditForm(correction).fill(credit)
    await correction.getByLabel('Reason for the correction (admin only)').fill(reason)
    if (message !== undefined) await correction.getByLabel('Message to distributor (they will see this)').fill(message)
    await correction.getByLabel(/I have checked this credit/).check()
  })
  const fillRefund = async (refund: Refund): Promise<void> => {
    await openRefund()
    await completeRefund(refund)
  }
  return {
    ...base,
    open: () => step('Open the staff order page', async () => { await page.goto(`${adminUrl}/orders/${id}`) }),
    action: (title) => staffAction(page, title),
    take: (title, yes, explained = {}) => staffAction(page, title).take(yes, explained),
    events,
    event: (title) => events.filter({ has: base.text(title, true) }).first(),
    note: base.field('Add an internal note (admin only)'),
    saveNote: base.button('Save note'),
    refundForm,
    openRefund,
    completeRefund,
    fillRefund,
    refund: (details) => step(`Staff record a refund of ₦${details.amount}`, async () => {
      await fillRefund(details)
      await confirm(page, 'Record refund', details.close === true ? 'Yes, refund and close' : 'Yes, record refund')
    }),
    correctManualCredit: (credit, reason) => step(`Correct the manual credit to ₦${credit.amount}, because "${reason}"`, async () => {
      await base.button('Correct manual credit').click()
      await creditForm(page).fill(credit)
      await base.field('Reason for the correction (admin only)').fill(reason)
      await base.field(/I have checked this credit/).check()
      await base.button('Save correction').click()
    }),
    correctCredit: (credit, reason, message) => step(`Correct the bank credit to ₦${credit.amount}, because "${reason}"`, async () => {
      await openCorrection()
      await fillCorrection(credit, reason, message)
      if (message === undefined) await base.button('Save correction').click()
      else await confirm(page, 'Save correction', 'Yes, save the correction')
    }),
    email: (name) => page.locator('li.email').filter({ has: page.getByText(name, { exact: true }) }),
    openCorrection,
    fillCorrection,
    correctionLocked: correction.getByLabel('Amount for this invoice (₦)'),
    voidCredit: (message, reason) => step(`Void the credit, telling the distributor "${message}"`, async () => {
      await base.button(/^Void (?!this credit)/).click()
      await base.field('Message to distributor (they will see this)').last().fill(message)
      await base.field('Reason (admin only)').last().fill(reason)
      await confirm(page, 'Void this credit', 'Yes, void it')
    }),
    confirm: (action, yes) => confirm(page, action, yes),
    pdf: (version) => base.button(`Download PDF, version ${String(version)}`),
  }
}
