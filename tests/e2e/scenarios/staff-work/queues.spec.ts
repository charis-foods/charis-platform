import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'
import { watchProblems } from '../../framework/layout'
import { orderFor, people } from '../../framework/people'

test('queues show counts, ages and over 24 hours', async ({ admin }) => {
  const id = await orderFor(await people.distributor())
  db.ageConfirmed(id)
  const problems = watchProblems(admin.page)
  await admin.as()
  const tile = admin.link(/^Confirmed, to schedule/)
  await expect(tile).toContainText('over 24 hours')
  await expect(tile.locator('.tile-age')).toHaveCSS('color', 'rgb(198, 40, 40)')
  await tile.click()
  await expect(admin.link(new RegExp(`^Schedule ${db.orderNumber(id)}`))).toBeVisible()
  await admin.fits()
  expect(problems).toEqual([])
})
