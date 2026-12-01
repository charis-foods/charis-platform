import { expect, test } from '../../support/test'

test('the browser is headless', ({ page }, info) => {
  expect(info.project.use.headless).toBe(true)
  expect(page.context().browser()?.isConnected()).toBe(true)
})
