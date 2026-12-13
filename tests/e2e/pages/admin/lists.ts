import { expect, type Locator, type Page } from '@playwright/test'
import { type Screen, screen } from '../../components/screen'
import { step } from '../../framework/step'
import { adminUrl } from '../../framework/urls'

export type Queue = 'review' | 'attention' | 'overdue' | 'upcoming' | 'completed' | 'new_version'

export type Dashboard = Screen & Readonly<{
  open: (queue?: Queue) => Promise<void>
  totals: Locator
  totalsInKobo: () => Promise<readonly number[]>
  row: (text: string) => Locator
}>

export const dashboard = (page: Page): Dashboard => {
  const totals = page.locator('.totals').first()
  return {
    ...screen(page),
    open: (queue) => step(queue === undefined ? 'Open the staff dashboard' : `Open the "${queue}" queue`, async () => { await page.goto(queue === undefined ? adminUrl : `${adminUrl}/?queue=${queue}`) }),
    totals,
    totalsInKobo: async () => (await totals.locator('dd').allTextContents()).map((text) => Math.round(Number(text.replace(/[^\d.-]/g, '')) * 100)),
    row: (text) => page.getByRole('row').filter({ hasText: text }),
  }
}

export type OrderList = Screen & Readonly<{
  open: (query?: string) => Promise<void>
  rows: Locator
  nothing: Locator
  search: (text: string) => Promise<void>
  badge: (text: string) => Locator
}>

export const orderList = (page: Page): OrderList => {
  const base = screen(page)
  const open = (query = ''): Promise<void> => step(query === '' ? 'Open the staff order list' : `Open the staff order list with ${query}`, async () => { await page.goto(`${adminUrl}/orders${query === '' ? '' : `?${query}`}`) })
  return {
    ...base,
    open,
    rows: page.locator('tr.order-row'),
    nothing: base.text('Nothing here yet.'),
    search: (text) => step(`Search the orders for "${text}"`, async () => {
      await open()
      const field = base.field('Dealer ref, invoice, order, business or payer')
      const toggle = page.getByRole('button', { name: 'Filters', exact: true })
      await expect(field.or(toggle).first()).toBeVisible()
      if (!(await field.isVisible())) await toggle.click()
      await field.fill(text)
      await base.button('Search').click()
    }),
    badge: (text) => page.locator('.badge').filter({ hasText: text }).first(),
  }
}

export type Applications = Screen & Readonly<{
  open: (show: 'pending' | 'declined', id: string) => Promise<void>
  declineMessage: Locator
}>

export const applications = (page: Page): Applications => {
  const base = screen(page)
  return {
    ...base,
    open: (show, id) => step(`Open the ${show} application`, async () => { await page.goto(`${adminUrl}/applications?show=${show}&id=${id}`) }),
    declineMessage: base.field('Message when declining (the applicant will see this)'),
  }
}

export type DistributorPage = Screen & Readonly<{
  open: (id: string) => Promise<void>
  find: (reference: string, business: RegExp) => Promise<void>
  explain: (message: string, reason: string) => Promise<void>
}>

export const distributorPage = (page: Page): DistributorPage => {
  const base = screen(page)
  return {
    ...base,
    open: (id) => step('Open the distributor page', async () => { await page.goto(`${adminUrl}/distributors/${id}`) }),
    find: (reference, business) => step(`Find distributor ${reference}`, async () => {
      await page.goto(`${adminUrl}/distributors?q=${reference}`)
      await base.link(business).click()
    }),
    explain: (message, reason) => step(`Write the message "${message}" and the reason "${reason}"`, async () => {
      await base.field('Message to distributor (they will see this)').fill(message)
      await base.field('Reason (admin only)').fill(reason)
    }),
  }
}

export type Notifications = Screen & Readonly<{
  open: (query?: string) => Promise<void>
  panel: (title: 'Dashboard alerts' | 'Unsent emails' | 'All emails') => Locator
}>

export const notifications = (page: Page): Notifications => ({
  ...screen(page),
  open: (query = '') => step(query === '' ? 'Open notifications' : `Open notifications for ${query}`, async () => { await page.goto(`${adminUrl}/notifications${query === '' ? '' : `?q=${query}`}`) }),
  panel: (title) => page.locator('.work-panel').filter({ has: page.getByRole('heading', { name: title }) }),
})
