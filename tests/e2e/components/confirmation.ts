import { expect, type Locator, type Page } from '@playwright/test'

export const confirmStep = (page: Page, action: string): Locator => page.getByRole('group', { name: `Confirm: ${action}` })

export const confirm = async (page: Page, action: string, yes: string): Promise<void> => {
  await page.getByRole('button', { name: action, exact: true }).last().click()
  await expect(confirmStep(page, action)).toBeFocused()
  await page.getByRole('button', { name: yes, exact: true }).click()
}
