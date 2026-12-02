import { expect, test } from '../../framework/fixtures'
import { expectNoSideScroll, smallTargets } from '../../framework/layout'
import { cartFor, people } from '../../framework/people'

test('the signed-in header with a full cart fits at every width', async ({ portal }) => {
  const who = await people.distributor()
  await cartFor(who)
  await portal.signIn.as(who)
  for (const width of [320, 375, 649, 650, 700, 768, 820, 880, 960, 1024, 1440]) {
    await portal.page.setViewportSize({ width, height: 900 })
    await expect(portal.page.locator('.header-nav')).toBeVisible({ visible: width >= 650 })
    await expectNoSideScroll(portal.page)
    expect(await smallTargets(portal.page)).toEqual([])
  }
})
