import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { call, setStatus, sql } from '../../../auth/local'
import { newDistributor } from '../../../auth/orders'
import { fits } from '../../support/checks'
import { admin, orderCount, portal, second } from '../../support/orders'
import { expect, remember, test } from '../../support/test'
import { confirmWith, heading, staffIn } from '../../support/world'

const syrup = 'Premium Date Fruit Syrup, TEST 500 ml'

test('an applicant waiting for approval browses without prices, cannot order even directly, and orders the same cart once approved', async ({ page, browser }) => {
  const who = await newDistributor(remember)
  setStatus(who.email, 'pending')
  await page.goto(`${portal}/sign-in`)
  await page.getByLabel('Email').fill(who.email)
  await page.getByLabel('Password').fill(who.password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await heading(page, 'Thanks, Ada Test. Charis is reviewing your application')
  await expect(page.getByText('Prices and checkout open after approval.')).toBeVisible()
  await page.getByRole('link', { name: 'Browse products' }).click()
  await heading(page, 'Products')
  await expect(page.getByText('Prices appear once Charis approves your account.')).toBeVisible()
  await expect(page.locator('.variant').filter({ hasText: '500 ml' }).first()).toContainText('Price shown after approval, sold per carton')
  await expect(page.locator('main')).not.toContainText('₦')
  await fits(page)
  await page.getByRole('button', { name: `Add ${syrup} to cart` }).click()
  await expect(page.getByText('Added to your cart.')).toBeVisible()
  await page.goto(`${portal}/cart`)
  await expect(page.getByText('Charis is reviewing your application. You can order once it is approved.')).toBeVisible()
  await expect(page.getByLabel(`Quantity of ${syrup}`)).toHaveValue('10')
  await expect(page.getByRole('button', { name: 'Place order' })).toBeDisabled()
  await expect(page.locator('main')).not.toContainText('₦')
  const direct = await call(z.object({ message: z.string() }), { path: '/rest/v1/rpc/place_order', token: who.token, body: { idem_key: randomUUID(), quote_hash: 'x'.repeat(64) } })
  expect(direct).toEqual({ status: 403, data: expect.objectContaining({ message: 'not_allowed' }) })
  expect(orderCount(who)).toBe('0')
  const staff = await second(browser, page)
  await staffIn(staff)
  await staff.goto(`${admin}/applications?show=pending&id=${who.distributorId}`)
  await confirmWith(staff, 'Approve distributor', 'Yes, approve')
  await expect.poll(() => sql(`select approval_status from public.distributors where id = '${who.distributorId}'`)).toBe('approved')
  await staff.context().close()
  await page.goto(portal)
  await heading(page, 'Welcome back, Ada Test')
  await page.goto(`${portal}/cart`)
  await expect(page.getByLabel(`Quantity of ${syrup}`)).toHaveValue('10')
  await expect(page.locator('main')).toContainText('₦102,500.00')
  await page.getByRole('button', { name: 'Place order' }).click()
  await heading(page, /^Invoice CHR-INV-/)
  expect(orderCount(who)).toBe('1')
})
