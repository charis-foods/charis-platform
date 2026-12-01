import { fits } from '../../support/checks'
import type { Locator } from '@playwright/test'
import { add, buyer, portal, shows } from '../../support/photos'
import { expect, test } from '../../support/test'

test('the cart shows a photo beside each item', async ({ page }) => {
  const who = await buyer(page)
  add(who, '00000000-0000-4000-8000-00000000b001', 10)
  add(who, '00000000-0000-4000-8000-00000000b002', 5)
  await page.goto(`${portal}/cart`)
  const line = (name: string): Locator => page.getByRole('list', { name: 'Cart' }).getByRole('listitem').filter({ hasText: name }).locator('.photo')
  await shows(line('Premium Date Fruit Syrup'), /\/syrup1/)
  await shows(line('Oats Cereal Mix'), /\/oats1/)
  const size = (page.viewportSize()?.width ?? 0) < 650 ? 64 : 88
  const frame = await line('Oats Cereal Mix').boundingBox()
  expect([frame?.width, frame?.height]).toEqual([size, size])
  await fits(page)
})
