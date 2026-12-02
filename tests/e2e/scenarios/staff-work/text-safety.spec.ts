import { expect, test } from '../../framework/fixtures'
import { orderFor, people, renameDistributor } from '../../framework/people'

test('text typed by anyone is shown as text', async ({ admin }) => {
  const who = await people.distributor()
  renameDistributor(who, { business: '<img src=x onerror=alert(1)>', contact: '<b>A</b>' })
  const id = await orderFor(who)
  await admin.as()
  for (const path of [`/distributors/${who.distributorId}`, `/orders/${id}`, `/orders/${id}/review`]) {
    await admin.goto(path)
    await expect(admin.main).toContainText('<img src=x onerror=alert(1)>')
    expect(await admin.page.locator('img[src="x"]').count()).toBe(0)
  }
})
