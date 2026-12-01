import { testEnv } from '../../env'
import { randomUUID } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { createUser, emailsTo, makeStaff, newEmail, removeEverythingFor, sql, type TestUser } from '../../auth/local'
import { newDistributor, placeOrder } from '../../auth/orders'
import { expectNoSideScroll, lowContrast, smallTargets, watchProblems } from '../checks'
import { heading, png, resetSeedStaff, staffIn } from '../world'

const admin = 'http://localhost:4174'
const emails: string[] = []
const remember = (email: string): void => { emails.push(email) }
test.beforeEach(resetSeedStaff)
test.afterEach(() => { for (const email of emails.splice(0)) removeEverythingFor(email) })
const person = async (): Promise<TestUser> => {
  const email = newEmail()
  remember(email)
  return createUser(email)
}
const fits = async (page: Page): Promise<void> => {
  await expectNoSideScroll(page)
  expect(await lowContrast(page)).toEqual([])
  expect(await smallTargets(page)).toEqual([])
}
const enter = async (page: Page, email: string, password: string): Promise<void> => {
  await page.goto(`${admin}/sign-in`)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

test('staff sign in and out, and nothing is left behind', async ({ page }) => {
  await page.goto(`${admin}/orders?status=delivered`)
  await heading(page, 'Staff sign in')
  await fits(page)
  await page.getByLabel('Email').fill('staff@example.test')
  await page.getByLabel('Password').fill(testEnv.TEST_STAFF_PASSWORD)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await heading(page, 'Orders')
  await expect(page.getByLabel('Status')).toHaveValue('delivered')
  await expect(page.getByText('Signed in as Test Staff · Admin')).toBeVisible()
  await page.getByRole('button', { name: 'Sign out' }).first().click()
  await heading(page, 'Staff sign in')
  await expect(page).toHaveURL(`${admin}/sign-in`)
  expect(await page.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage)])).toEqual([[], []])
})

test('a wrong password and an unknown email show one message', async ({ page }) => {
  for (const [email, password] of [['staff@example.test', 'wrong-password-1'], ['nobody@example.test', 'wrong-password-1']] as const) {
    await enter(page, email, password)
    await expect(page.getByRole('alert')).toHaveText("We couldn't sign you in. Check your email and password, or contact the lead developer.")
  }
})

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

test('staff reset a forgotten password', async ({ page }) => {
  const user = await person()
  makeStaff(user)
  await page.goto(`${admin}/reset-password`)
  await fits(page)
  await page.getByLabel('Email').fill(user.email)
  await page.getByRole('button', { name: 'Send reset link' }).click()
  await expect(page.getByRole('status')).toContainText('a reset link is on its way')
  await expect.poll(async () => (await emailsTo(user.email)).length).toBe(1)
  const link = /https?:\/\/\S+\/auth\/v1\/verify\?[^\s)]+/.exec((await emailsTo(user.email))[0] ?? '')?.[0] ?? ''
  await page.goto(link)
  await heading(page, 'Set a new password')
  await page.goto(`${admin}/orders`)
  await heading(page, 'Set a new password')
  await page.getByLabel(/^New password$/).fill('another-long-password')
  await page.getByLabel(/^Confirm/).fill('another-long-password')
  await page.getByRole('button', { name: 'Save password' }).click()
  await heading(page, 'Orders dashboard')
  await page.getByRole('button', { name: 'Sign out' }).first().click()
  await page.goto(link)
  await heading(page, 'This link no longer works')
})

