import { admin } from '../../support/staff'
import { expect, test } from '../../support/test'
import { staffIn } from '../../support/world'

test('if the server cannot be reached nothing is shown as saved', async ({ page }) => {
  await staffIn(page)
  await page.goto(`${admin}/settings/general`)
  await page.route('**/rpc/update_settings', (route) => route.abort())
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText("We couldn't reach Charis.", { timeout: 20_000 })
  await expect(page.getByText('Saved.')).toHaveCount(0)
  await page.route('**/rest/v1/admin_order_list*', (route) => route.abort())
  await page.goto(`${admin}/orders`)
  await expect(page.getByRole('alert')).toContainText("We couldn't reach Charis.", { timeout: 20_000 })
  await page.unroute('**/rest/v1/admin_order_list*')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('alert')).toHaveCount(0)
})
