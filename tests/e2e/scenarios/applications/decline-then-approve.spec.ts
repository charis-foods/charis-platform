import { sql } from '../../../auth/local'
import { newDistributor } from '../../../auth/orders'
import { admin, portal, second } from '../../support/orders'
import { expect, remember, test } from '../../support/test'
import { confirmWith, heading, staffIn } from '../../support/world'

test('decline an application, then approve it later', async ({ page, browser }) => {
  const staff = await second(browser, page)
  const who = await newDistributor(remember)
  sql(`update public.distributors set approval_status = 'pending', business_name = 'Decline Foods ${who.distributorId.slice(0, 6)}' where id = '${who.distributorId}'`)
  await staffIn(staff)
  await staff.goto(`${admin}/applications?show=pending&id=${who.distributorId}`)
  await staff.getByRole('button', { name: 'Decline application' }).click()
  await expect(staff.locator('.field-error')).toHaveText('Write a message for the applicant')
  await staff.getByLabel('Message when declining (the applicant will see this)').fill('We do not deliver there yet')
  await confirmWith(staff, 'Decline application', 'Yes, decline')
  await expect.poll(() => sql(`select approval_status from public.distributors where id = '${who.distributorId}'`)).toBe('declined')
  await page.goto(`${portal}/sign-in`)
  await page.getByLabel('Email').fill(who.email)
  await page.getByLabel('Password').fill(who.password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await heading(page, 'Charis could not approve your application')
  await expect(page.getByText('From Charis: We do not deliver there yet')).toBeVisible()
  for (const path of ['/products', '/cart', '/orders', '/profile']) {
    await page.goto(`${portal}${path}`)
    await heading(page, 'Charis could not approve your application')
  }
  await staff.goto(`${admin}/applications?show=declined&id=${who.distributorId}`)
  await confirmWith(staff, 'Approve distributor', 'Yes, approve')
  await expect.poll(() => sql(`select approval_status from public.distributors where id = '${who.distributorId}'`)).toBe('approved')
  await page.goto(portal)
  await heading(page, 'Welcome back, Ada Test')
  await staff.context().close()
})