test('if the server cannot be reached nothing is shown as saved', async ({ page }) => {
  await staffIn(page)
  await page.goto(`${admin}/settings/general`)
  await page.route('**/rpc/update_settings', (route) => route.abort())
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText("We couldn't reach Charis.", { timeout: 20_000 })
  await expect(page.getByText('Saved.')).toHaveCount(0)
  await page.route('**/rest/v1/admin_order_list*', (route) => route.abort())
  await page.goto(`${admin}/orders`)
  await expect(page.getByRole('alert')).toContainText("We couldn't reach Charis.", { timeout: 20_000 })
  await page.unroute('**/rest/v1/admin_order_list*')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('general settings: rules, saving, history, and a stale screen', async ({ page, browser }) => {
  const before = sql(`select row_to_json(s) from public.settings s`)
  try {
    await staffIn(page)
    await page.goto(`${admin}/settings/general`)
    await fits(page)
    const other = await (await browser.newContext()).newPage()
    await staffIn(other, 'staff-two@example.test')
    await other.goto(`${admin}/settings/general`)
    await page.getByLabel('Lead time, calendar days').fill('6')
    await page.getByLabel('RC number').fill(' ')
    await page.getByLabel('Notification recipients, one per line').fill('')
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(page.locator('.field-error')).toHaveText(['Enter 7 or more', 'This cannot be empty', 'Enter at least one email address, and check each one'])
    await page.getByLabel('Lead time, calendar days').fill('8')
    await page.getByLabel('RC number').fill('TEST-RC-2')
    await page.getByLabel('Notification recipients, one per line').fill('staff1@example.test\nnot-an-email')
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(page.locator('.field-error')).toHaveText(['Enter at least one email address, and check each one'])
    await page.getByLabel('Notification recipients, one per line').fill('staff1@example.test\nstaff2@example.test')
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(page.getByText('Saved.', { exact: true })).toBeVisible()
    await other.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(other.getByText('This changed since you opened it. Nothing was changed.', { exact: false })).toBeVisible()
    await expect(other.getByLabel('RC number')).toHaveValue('TEST-RC-2')
    await page.goto(`${admin}/settings/history`)
    await expect(page.getByRole('row').filter({ hasText: 'Settings: lead time days' }).first()).toContainText('Test Staff')
    await fits(page)
    await other.context().close()
  } finally {
    sql(`update public.settings s set lead_time_days = x.lead_time_days, seller_rc_number = x.seller_rc_number, notification_recipients = x.notification_recipients, version = s.version + 1 from json_populate_record(null::public.settings, '${before.replaceAll("'", "''")}') x where s.id = 1`)
  }
})

test('products: add, image, variant, price, restriction, show to distributors', async ({ page }) => {
  const name = `Test product ${randomUUID().slice(0, 8)}`
  await staffIn(page)
  await page.goto(`${admin}/settings/products`)
  const add = page.locator('.work-panel').filter({ has: page.getByRole('heading', { name: 'Add product' }) })
  await add.getByRole('button', { name: 'Add product' }).click()
  await expect(add.locator('.field-error')).toHaveText(['Enter the name', 'Enter the category'])
  await add.getByLabel('Product name').fill(name)
  await add.getByLabel('Category').fill('Tests')
  await add.getByLabel('Image (JPG or PNG)').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: png })
  await expect(add.getByText('Uploaded. Press Save to use it.')).toBeVisible()
  await add.getByRole('button', { name: 'Add product' }).click()
  await expect(page.getByText('Saved.', { exact: true })).toBeVisible()
  const product = page.locator('details').filter({ hasText: name })
  await product.locator('summary').click()
  await product.getByLabel('Size or variant').fill('1 kg')
  await product.getByRole('button', { name: 'Add variant' }).click()
  await expect(product.locator('legend').filter({ hasText: '1 kg' })).toBeVisible()
  const variant = product.locator('fieldset.credit').filter({ has: page.locator('legend', { hasText: /^1 kg$/ }) })
  await variant.getByLabel('Sold per').selectOption('carton')
  await variant.getByLabel('Units in each').fill('12')
  await variant.getByLabel('Minimum').fill('2')
  await variant.getByLabel('Step').fill('2')
  await variant.getByLabel('Available to order').check()
  await variant.getByRole('button', { name: 'Save 1 kg' }).click()
  await expect(variant.getByText('Set a price first')).toBeVisible()
  await variant.getByLabel('Price of 1 kg (₦)').fill('19.999')
  await variant.getByRole('button', { name: 'Save price of 1 kg' }).click()
  await expect(variant.getByText('Enter the price in naira')).toBeVisible()
  await variant.getByLabel('Price of 1 kg (₦)').fill('0')
  await variant.getByRole('button', { name: 'Save price of 1 kg' }).click()
  await expect(variant.getByText('Enter the price in naira')).toBeVisible()
  await variant.getByLabel('Price of 1 kg (₦)').fill('₦1,999.15')
  await variant.getByRole('button', { name: 'Save price of 1 kg' }).click()
  await expect(variant.getByText('Now ₦1,999.15')).toBeVisible()
  await variant.getByLabel('Sold per').selectOption('carton')
  await variant.getByLabel('Units in each').fill('12')
  await variant.getByLabel('Minimum').fill('2')
  await variant.getByLabel('Step').fill('2')
  await variant.getByLabel('Available to order').check()
  await variant.getByRole('button', { name: 'Save 1 kg' }).click()
  await expect.poll(() => sql(`select v.available from public.product_variants v join public.products p on p.id = v.product_id where p.name = '${name}'`)).toBe('t')
  await variant.getByLabel('FCT').click()
  await expect.poll(() => sql(`select count(*) from public.variant_restrictions r join public.product_variants v on v.id = r.variant_id join public.products p on p.id = v.product_id where p.name = '${name}'`)).toBe('1')
  await product.getByLabel('Shown to distributors').check()
  await product.getByRole('button', { name: 'Save product' }).click()
  await expect.poll(() => sql(`select active from public.products where name = '${name}'`)).toBe('t')
  await fits(page)
  const who = await newDistributor(remember)
  await page.goto('http://localhost:4173/sign-in')
  await page.getByLabel('Email').fill(who.email)
  await page.getByLabel('Password').fill(who.password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await heading(page, 'Welcome back, Ada Test')
  await page.goto('http://localhost:4173/products')
  await page.getByLabel('Search products').fill(name)
  await expect(page.getByText('₦1,999.15 per carton')).toBeVisible()
  await expect(page.getByText('Carton of 12')).toBeVisible()
  await expect.poll(() => page.locator('.product-photo img').evaluate((e) => e instanceof HTMLImageElement && e.naturalWidth > 0)).toBe(true)
  await fits(page)
  sql(`update public.products set active = false, name = name || ' (old)' where name = '${name}'`)
})

test('zones and places', async ({ page }) => {
  await staffIn(page)
  await page.goto(`${admin}/settings/zones`)
  await fits(page)
  try {
    await page.getByRole('button', { name: 'Add zone' }).click()
    await expect(page.locator('.field-error')).toHaveText('Choose a state')
    await page.getByLabel('State or FCT').selectOption('Oyo')
    await page.getByLabel('Delivery charge (₦)', { exact: true }).fill('3,500')
    await page.getByRole('button', { name: 'Add zone' }).click()
    await expect(page.getByLabel('Delivery charge, Oyo, whole state (₦)')).toHaveValue('3500')
    const zone = page.locator('fieldset.credit').filter({ hasText: 'Oyo, whole state' })
    await expect(zone.getByLabel('Enabled')).not.toBeChecked()
    await zone.getByLabel('Enabled').check()
    await zone.getByRole('button', { name: 'Save Oyo, whole state' }).click()
    await expect.poll(() => sql(`select enabled || ' ' || charge_kobo from public.delivery_zones where state = 'Oyo'`)).toBe('true 350000')
    await page.getByLabel('State or FCT').selectOption('Oyo')
    await page.getByRole('button', { name: 'Add zone' }).click()
    await expect(page.getByText('That zone is already here')).toBeVisible()
    const place = `Test Place ${randomUUID().slice(0, 6)}`
    await page.goto(`${admin}/settings/places`)
    await page.getByLabel('State or FCT').selectOption('Oyo')
    await page.getByLabel('City / LGA').fill(place)
    await page.getByRole('button', { name: 'Add place' }).click()
    await expect(page.getByText('Saved.', { exact: true })).toBeVisible()
    expect(sql(`select count(*) from public.locations where city_lga = '${place}'`)).toBe('1')
    sql(`delete from public.locations where city_lga = '${place}'`)
  } finally {
    sql(`delete from public.delivery_zones where state = 'Oyo'`)
  }
})

test('notifications: test email, unsent, resend, resend of one already sent, alerts', async ({ page }) => {
  await staffIn(page)
  await page.goto(`${admin}/notifications`)
  await page.getByRole('button', { name: 'Send test email', exact: true }).click()
  await expect(page.getByText('Saved.', { exact: true })).toBeVisible()
  await expect.poll(() => sql(`select status from public.notification_jobs where template = 'test' order by created_at desc limit 1`), { timeout: 20_000 }).toBe('sent')
  const recipient = `r-${randomUUID().slice(0, 8)}@example.test`
  sql(`insert into public.notification_jobs (audience, recipient, template, payload, status, created_at, last_error) values ('owner', '${recipient}', 'owner_notice', '{"app": "admin", "subject": "Test", "text": "Test"}', 'failed', now(), 'The email provider answered 422')`)
  try {
    await page.goto(`${admin}/notifications`)
    const row = page.locator('.work-panel').filter({ has: page.getByRole('heading', { name: 'Unsent emails' }) }).locator('li').filter({ hasText: recipient })
    await expect(row).toContainText('Failed')
    await expect(row).toContainText('The email provider answered 422')
    await fits(page)
    await row.getByRole('button', { name: /^Resend/ }).click()
    await expect.poll(() => sql(`select string_agg(status, ',' order by created_at) from public.notification_jobs where recipient = '${recipient}'`), { timeout: 20_000 }).toBe('failed,sent')
    await page.goto(`${admin}/notifications?q=${recipient}`)
    const sent = page.locator('.work-panel').filter({ has: page.getByRole('heading', { name: 'All emails' }) }).locator('li').filter({ hasText: 'Accepted by the email provider' })
    await sent.getByRole('button', { name: /^Resend/ }).click()
    await expect(sent.getByText('The first email may have arrived. Send it again?')).toBeVisible()
    expect(sql(`select count(*) from public.notification_jobs where recipient = '${recipient}'`)).toBe('2')
    await sent.getByRole('button', { name: 'Yes, send again' }).click()
    await expect.poll(() => sql(`select count(*) from public.notification_jobs where recipient = '${recipient}'`)).toBe('3')
  } finally {
    sql(`update public.notification_jobs set replaced_by = null where recipient = '${recipient}'; delete from public.notification_jobs where recipient = '${recipient}'`)
  }
  const title = `Alert ${randomUUID().slice(0, 8)}`
  sql(`insert into public.admin_notifications (type, title, created_at) values ('bank_change_refused', '${title}', now())`)
  await page.reload()
  await page.getByRole('button', { name: `Mark seen: ${title}` }).click()
  await expect(page.getByText(title)).toHaveCount(0)
  sql(`delete from public.admin_notifications where title = '${title}'`)
})

test('search finds an order every way, and each filter narrows it', async ({ page }) => {
  const who = await newDistributor(remember)
  const id = await placeOrder(who)
  const [number, invoice, reference] = sql(`select o.order_number || ',' || o.invoice_number || ',' || d.dealer_ref from public.orders o join public.distributors d on d.id = o.distributor_id where o.id = '${id}'`).split(',')
  const payer = `Payer ${randomUUID().slice(0, 8)}`
  sql(`insert into public.payment_submissions (order_id, idempotency_key, request_hash, reported_amount_kobo, payment_date, payer_name, submitted_at) values ('${id}', gen_random_uuid(), 'x', 1, current_date, '${payer}', now())`)
  await staffIn(page)
  for (const text of [number, invoice, reference, payer]) {
    await page.goto(`${admin}/orders`)
    await page.getByLabel('Dealer ref, invoice, order, business or payer').fill(text ?? '')
    await page.getByRole('button', { name: 'Search' }).click()
    await expect(page.getByRole('link', { name: `Open ${number ?? ''}` })).toBeVisible()
    await expect(page.locator('.queue-row')).toHaveCount(1)
  }
  await page.goto(`${admin}/orders?q=${number ?? ''}&status=delivered`)
  await expect(page.getByText('Nothing here yet.')).toBeVisible()
  await page.goto(`${admin}/orders?q=${number ?? ''}&state=FCT`)
  await expect(page.getByText('Nothing here yet.')).toBeVisible()
  await page.goto(`${admin}/orders?q=${number ?? ''}&to=2020-01-01`)
  await expect(page.getByText('Nothing here yet.')).toBeVisible()
  await page.goto(`${admin}/orders?q=${number ?? ''}&status=awaiting_payment&state=Lagos&from=2020-01-01`)
  await expect(page.locator('.queue-row')).toHaveCount(1)
  for (const odd of ['%', '_', '"', ',', '(', ')', '\\', "'", '*']) {
    await page.goto(`${admin}/orders?q=${encodeURIComponent(odd + randomUUID())}`)
    await expect(page.getByText('Nothing here yet.')).toBeVisible()
    await expect(page.getByRole('alert')).toHaveCount(0)
  }
})

test('queues show counts, ages and over 24 hours', async ({ page }) => {
  const who = await newDistributor(remember)
  const id = await placeOrder(who)
  sql(`begin; set local session_replication_role = replica; update public.orders set status = 'payment_confirmed', payment_confirmed_at = now(), earliest_delivery_date = current_date + 7, lead_time_days_applied = 7, status_changed_at = now() - interval '24 hours 1 minute' where id = '${id}'; commit`)
  const problems = watchProblems(page)
  await staffIn(page)
  const tile = page.getByRole('link', { name: /^Confirmed, to schedule/ })
  await expect(tile).toContainText('over 24 hours')
  await tile.click()
  await expect(page.getByRole('link', { name: new RegExp(`^Schedule ${sql(`select order_number from public.orders where id = '${id}'`)}`) })).toBeVisible()
  await fits(page)
  expect(problems).toEqual([])
})

test('a confirmation goes back with Escape and Go back, and sends nothing', async ({ page }) => {
  const who = await newDistributor(remember)
  const id = await placeOrder(who)
  await staffIn(page)
  await page.goto(`${admin}/orders/${id}`)
  await page.getByText('Cancel order', { exact: true }).first().click()
  await page.getByLabel('Message to distributor (they will see this)').fill('Message')
  await page.getByLabel('Reason (admin only)').fill('Reason')
  const button = page.getByRole('button', { name: 'Cancel order', exact: true })
  await button.click()
  await expect(page.getByLabel('Reason (admin only)')).toBeDisabled()
  await expect(page.getByRole('group', { name: 'Confirm: Cancel order' })).toContainText('₦102,500.00')
  await page.keyboard.press('Escape')
  await expect(button).toBeFocused()
  await expect(page.getByLabel('Reason (admin only)')).toHaveValue('Reason')
  await button.click()
  await page.getByRole('button', { name: 'Go back' }).click()
  await expect(button).toBeFocused()
  expect(sql(`select status from public.orders where id = '${id}'`)).toBe('awaiting_payment')
})

test('text typed by anyone is shown as text', async ({ page }) => {
  const who = await newDistributor(remember)
  sql(`update public.distributors set business_name = '<img src=x onerror=alert(1)>', contact_name = '<b>A</b>' where id = '${who.distributorId}'`)
  const id = await placeOrder(who)
  await staffIn(page)
  for (const path of [`/distributors/${who.distributorId}`, `/orders/${id}`, `/orders/${id}/review`]) {
    await page.goto(`${admin}${path}`)
    await expect(page.locator('main')).toContainText('<img src=x onerror=alert(1)>')
    expect(await page.locator('img[src="x"]').count()).toBe(0)
  }
})
