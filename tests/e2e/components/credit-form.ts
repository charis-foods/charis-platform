import { randomUUID } from 'node:crypto'
import { type Locator, type Page } from '@playwright/test'
import { lagosToday } from '../framework/data'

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
  const fill = async ({ amount, whole = amount, reference = randomUUID(), date = lagosToday() }: Credit): Promise<void> => {
    await fields.reference.fill(reference)
    await fields.date.fill(date)
    await fields.whole.fill(whole)
    await fields.amount.fill(amount)
  }
  return {
    ...fields,
    fill,
    fillChecked: async (credit) => {
      await fill(credit)
      await fields.checked.check()
    },
  }
}
