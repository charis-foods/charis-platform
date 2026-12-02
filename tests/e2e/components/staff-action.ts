import { type Locator, type Page } from '@playwright/test'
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
  const open = async (): Promise<void> => { await page.getByText(title, { exact: true }).first().click() }
  const explain = async ({ message = 'Message to you', reason = 'Reason for staff' }: Explained = {}): Promise<void> => {
    await form.getByLabel('Message to distributor (they will see this)').fill(message)
    await form.getByLabel('Reason (admin only)').fill(reason)
  }
  return {
    form,
    open,
    explain,
    take: async (yes, explained = {}) => {
      await open()
      await explain(explained)
      await confirm(page, title, yes)
    },
    submitEmpty: async () => {
      await open()
      await form.getByRole('button', { name: title }).click()
    },
  }
}
