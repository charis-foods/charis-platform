import { cutOff } from '../../framework/browser'
import { db } from '../../framework/db'
import { mail } from '../../framework/mail'
import { expect, test } from '../../framework/fixtures'

test('close and reopen an account', async ({ portal, staff }) => {
  const { who, id } = await portal.withPlacedOrder()
  await staff.as()
  const account = staff.distributors
  await account.open(who.distributorId)
  await account.button('Close account').click()
  await expect(account.fieldErrors).toHaveText(['Write a message for the distributor', 'Write the reason'])
  await account.explain('Duplicate account', 'Found two')
  await account.button('Close account').click()
  await expect(account.text(`This open order stays in your queues: ${db.orderNumber(id)}.`)).toBeVisible()
  await account.button('Yes, close account').click()
  await expect(account.page.getByRole('heading', { name: 'Reopen account' })).toBeVisible()
  await portal.reload()
  await portal.expectTitle('Welcome back')
  await portal.signIn.enter(who)
  await expect(portal.alert).toContainText("We couldn't sign you in.")
  await staff.confirm('Reopen account', 'Yes, reopen account')
  await expect(account.page.getByRole('heading', { name: 'Close account' })).toBeVisible()
  await portal.button('Sign in').click()
  await expect(portal.alert).toContainText("We couldn't sign you in.")
  await portal.passwords.askForReset(who.email)
  await portal.page.goto(await mail.latestLink(who.email))
  await portal.passwords.setNew('another-long-password')
  await portal.expectTitle('Welcome back, Ada Test')
  await portal.order(id).open()
  await portal.expectTitle(/^Order /)
})

test('if the orders cannot be loaded, closing does not claim there are none', async ({ portal, staff }) => {
  const { who } = await portal.withPlacedOrder()
  await staff.as()
  const account = staff.distributors
  await cutOff(account.page, '**/rest/v1/admin_order_list*')
  await account.open(who.distributorId)
  await account.explain('Duplicate account', 'Found two')
  await account.button('Close account').click()
  await expect(account.text('The orders have not loaded, so open orders are not listed here. Check the Orders list before you close the account.')).toBeVisible()
  await expect(account.text(/open orders? stays? in your queues/)).toHaveCount(0)
  await account.button('Go back').click()
})
