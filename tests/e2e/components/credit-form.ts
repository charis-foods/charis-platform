import { randomUUID } from 'node:crypto'
import { type Locator, type Page } from '@playwright/test'
import { lagosToday } from '../framework/data'
import { step } from '../framework/step'

export type Credit = Readonly<{ amount: string; whole?: string; reference?: string; date?: string }>

export type CreditForm = Readonly<{
  reference: Locator
  date: Locator
  whole: Locator
  amount: Locator
  checked: Locator
  fill: (credit: Credit) => Promise<void>
  fillChecked: (credit: Credit) => Promise<void>
}>

export const creditForm = (root: Page | Locator): CreditForm => {
  const fields = {
    reference: root.getByLabel('Bank reference'),
    date: root.getByLabel('Credit date'),
    whole: root.getByLabel('Whole credit on the statement (₦)'),
    amount: root.getByLabel('Amount for this invoice (₦)'),
    checked: root.getByLabel(/I have checked/).last(),
  }
  const fill = ({ amount, whole = amount, reference = randomUUID(), date = lagosToday() }: Credit): Promise<void> => step(`Enter a bank credit of ₦${whole}, ₦${amount} for this invoice, dated ${date}`, async () => {
    await fields.reference.fill(reference)
    await fields.date.fill(date)
    await fields.whole.fill(whole)
    await fields.amount.fill(amount)
  })
  return {
    ...fields,
    fill,
    fillChecked: (credit) => step('Enter the bank credit and tick that the bank was checked', async () => {
      await fill(credit)
      await fields.checked.check()
    }),
  }
}
