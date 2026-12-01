import { fillCart, newDistributor } from '../../../auth/orders'
import { expectNoSideScroll, smallTargets } from '../../support/checks'
import { expect, remember, test } from '../../support/test'
import { distributorIn } from '../../support/world'

test('the signed-in header with a full cart fits at every width', async ({ page }) => {
  const who = await newDistributor(remember)
  await fillCart(who)
  await distributorIn(page, who.email, who.password)
  for (const width of [320, 375, 649, 650, 700, 768, 820, 880, 960, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(page.locator('.header-nav')).toBeVisible({ visible: width >= 650 })
    await expectNoSideScroll(page)
    expect(await smallTargets(page)).toEqual([])
  }
})
