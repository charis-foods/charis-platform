import { expect, test } from '../../framework/fixtures'

test('the browser is headless', ({ page }, info) => {
  expect(info.project.use.headless).toBe(true)
  expect(page.context().browser()?.isConnected()).toBe(true)
})
