import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'
import { badgesInside, box, isPhone } from '../../framework/layout'

test.describe('the reported amount is compared with what is due only while the receipt is being checked', () => {
  for (const [amount, words] of [['102500', 'Reported amount matches invoice'], ['103000', 'Reported more than is due'], ['102000', 'Reported less than is due']] as const) {
    test(words, async ({ portal, staff }) => {
      const { id } = await portal.withOrderReady()
      await portal.reportPayment(id, { amount })
      await staff.as()
      for (const path of [`/orders/${id}/review`, `/orders/${id}/reconcile`, `/orders/${id}`]) {
        await staff.goto(path)
        await expect(staff.text(words, true)).toBeVisible()
        await badgesInside(staff.page)
        await staff.fits()
      }
      await staff.dashboard.open('review')
      await expect(staff.dashboard.row(db.orderNumber(id)).getByText(words, { exact: true })).toBeVisible()
      await badgesInside(staff.page)
      if (amount === '102500') {
        await staff.review(id).accept()
        await staff.order(id).open()
        await expect(staff.page.getByRole('heading', { name: /^Submission 1/ })).toBeVisible()
        await expect(staff.text(/^Reported (more|less|amount matches)/)).toHaveCount(0)
        const schedule = staff.schedule(id)
        await schedule.open()
        const top = async (name: string): Promise<number> => Math.round((await box(schedule.button(name))).y)
        const month = await box(staff.page.locator('.calendar-top strong'))
        expect(await top('Earlier month')).toBe(await top('Later month'))
        if (isPhone(portal.page)) expect(month.y + month.height).toBeLessThanOrEqual(await top('Later month'))
        await schedule.fits()
      }
    })
  }
})
