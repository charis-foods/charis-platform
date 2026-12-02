import { expect, test } from '../../framework/fixtures'
import { isPhone } from '../../framework/layout'

test('the items on the order and invoice are readable without scrolling sideways', async ({ portal }) => {
  const { id } = await portal.withOrderReady()
  for (const path of [`/orders/${id}`, `/orders/${id}/invoice`]) {
    await portal.goto(path)
    const items = portal.page.getByRole('region', { name: 'Items and amounts' })
    const row = items.getByRole('row').filter({ hasText: 'Premium Date Fruit Syrup' })
    await expect(row).toBeVisible()
    expect(await items.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true)
    expect(await row.locator('strong').evaluate((e) => e.getClientRects().length)).toBeLessThanOrEqual(2)
    const edges = await items.locator('tbody td.amount:not(.wide-only)').evaluateAll((cells) => [...new Set(cells.map((c) => Math.round(c.getBoundingClientRect().right)))])
    expect(edges).toHaveLength(1)
    await expect(row).toContainText('₦100,000.00')
    if (isPhone(portal.page)) {
      await expect(row.getByText('10 × ₦10,000.00')).toBeVisible()
      await expect(items.getByRole('columnheader')).toHaveText(['Item', 'Line total'])
    } else {
      await expect(items.getByRole('columnheader')).toHaveText(['Item', 'Quantity', 'Unit price', 'Line total'])
      await expect(row.getByText('10 × ₦10,000.00')).toBeHidden()
    }
    await portal.fits()
  }
})
