import { sql } from '../../auth/local'
import { db } from '../framework/db'
import { expect, test } from '../framework/fixtures'
import { people, renameDistributor } from '../framework/people'
import { step } from '../framework/step'
import { adminUrl } from '../framework/urls'

test('approving keeps the approved business on screen, says the phone becomes the trusted payout number, and the distributor page shows it', async ({ admin }) => {
  const who = await people.applicant()
  const business = `Approve Foods ${who.distributorId.slice(0, 6)}`
  renameDistributor(who, { business })
  const other = await people.applicant()
  renameDistributor(other, { business: `Waiting Foods ${other.distributorId.slice(0, 6)}` })
  const phone = sql(`select phone from public.distributors where id = '${who.distributorId}'`)
  const trusted = `Their phone on file, ${phone}, becomes the number Charis calls before paying them supermarket shares.`
  await admin.as()
  await admin.applications.open('pending', who.distributorId)

  await step('The confirm step says the phone on file becomes the trusted number', async () => {
    await admin.button('Approve distributor').click()
    await expect(admin.page.locator('.confirm').getByText(trusted)).toBeVisible()
    await admin.button('Yes, approve').click()
  })

  await step('After approving, the approved business stays open with a clear result, and no approve button is left', async () => {
    await expect(admin.page.getByRole('status').filter({ hasText: `${business} (` })).toContainText(`is approved and has been emailed. ${trusted}`)
    await expect(admin.page).toHaveURL(`${adminUrl}/applications?show=approved&id=${who.distributorId}`)
    await expect(admin.page.getByRole('heading', { name: business })).toBeVisible()
    await expect(admin.button('Approve distributor')).toHaveCount(0)
    await expect(admin.page.getByRole('heading', { name: `Waiting Foods ${other.distributorId.slice(0, 6)}` })).toHaveCount(0)
    expect(db.approval(who.distributorId)).toBe('approved')
    expect(db.approval(other.distributorId)).toBe('pending')
    await admin.fits()
  })

  await step('The distributor page shows the trusted number for payouts', async () => {
    await admin.distributors.open(who.distributorId)
    await expect(admin.main.locator('dt:text-is("Trusted number for payouts") + dd')).toContainText(`${phone}, set `)
    await expect(admin.main.locator('dt:text-is("Trusted number for payouts") + dd')).toContainText('(Phone on file at approval)')
    await admin.fits()
  })
})

test('an application that left the list is not swapped for another applicant', async ({ admin }) => {
  const who = await people.applicant()
  await admin.as()
  await admin.applications.open('pending', who.distributorId)
  await expect(admin.button('Approve distributor')).toBeVisible()
  sql(`update public.distributors set approval_status = 'declined' where id = '${who.distributorId}'`)
  await admin.page.goto(`${adminUrl}/applications?show=pending&id=${who.distributorId}`)
  await expect(admin.text('This application is not in the waiting list any more.')).toBeVisible()
  await expect(admin.button('Approve distributor')).toHaveCount(0)
  await admin.button('Show the waiting list').click()
  await expect(admin.page).toHaveURL(`${adminUrl}/applications?show=pending`)
})

test('after confirming a payment the review page shows the next step, and its alert clears', async ({ portal, staff }) => {
  const { id } = await portal.withPlacedOrder()
  await portal.reportPayment(id)
  const invoice = sql(`select invoice_number from public.orders where id = '${id}'`)
  await staff.as()

  await step('The "Payment submitted" alert is listed while the payment waits', async () => {
    await staff.notifications.open()
    await expect(staff.notifications.panel('Dashboard alerts')).toContainText(`Payment submitted: ${invoice}`)
  })

  const review = staff.review(id)
  await review.accept()

  await step('No blank form stays; the next step is Schedule delivery', async () => {
    await expect(review.text('Payment confirmed. Next, schedule the delivery.', true)).toBeVisible()
    await expect(review.link('Schedule delivery')).toHaveAttribute('href', `/orders/${id}/schedule`)
    await expect(review.record).toHaveCount(0)
    await expect(review.credit.checked).toHaveCount(0)
    await review.fits()
  })

  await step('Record more money opens the form again', async () => {
    await review.button('Record more money').click()
    await expect(review.record).toBeVisible()
    await expect(review.link('Schedule delivery')).toHaveCount(0)
  })

  await step('The alert is gone once the payment is confirmed', async () => {
    await staff.notifications.open()
    await expect(staff.notifications.panel('Dashboard alerts')).not.toContainText(`Payment submitted: ${invoice}`)
  })
})
