import { expect, test } from '../../framework/fixtures'
import { expectHeadless } from '../../framework/layout'

test('the browser is headless', async ({ portal, browserName }, info) => {
  expect(info.project.use.headless).toBe(true)
  await portal.goto()
  if (browserName === 'chromium') await expectHeadless(portal.page)
})
