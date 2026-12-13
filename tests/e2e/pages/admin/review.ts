import { expect, type Locator, type Page } from '@playwright/test'
import { confirm, confirmStep } from '../../components/confirmation'
import { type Credit, type CreditForm, creditForm } from '../../components/credit-form'
import { type Screen, screen } from '../../components/screen'
import { firstOrder } from '../../framework/data'
import { step } from '../../framework/step'
import { adminUrl } from '../../framework/urls'

export type Situation = 'No payment found' | 'Wrong receipt' | 'Short payment' | 'Other'

export type Review = Screen & Readonly<{
  credit: CreditForm
  creditNumber: (n: number) => CreditForm
  record: Locator
  messageToDistributor: Locator
  open: () => Promise<void>
  accept: (credit?: Credit) => Promise<void>
  recordConfirmed: () => Promise<void>
  acceptRecorded: () => Promise<void>
  waitForBalance: (message: string) => Promise<void>
  newInvoice: (reason: string, option?: RegExp) => Promise<void>
  goBack: () => Promise<void>
  openFlag: () => Promise<void>
  flagAs: (situation: Situation, message: string, note?: string) => Promise<void>
  flag: (situation: Situation, message: string, note?: string) => Promise<void>
  openReceipt: () => Promise<void>
}>

export const review = (page: Page, id: string): Review => {
  const base = screen(page)
  const credit = creditForm(page)
  const record = base.button('Record payment', true).last()
  const messageToDistributor = base.field('Message to distributor (they will see this)')
  const open = (): Promise<void> => step('Open the payment review', async () => {
    await page.goto(`${adminUrl}/orders/${id}/review`)
    await base.expectTitle(/^Review payment/)
  })
  const recordConfirmed = (): Promise<void> => confirm(page, 'Record payment', 'Yes, record payment')
  const openFlag = (): Promise<void> => step('Press "Flag a problem"', async () => { await page.getByRole('radio', { name: 'Flag a problem' }).check() })
  const flagAs = (situation: Situation, message: string, note?: string): Promise<void> => step(`Flag the payment as "${situation}" with the message "${message}"`, async () => {
    await base.field('What is wrong?').selectOption({ label: situation })
    await messageToDistributor.fill(message)
    if (note !== undefined) await base.field('Internal note (admin only)').fill(note)
    await confirm(page, 'Flag as needing attention', 'Yes, flag it')
    await base.expectSaved('Payment needs attention.')
  })
  return {
    ...base,
    credit,
    creditNumber: (n) => creditForm(page.getByRole('group', { name: `Bank credit ${String(n)}` })),
    record,
    messageToDistributor,
    open,
    accept: (details = { amount: firstOrder.kobo }) => step(`Staff accept the payment: ₦${details.amount} for this invoice`, async () => {
      await open()
      await credit.fillChecked(details)
      await record.click()
      await base.expectSaved('Payment confirmed.')
    }),
    recordConfirmed,
    acceptRecorded: () => step('Accept the money already recorded, with no new credit', async () => {
      await base.field(/^No new money: decide on the/).check()
      await base.field(/^I have checked the money already recorded/).check()
      await base.button('Accept the payment').click()
      await base.expectSaved('Payment confirmed.')
    }),
    waitForBalance: (message) => step(`Record the payment and wait for the balance, telling the distributor "${message}"`, async () => {
      await base.field(/^Wait for the balance/).check()
      await messageToDistributor.fill(message)
      await recordConfirmed()
      await base.expectSaved('Payment needs attention.')
    }),
    newInvoice: (reason, option = /^Create a new invoice/) => step(`Choose a new invoice, with the reason "${reason}"`, async () => {
      await base.field(option).check()
      await base.field('Reason (printed on the new invoice, the distributor will see this)').fill(reason)
    }),
    goBack: () => step('Press "Go back"', async () => { await confirmStep(page, 'Record payment').getByRole('button', { name: 'Go back' }).click() }),
    openFlag,
    flagAs,
    flag: async (situation, message, note) => {
      await openFlag()
      await flagAs(situation, message, note)
    },
    openReceipt: () => step('Open the receipt', async () => {
      await base.button(/^Open receipt/).click()
      await expect(page.getByAltText(/^Receipt/)).toBeVisible()
    }),
  }
}

export type Reconcile = Screen & Readonly<{
  credit: CreditForm
  accept: Locator
  fillStatement: (payer: string, line: string, why: string) => Promise<void>
}>

export const reconcile = (page: Page): Reconcile => {
  const base = screen(page)
  const credit = creditForm(page)
  return {
    ...base,
    credit,
    accept: base.button('Accept as manually reconciled'),
    fillStatement: (payer, line, why) => step(`Enter the statement: payer "${payer}", line "${line}"`, async () => {
      await base.field('Payer on the statement').fill(payer)
      await base.field('Statement line, exactly as shown').fill(line)
      await base.field('Why are you sure this is the payment? (admin only)').fill(why)
      await credit.checked.check()
    }),
  }
}
