import { expectHeadless } from '../../support/checks'
import { portal } from '../../support/orders'
import { expect, test } from '../../support/test'

test('the browser is headless', async ({ page, browserName }, info) => {
  expect(info.project.use.headless).toBe(true)
  await page.goto(portal)
  if (browserName === 'chromium') await expectHeadless(page)
})
