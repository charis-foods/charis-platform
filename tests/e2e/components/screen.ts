import { expect, type Locator, type Page } from '@playwright/test'
import { fits } from '../framework/layout'

export type Screen = Readonly<{
  page: Page
  main: Locator
  title: Locator
  message: Locator
  fieldErrors: Locator
  alert: Locator
  text: (words: string | RegExp, exact?: boolean) => Locator
  button: (name: string | RegExp, exact?: boolean) => Locator
  link: (name: string | RegExp, exact?: boolean) => Locator
  field: (label: string | RegExp, exact?: boolean) => Locator
  expectTitle: (text: string | RegExp) => Promise<void>
  expectSaved: (words: string) => Promise<void>
  fits: () => Promise<void>
  reload: () => Promise<void>
}>

export const screen = (page: Page): Screen => {
  const text = (words: string | RegExp, exact = false): Locator => page.getByText(words, { exact })
  const title = page.getByRole('heading', { level: 1 })
  return {
    page,
    main: page.locator('main'),
    title,
    message: page.locator('.message'),
    fieldErrors: page.locator('.field-error'),
    alert: page.getByRole('alert'),
    text,
    button: (name, exact = false) => page.getByRole('button', { name, exact }),
    link: (name, exact = false) => page.getByRole('link', { name, exact }),
    field: (label, exact = false) => page.getByLabel(label, { exact }),
    expectTitle: async (words) => { await expect(title).toHaveText(words) },
    expectSaved: async (words) => { await expect(text(`Saved. ${words}`, true)).toBeVisible() },
    fits: () => fits(page),
    reload: async () => { await page.reload() },
  }
}
