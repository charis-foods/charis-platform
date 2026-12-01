import { randomUUID } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { removeEverythingFor, sql } from '../../auth/local'
import { newDistributor, placeOrder } from '../../auth/orders'
import { expectNoSideScroll, isPhone, lowContrast, smallTargets } from '../checks'
import { credit, distributorIn, report, staffIn } from '../world'

const portal = 'http://localhost:4173'
const admin = 'http://localhost:4174'
const emails: string[] = []
test.afterEach(() => { for (const email of emails.splice(0)) removeEverythingFor(email) })

const fits = async (page: Page): Promise<void> => {
  await expectNoSideScroll(page)
  expect(await lowContrast(page)).toEqual([])
  expect(await smallTargets(page)).toEqual([])
}
const badgesInside = async (page: Page): Promise<void> => {
  expect(await page.locator('.badge-status:visible').evaluateAll((badges) => badges.flatMap((b) => {
    const box = b.closest('.work-panel, .card')
    return box !== null && b.getBoundingClientRect().right > box.getBoundingClientRect().right - 10 ? [b.textContent] : []
  }))).toEqual([])
}
const placed = async (page: Page): Promise<string> => {
  const who = await newDistributor((email) => { emails.push(email) })
  const id = await placeOrder(who)
  await distributorIn(page, who.email, who.password)
  await expect.poll(() => sql(`select pdf_status from public.invoices where order_id = '${id}'`), { timeout: 30_000 }).toBe('ready')
  return id
}

test('the items on the order and invoice are readable without scrolling sideways', async ({ page }) => {
  const id = await placed(page)
  for (const path of [`/orders/${id}`, `/orders/${id}/invoice`]) {
    await page.goto(portal + path)
    const box = page.getByRole('region', { name: 'Items and amounts' })
    const row = box.getByRole('row').filter({ hasText: 'Premium Date Fruit Syrup' })
    await expect(row).toBeVisible()
    expect(await box.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true)
    expect(await row.locator('strong').evaluate((e) => e.getClientRects().length)).toBeLessThanOrEqual(2)
    const edges = await box.locator('tbody td.amount:not(.wide-only)').evaluateAll((cells) => [...new Set(cells.map((c) => Math.round(c.getBoundingClientRect().right)))])
    expect(edges).toHaveLength(1)
    await expect(row).toContainText('₦100,000.00')
    if (isPhone(page)) {
      await expect(row.getByText('10 × ₦10,000.00')).toBeVisible()
      await expect(box.getByRole('columnheader')).toHaveText(['Item', 'Line total'])
    } else {
      await expect(box.getByRole('columnheader')).toHaveText(['Item', 'Quantity', 'Unit price', 'Line total'])
      await expect(row.getByText('10 × ₦10,000.00')).toBeHidden()
    }
    await fits(page)
  }
})

test.describe('the reported amount is compared with what is due only while the receipt is being checked', () => {
  for (const [amount, words] of [['102500', 'Reported amount matches invoice'], ['103000', 'Reported more than is due'], ['102000', 'Reported less than is due']] as const) {
    test(words, async ({ page, browser }) => {
      const id = await placed(page)
      await page.goto(`${portal}/orders/${id}/pay`)
      await report(page, amount)
      await expect(page).toHaveURL(`${portal}/orders/${id}`)
      const staff = await (await browser.newContext({ viewport: page.viewportSize() })).newPage()
      await staffIn(staff)
      for (const path of [`/orders/${id}/review`, `/orders/${id}/reconcile`, `/orders/${id}`]) {
        await staff.goto(admin + path)
        await expect(staff.getByText(words, { exact: true })).toBeVisible()
        await badgesInside(staff)
        await fits(staff)
      }
      await staff.goto(`${admin}/?queue=review`)
      await expect(staff.getByRole('listitem').filter({ hasText: sql(`select order_number from public.orders where id = '${id}'`) }).getByText(words, { exact: true })).toBeVisible()
      await badgesInside(staff)
      if (amount === '102500') {
        await staff.goto(`${admin}/orders/${id}/review`)
        await credit(staff, randomUUID(), '102500')
        await staff.getByRole('button', { name: 'Record payment', exact: true }).last().click()
        await expect(staff.getByText('Saved. Payment confirmed.')).toBeVisible()
        await staff.goto(`${admin}/orders/${id}`)
        await expect(staff.getByRole('heading', { name: /^Submission 1/ })).toBeVisible()
        await expect(staff.getByText(/^Reported (more|less|amount matches)/)).toHaveCount(0)
        await staff.goto(`${admin}/orders/${id}/schedule`)
        const top = async (name: string): Promise<number> => Math.round((await staff.getByRole('button', { name }).boundingBox())?.y ?? 0)
        const month = await staff.locator('.calendar-top strong').boundingBox()
        expect(await top('Earlier month')).toBe(await top('Later month'))
        if (isPhone(page)) expect((month?.y ?? 0) + (month?.height ?? 0)).toBeLessThanOrEqual(await top('Later month'))
        await fits(staff)
      }
      await staff.context().close()
    })
  }
})
