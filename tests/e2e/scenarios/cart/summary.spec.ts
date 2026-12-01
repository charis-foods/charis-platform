import { fits } from '../../support/checks'
import { sql } from '../../../auth/local'
import { fillCart } from '../../../auth/orders'
import { beside, box, buyer, portal } from '../../support/money'
import { expect, test } from '../../support/test'

test('cart: items in a card beside the summary, with the amounts lined up', async ({ page }) => {
  const who = await buyer(page)
  await fillCart(who)
  sql(`insert into public.cart_items (cart_id, variant_id, qty) select id, '00000000-0000-4000-8000-00000000b002', 5 from public.carts where distributor_id = '${who.distributorId}'`)
  await page.goto(`${portal}/cart`)
  const items = page.getByRole('region', { name: 'Items' })
  const summary = page.locator('.cart-summary')
  await expect(items).toContainText('₦10,000.00 per carton · min 10, steps of 5')
  await expect(items).toContainText('₦7,500.50 per carton · min 5')
  await beside(page, items, summary)
  await expect(summary.locator('dt')).toHaveText(['Items (15 cartons)', 'Delivery, Lagos', 'Total to pay'])
  await expect(summary.locator('dd')).toHaveText(['₦137,502.50', '₦2,500.00', '₦140,002.50'])
  for (const cells of [summary.locator('dd'), items.locator('.amount')]) {
    const edges = await cells.evaluateAll((list) => list.map((c) => c.getBoundingClientRect().right))
    expect(Math.max(...edges) - Math.min(...edges)).toBeLessThan(1)
  }
  const line = items.getByRole('listitem').first()
  const [photo, title] = [await box(line.locator('.cart-photo')), await box(line.locator('.cart-name'))]
  expect(title.x).toBeGreaterThanOrEqual(photo.x + photo.width)
  expect(title.y).toBeLessThan(photo.y + photo.height)
  const [name, total] = [await box(summary.locator('.money-total dt')), await box(summary.locator('.money-total dd'))]
  expect(total.y).toBeLessThan(name.y + name.height)
  await expect(page.getByRole('link', { name: 'Change address' })).toHaveAttribute('href', '/profile')
  await fits(page)
  await page.getByRole('button', { name: 'Remove Oats Cereal Mix, TEST 500 g' }).click()
  await expect(items.getByRole('listitem')).toHaveCount(1)
  await expect(summary.locator('dd').last()).toHaveText('₦102,500.00')
})
