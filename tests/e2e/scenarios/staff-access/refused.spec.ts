import { randomUUID } from 'node:crypto'
import { expect, test } from '../../framework/fixtures'
import { people } from '../../framework/people'
import { makeStaff } from '../../../auth/local'

test('anyone else is refused and signed out', async ({ admin }) => {
  const everyone = [await people.user(), await people.staff('removed'), await people.distributor()]
  for (const who of everyone) {
    await admin.signIn.enter(who)
    await expect(admin.alert).toHaveText("This account doesn't have staff access. You have been signed out.")
    await expect.poll(() => admin.page.evaluate(() => Object.keys(sessionStorage).length)).toBe(0)
  }
})

test('every staff page sends a signed-out person to sign in, with no data', async ({ admin }) => {
  const id = randomUUID()
  for (const path of ['/', '/applications', '/distributors', `/distributors/${id}`, '/orders', `/orders/${id}`, `/orders/${id}/review`, `/orders/${id}/reconcile`, `/orders/${id}/schedule`, `/orders/${id}/complete`, '/notifications', '/settings/bank', '/outlets', '/outlets/new', '/outlets/towns', '/outlets/types', `/outlets/${id}`]) {
    await admin.goto(path)
    await admin.expectTitle('Staff sign in')
    await expect(admin.page.getByRole('navigation')).toHaveCount(0)
  }
})

test('a person removed while signed in is put out', async ({ admin }) => {
  const user = await people.staff()
  await admin.signIn.enter(user)
  await admin.signIn.enterCode(user.email)
  await admin.expectTitle('Orders dashboard')
  makeStaff(user, 'removed')
  await admin.reload()
  await admin.expectTitle('Staff sign in')
  await expect(admin.alert).toContainText("This account doesn't have staff access.")
})
