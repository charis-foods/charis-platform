import { type Locator, type Page } from '@playwright/test'
import { step } from '../framework/step'
import { confirm } from './confirmation'

export type Explained = Readonly<{ message?: string; reason?: string }>

export type StaffAction = Readonly<{
  form: Locator
  open: () => Promise<void>
  explain: (explained?: Explained) => Promise<void>
  take: (yes: string, explained?: Explained) => Promise<void>
  submitEmpty: () => Promise<void>
}>

export const staffAction = (page: Page, title: string): StaffAction => {
  const form = page.locator('details[open]')
  const open = (): Promise<void> => step(`Open "${title}"`, async () => { await page.getByText(title, { exact: true }).first().click() })
  const explain = ({ message = 'Message to you', reason = 'Reason for staff' }: Explained = {}): Promise<void> => step(`Write the message "${message}" and the reason "${reason}"`, async () => {
    await form.getByLabel('Message to distributor (they will see this)').fill(message)
    await form.getByLabel('Reason (admin only)').fill(reason)
  })
  return {
    form,
    open,
    explain,
    take: (yes, explained = {}) => step(`Staff: ${title}`, async () => {
      await open()
      await explain(explained)
      await confirm(page, title, yes)
    }),
    submitEmpty: () => step(`Press "${title}" with nothing filled in`, async () => {
      await open()
      await form.getByRole('button', { name: title }).click()
    }),
  }
}
