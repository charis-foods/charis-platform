import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { call } from '../../../auth/local'
import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'
import { people } from '../../framework/people'

test('an applicant waiting for approval browses without prices, cannot order even directly, and orders the same cart once approved', async ({ portal, staff }) => {
  const who = await people.applicant()
  await portal.signIn.as(who, 'Thanks, Ada Test. Charis is reviewing your application')
  await expect(portal.text('Prices and checkout open after approval.')).toBeVisible()
  await portal.link('Browse products').click()
  await portal.expectTitle('Products')
  await expect(portal.text('Prices appear once Charis approves your account.')).toBeVisible()
  await expect(portal.products.variant('500 ml')).toContainText('Price shown after approval, sold per carton')
  await expect(portal.main).not.toContainText('₦')
  await portal.fits()
  await portal.products.add()
  await portal.cart.open()
  await expect(portal.text('Charis is reviewing your application. You can order once it is approved.')).toBeVisible()
  await expect(portal.cart.quantity()).toHaveValue('10')
  await expect(portal.cart.place).toBeDisabled()
  await expect(portal.main).not.toContainText('₦')
  const direct = await call(z.object({ message: z.string() }), { path: '/rest/v1/rpc/place_order', token: who.token, body: { idem_key: randomUUID(), quote_hash: 'x'.repeat(64) } })
  expect(direct).toEqual({ status: 403, data: expect.objectContaining({ message: 'not_allowed' }) })
  expect(db.ordersOf(who.distributorId)).toBe('0')
  await staff.as()
  await staff.applications.open('pending', who.distributorId)
  await staff.confirm('Approve distributor', 'Yes, approve')
  await expect.poll(() => db.approval(who.distributorId)).toBe('approved')
  await portal.goto()
  await portal.expectTitle('Welcome back, Ada Test')
  await portal.cart.open()
  await expect(portal.cart.quantity()).toHaveValue('10')
  await expect(portal.main).toContainText('₦102,500.00')
  await portal.cart.placeOrder()
  expect(db.ordersOf(who.distributorId)).toBe('1')
})
