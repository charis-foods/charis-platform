import { randomUUID } from 'node:crypto'
import { makeStaff } from '../../../auth/local'
import { newDistributor } from '../../../auth/orders'
import { admin, enter, person } from '../../support/staff'
import { expect, remember, test } from '../../support/test'
import { heading } from '../../support/world'

test('anyone else is refused and signed out', async ({ page }) => {
  const [nobody, enrolling, removed] = [await person(), await person(), await person()]
  makeStaff(enrolling, 'enrolling')
  makeStaff(removed, 'removed')
  const distributor = await newDistributor(remember)
  for (const who of [nobody, enrolling, removed, distributor]) {
    await enter(page, who.email, who.password)
    await expect(page.getByRole('alert')).toHaveText("This account doesn't have staff access. You have been signed out.")
    await expect.poll(() => page.evaluate(() => Object.keys(sessionStorage).length)).toBe(0)
  }
})

test('every staff page sends a signed-out person to sign in, with no data', async ({ page }) => {
  const id = randomUUID()
  for (const path of ['/', '/applications', '/distributors', `/distributors/${id}`, '/orders', `/orders/${id}`, `/orders/${id}/review`, `/orders/${id}/reconcile`, `/orders/${id}/schedule`, `/orders/${id}/complete`, '/notifications', '/settings/bank']) {
    await page.goto(`${admin}${path}`)
    await heading(page, 'Staff sign in')
    await expect(page.getByRole('navigation')).toHaveCount(0)
  }
})

test('a person removed while signed in is put out', async ({ page }) => {
  const user = await person()
  makeStaff(user)
  await enter(page, user.email, user.password)
  await heading(page, 'Orders dashboard')
  makeStaff(user, 'removed')
  await page.reload()
  await heading(page, 'Staff sign in')
  await expect(page.getByRole('alert')).toContainText("This account doesn't have staff access.")
})
