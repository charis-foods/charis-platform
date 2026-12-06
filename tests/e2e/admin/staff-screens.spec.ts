import { randomUUID } from 'node:crypto'
import { sql } from '../../auth/local'
import { catalogue } from '../framework/catalogue'
import { paidInFull } from '../framework/stages'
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
    await expect(admin.page.getByRole('status').filter({ hasText: `${business} (` })).toContainText(`is approved. The email is on its way. ${trusted}`)
    await expect(admin.page).toHaveURL(`${adminUrl}/applications?show=approved&id=${who.distributorId}`)
    await expect(admin.page.getByRole('heading', { name: business })).toBeVisible()
    await expect(admin.button('Approve distributor')).toHaveCount(0)
    await expect(admin.page.getByRole('heading', { name: `Waiting Foods ${other.distributorId.slice(0, 6)}` })).toHaveCount(0)
    expect(db.approval(who.distributorId)).toBe('approved')
    expect(db.approval(other.distributorId)).toBe('pending')
    await admin.fits()
  })

  await step('Going back shows that the applicant left the waiting list, with no buttons for them', async () => {
    await admin.page.goBack()
    await expect(admin.page).toHaveURL(`${adminUrl}/applications?show=pending&id=${who.distributorId}`)
    await expect(admin.text('This application is not in the waiting list any more.')).toBeVisible()
    await expect(admin.button('Approve distributor')).toHaveCount(0)
    await expect(admin.button('Decline application')).toHaveCount(0)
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

test('an approval refused because another admin decided first moves to the tab the applicant is in now', async ({ admin }) => {
  const who = await people.applicant()
  const business = `Stale Foods ${who.distributorId.slice(0, 6)}`
  renameDistributor(who, { business })
  await admin.as()
  await admin.applications.open('pending', who.distributorId)
  await expect(admin.button('Approve distributor')).toBeVisible()
  sql(`update public.distributors set approval_status = 'approved', version = version + 1 where id = '${who.distributorId}'`)
  await admin.confirm('Approve distributor', 'Yes, approve')
  await expect(admin.page).toHaveURL(`${adminUrl}/applications?show=approved&id=${who.distributorId}`)
  await expect(admin.text('This changed since you opened it. Nothing was changed. Check the details and try again.')).toBeVisible()
  await expect(admin.page.getByRole('heading', { name: business })).toBeVisible()
  await expect(admin.main.locator('.badge').filter({ hasText: 'Approved' }).first()).toBeVisible()
  await expect(admin.button('Approve distributor')).toHaveCount(0)
  await expect(admin.button('Decline application')).toHaveCount(0)
})

test('declining moves to the Declined tab with the same business, and the notice names it', async ({ admin }) => {
  const who = await people.applicant()
  const business = `Decline Shown ${who.distributorId.slice(0, 6)}`
  renameDistributor(who, { business })
  await admin.as()
  await admin.applications.open('pending', who.distributorId)
  await admin.applications.declineMessage.fill('We do not deliver there yet')
  await admin.confirm('Decline application', 'Yes, decline')
  await expect(admin.page).toHaveURL(`${adminUrl}/applications?show=declined&id=${who.distributorId}`)
  await expect(admin.page.getByRole('status').filter({ hasText: `${business} (` })).toContainText('is declined. The email is on its way.')
  await expect(admin.page.getByRole('heading', { name: business })).toBeVisible()
  await expect(admin.button('Decline application')).toHaveCount(0)
  expect(db.approval(who.distributorId)).toBe('declined')
  await admin.fits()
})

test('more money on an order ready for delivery points to recording the delivery', async ({ portal, staff }) => {
  const id = await paidInFull(portal, staff)
  await staff.schedule(id).open()
  await staff.schedule(id).set(7, 'Morning delivery')
  const review = staff.review(id)
  await review.open()
  await review.credit.fillChecked({ amount: '1000', reference: `MORE-${id.slice(0, 6)}` })
  await review.record.click()
  await expect(review.text('Money recorded. The delivery is already scheduled.', true)).toBeVisible()
  await expect(review.link('Record delivery or reschedule')).toHaveAttribute('href', `/orders/${id}/complete`)
  await expect(review.record).toHaveCount(0)
  await review.fits()
})

test('saving one part of a variant keeps what was typed in another part', async ({ admin }) => {
  const name = `Kept typing ${randomUUID().slice(0, 8)}`
  catalogue.retireAfter(name)
  catalogue.addVariant(catalogue.addProduct(name, 'Tests'), '1 kg', 100000)
  await admin.as()
  await admin.settings.open('products')
  const product = admin.settings.product(name)
  await product.locator('summary').click()
  const variant = admin.settings.variant(product, '1 kg')
  await variant.getByLabel('Distributor price for 1 kg (₦)').fill('1,234')
  await variant.getByLabel('Minimum').fill('4')
  await variant.getByRole('button', { name: 'Save ordering rules for 1 kg' }).click()
  await expect(admin.text('Saved.', true)).toBeVisible()
  await expect.poll(() => sql(`select v.min_qty from public.product_variants v join public.products p on p.id = v.product_id where p.name = '${name}'`)).toBe('4')
  await expect(variant.getByLabel('Distributor price for 1 kg (₦)')).toHaveValue('1,234')
  await expect(variant.getByLabel('Minimum')).toHaveValue('4')
  await variant.getByRole('button', { name: 'Save distributor price for 1 kg' }).click()
  await expect(variant.getByText('Now ₦1,234.00')).toBeVisible()
  await expect(variant.getByLabel('Minimum')).toHaveValue('4')
})

test('a variant changed by another admin after the form opened is refused, in each part, then shows their values and saves again', async ({ admin }) => {
  const name = `Stale variant ${randomUUID().slice(0, 8)}`
  catalogue.retireAfter(name)
  const variantId = catalogue.addVariant(catalogue.addProduct(name, 'Tests'), '1 kg', 100000)
  const rules = (): string => sql(`select concat_ws(',', units_per_ordering_unit, min_qty, qty_increment) from public.product_variants where id = '${variantId}'`)
  const price = (): string => sql(`select price_kobo from public.variant_prices where variant_id = '${variantId}'`)
  await admin.as()
  await admin.settings.open('products')
  const product = admin.settings.product(name)
  await product.locator('summary').click()
  const variant = admin.settings.variant(product, '1 kg')
  const reloaded = admin.text('Another admin changed this while you had it open. Their values are shown now. Nothing was saved. Make your change again if you still need it.')

  await step('Ordering rules: another admin saves first, so this save is refused and their values are shown', async () => {
    await variant.getByLabel('Distributor price for 1 kg (₦)').fill('1,500')
    await variant.getByLabel('Minimum').fill('6')
    sql(`update public.product_variants set min_qty = 9, units_per_ordering_unit = 24, version = version + 1 where id = '${variantId}'`)
    await variant.getByRole('button', { name: 'Save ordering rules for 1 kg' }).click()
    await expect(reloaded).toBeVisible()
    expect(rules()).toBe('24,9,1')
    await expect(variant.getByLabel('Minimum')).toHaveValue('9')
    await expect(variant.getByLabel('Units in each')).toHaveValue('24')
    await expect(variant.getByLabel('Distributor price for 1 kg (₦)')).toHaveValue('1,500')
  })

  await step('Ordering rules: a change made again saves, and keeps their other values', async () => {
    await variant.getByLabel('Step').fill('3')
    await variant.getByRole('button', { name: 'Save ordering rules for 1 kg' }).click()
    await expect(admin.text('Saved.', true)).toBeVisible()
    await expect.poll(rules).toBe('24,9,3')
    await expect(variant.getByLabel('Distributor price for 1 kg (₦)')).toHaveValue('1,500')
  })

  await step('Distributor price: another admin saves first, so this save is refused and their price is shown', async () => {
    sql(`update public.variant_prices set price_kobo = 200000, version = version + 1 where variant_id = '${variantId}'`)
    await variant.getByRole('button', { name: 'Save distributor price for 1 kg' }).click()
    await expect(reloaded).toBeVisible()
    expect(price()).toBe('200000')
    await expect(variant.getByLabel('Distributor price for 1 kg (₦)')).toHaveValue('2000')
    await expect(variant.getByLabel('Step')).toHaveValue('3')
  })

  await step('Distributor price: a price entered again saves, and the ordering rules stay', async () => {
    await variant.getByLabel('Distributor price for 1 kg (₦)').fill('2,500')
    await variant.getByRole('button', { name: 'Save distributor price for 1 kg' }).click()
    await expect.poll(price).toBe('250000')
    await expect(variant.getByText('Now ₦2,500.00')).toBeVisible()
    expect(rules()).toBe('24,9,3')
  })
})
