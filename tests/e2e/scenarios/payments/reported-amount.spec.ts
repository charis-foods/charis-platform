import { randomUUID } from 'node:crypto'
import { sql } from '../../../auth/local'
import { fits, isPhone } from '../../support/checks'
import { admin, badgesInside, placed, portal } from '../../support/fit'
import { expect, test } from '../../support/test'
import { credit, report, staffIn } from '../../support/world'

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
