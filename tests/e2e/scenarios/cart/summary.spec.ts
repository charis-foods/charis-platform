import { catalogue, variants } from '../../framework/catalogue'
import { expect, test } from '../../framework/fixtures'
import { beside, box } from '../../framework/layout'
import { cartFor } from '../../framework/people'

test('cart: items in a card beside the summary, with the amounts lined up', async ({ portal }) => {
  const who = await portal.asNewDistributor()
  await cartFor(who)
  catalogue.addToCart(who.distributorId, variants.oats, 5)
  const cart = portal.cart
  await cart.open()
  const items = cart.page.getByRole('region', { name: 'Items' })
  await expect(items).toContainText('₦10,000.00 per carton · min 10, steps of 5')
  await expect(items).toContainText('₦7,500.50 per carton · min 5')
  await beside(cart.page, items, cart.summary)
  await expect(cart.summary.locator('dt')).toHaveText(['Items (15 cartons)', 'Delivery, Lagos', 'Total to pay'])
  await expect(cart.summary.locator('dd')).toHaveText(['₦137,502.50', '₦2,500.00', '₦140,002.50'])
  for (const cells of [cart.summary.locator('dd'), items.locator('.amount')]) {
    const edges = await cells.evaluateAll((list) => list.map((c) => c.getBoundingClientRect().right))
    expect(Math.max(...edges) - Math.min(...edges)).toBeLessThan(1)
  }
  const line = items.getByRole('listitem').first()
  const [photo, title] = [await box(line.locator('.cart-photo')), await box(line.locator('.cart-name'))]
  expect(title.x).toBeGreaterThanOrEqual(photo.x + photo.width)
  expect(title.y).toBeLessThan(photo.y + photo.height)
  const [name, total] = [await box(cart.summary.locator('.money-total dt')), await box(cart.summary.locator('.money-total dd'))]
  expect(total.y).toBeLessThan(name.y + name.height)
  await expect(cart.link('Change address')).toHaveAttribute('href', '/profile')
  await cart.fits()
  await cart.remove('Oats Cereal Mix, TEST 500 g').click()
  await expect(items.getByRole('listitem')).toHaveCount(1)
  await expect(cart.summary.locator('dd').last()).toHaveText('₦102,500.00')
})
