import { expect, test } from '../../framework/fixtures'

test('if the server cannot be reached nothing is shown as saved', async ({ admin }) => {
  await admin.as()
  await admin.settings.open('general')
  await admin.page.route('**/rpc/update_settings', (route) => route.abort())
  await admin.settings.save.click()
  await expect(admin.alert).toContainText("We couldn't reach Charis.", { timeout: 20_000 })
  await expect(admin.text('Saved.')).toHaveCount(0)
  await admin.page.route('**/rest/v1/admin_order_list*', (route) => route.abort())
  await admin.orders.open()
  await expect(admin.alert).toContainText("We couldn't reach Charis.", { timeout: 20_000 })
  await admin.page.unroute('**/rest/v1/admin_order_list*')
  await admin.button('Try again').click()
  await expect(admin.alert).toHaveCount(0)
})
