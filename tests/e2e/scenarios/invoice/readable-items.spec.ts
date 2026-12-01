import { fits, isPhone } from '../../support/checks'
import { placed, portal } from '../../support/fit'
import { expect, test } from '../../support/test'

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
