import { expect, test } from '../../framework/fixtures'
import { portalUrl } from '../../framework/urls'

test('a signed-out order link returns to the order after signing in', async ({ portal }) => {
  const { who, id } = await portal.withPlacedOrder()
  await portal.forgetSession()
  await portal.order(id).open()
  await portal.expectTitle('Welcome back')
  await portal.signIn.submit(who)
  await expect(portal.page).toHaveURL(`${portalUrl}/orders/${id}`)
  await portal.expectTitle(/^Order /)
})

test("another distributor's order is not found, by any address", async ({ portal, otherPortal }) => {
  const { id } = await portal.withPlacedOrder()
  await otherPortal.asNewDistributor()
  for (const path of [`/orders/${id}`, `/orders/${id}/invoice`, `/orders/${id}/pay`, '/orders/nonsense']) {
    await otherPortal.goto(path)
    await otherPortal.expectTitle('Order not found')
  }
})
