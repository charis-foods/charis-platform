import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { z } from 'zod'
import { call, createUser, emailsTo, makeStaff, newEmail, removeEverythingFor, setStatus, signIn, sql, type TestUser } from '../../auth/local'
import { expectNoSideScroll, isPhone, lowContrast, smallTargets, watchProblems, watchRequests } from '../checks'

const password = 'a-long-password-1'
const failed = "We couldn't sign you in. Check your email and password, or contact Charis."
const offline = "We couldn't reach Charis. Check your connection and try again."

const emails: string[] = []
const newAddress = (): string => {
  const email = newEmail()
  emails.push(email)
  return email
}
test.afterEach(() => { for (const email of emails.splice(0)) removeEverythingFor(email) })

const heading = (page: Page, text: string): Promise<void> => expect(page.getByRole('heading', { level: 1 })).toHaveText(text)
const linkIn = (text: string): string => z.url({ protocol: /^http$/, hostname: /^127\.0\.0\.1$/ }).parse(/https?:\/\/\S+\/auth\/v1\/verify\?[^\s)]+/.exec(text)?.[0])
const latestLink = async (email: string, count = 1): Promise<string> => {
  await expect.poll(async () => (await emailsTo(email)).length, { timeout: 15_000 }).toBe(count)
  return linkIn((await emailsTo(email))[0] ?? '')
}
const fill = async (page: Page, email: string): Promise<void> => {
  await page.getByLabel('Contact name').fill('Ada Test')
  await page.getByLabel('Business or trading name').fill('Ada Foods')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Phone number').fill('+234 803 123 4567')
  await page.getByLabel('State or FCT').selectOption('Lagos')
  await page.getByLabel('City / LGA').selectOption({ label: 'Ikeja' })
  await page.getByLabel('Delivery address').fill('14 Test Street')
}
const apply = async (page: Page, email: string): Promise<string> => {
  await page.goto('/register')
  await fill(page, email)
  await page.getByRole('button', { name: 'Continue' }).click()
  await heading(page, 'Check your email')
  return latestLink(email)
}
const setPasswords = async (page: Page, value: string, again = value): Promise<void> => {
  await page.getByLabel(/^(New p|P)assword$/).fill(value)
  await page.getByLabel(/^Confirm/).fill(again)
}
const submit = (page: Page): Promise<void> => page.getByRole('button', { name: 'Submit application' }).click()
const enter = async (page: Page, email: string, value: string): Promise<void> => {
  await page.goto('/sign-in')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(value)
  await page.getByRole('button', { name: 'Sign in' }).click()
}
const signOut = async (page: Page): Promise<void> => {
  if (isPhone(page)) await page.getByRole('button', { name: 'Open menu' }).click()
  const profile = page.getByRole('navigation', { name: isPhone(page) ? 'Account menu' : 'Account', exact: true }).getByRole('link', { name: 'Profile' })
  const direct = page.getByRole('button', { name: 'Sign out' })
  await expect(profile.or(direct).first()).toBeVisible()
  if (await profile.isVisible()) await profile.click()
  const reply = page.waitForEvent('requestfinished', { predicate: (request) => request.url().includes('/auth/v1/logout') && request.method() === 'POST', timeout: 10_000 }).catch(() => null)
  const lost = page.waitForEvent('requestfailed', { predicate: (request) => request.url().includes('/auth/v1/logout'), timeout: 10_000 }).catch(() => null)
  await page.getByRole('button', { name: 'Sign out' }).click()
  expect(await Promise.race([reply, lost])).not.toBeNull()
  await heading(page, 'Welcome back')
  await expect(page).toHaveURL(/\/sign-in$/)
  await page.waitForLoadState('networkidle')
}
const profile = { contact_name: 'Ada Test', business_name: 'Ada Foods', phone: '08031234567', location_id: 1, delivery_address: '14 Test Street' }
const newUser = async (): Promise<TestUser> => createUser(newAddress())
const newDistributor = async (): Promise<TestUser> => {
  const user = await newUser()
  await call(z.object({ status: z.literal('pending') }), { path: '/rest/v1/rpc/register_distributor', token: await signIn(user), body: { profile, terms_version: '2026-11-30-draft' } })
  return user
}
const reference = (email: string): string => sql(`select dealer_ref from public.distributors where email = '${email}'`)
const count = (email: string): string => sql(`select count(*) from public.distributors where email = '${email}'`)
const stored = (page: Page): Promise<readonly string[]> => page.evaluate(() => [...Object.keys(localStorage).map((k) => `local ${k}`), ...Object.keys(sessionStorage).map((k) => `session ${k}`)].sort())
const fits = async (page: Page): Promise<void> => {
  await expectNoSideScroll(page)
  expect(await lowContrast(page)).toEqual([])
  expect(await smallTargets(page)).toEqual([])
}

test('the browser is headless', ({ page }, info) => {
  expect(info.project.use.headless).toBe(true)
  expect(page.context().browser()?.isConnected()).toBe(true)
})

test('apply, verify, finish, sign out, sign in', async ({ page }) => {
  const [outside, problems] = [watchRequests(page), watchProblems(page)]
  const email = newAddress()
  const link = await apply(page, email)
  await expect(page.getByText('If you already have an account, sign in or use Forgot password.')).toBeVisible()
  await fits(page)
  expect(sql(`select raw_user_meta_data::text from auth.users where email = '${email}'`)).not.toMatch(/Ada|Street|0803/)
  await page.goto(link)
  await heading(page, 'Email verified. Finish your application')
  await expect(page).toHaveURL(/\/complete-profile#?$/)
  await expect(page.getByLabel('Contact name')).toHaveValue('Ada Test')
  await expect(page.getByLabel('City / LGA').locator('option:checked')).toHaveText('Ikeja')
  await expect(page.getByLabel('Email')).toHaveValue(email)
  await expect(page.getByLabel('Email')).not.toBeEditable()
  await expect(page.getByRole('checkbox')).not.toBeChecked()
  await fits(page)
  await setPasswords(page, password)
  await page.getByRole('checkbox').check()
  expect(count(email)).toBe('0')
  await submit(page)
  await heading(page, 'Thanks, Ada Test. Charis is reviewing your application')
  await expect(page).toHaveURL('/')
  expect(reference(email)).toMatch(/^CHR-D-\d{5}$/)
  await expect(page.locator('.reference')).toHaveText(reference(email))
  expect(sql(`select phone || '|' || l.city_lga || '|' || delivery_address from public.distributors d join public.locations l on l.id = d.location_id where email = '${email}'`)).toBe('08031234567|Ikeja|14 Test Street')
  expect(await stored(page)).not.toContain(`local charis-application:${email}`)
  await fits(page)
  await page.reload()
  await heading(page, 'Thanks, Ada Test. Charis is reviewing your application')
  await signOut(page)
  expect(await stored(page)).toEqual([])
  await enter(page, email, password)
  await heading(page, 'Thanks, Ada Test. Charis is reviewing your application')
  expect(outside.filter((url) => !url.startsWith('http://localhost:5173'))).toEqual([])
  expect(problems).toEqual([])
})

test('missing fields are named beside the field, and the rest stays', async ({ page }) => {
  const email = newAddress()
  await page.goto('/register')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.locator('.field-error')).toHaveText(['Enter your contact name', 'Enter your business or trading name', 'Enter your email address', 'Enter your phone number', 'Choose your state', 'Enter your delivery address'])
  await expect(page.getByLabel('Contact name')).toBeFocused()
  await fits(page)
  await expect(page.getByLabel('City / LGA')).toHaveCSS('background-color', 'rgb(248, 248, 248)')
  await expect(page.getByLabel('City / LGA')).toHaveCSS('opacity', '1')
  for (const label of ['Contact name', 'Email', 'Phone number']) {
    const input = page.getByLabel(label)
    await expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(await input.evaluate((e) => document.getElementById(e.getAttribute('aria-describedby') ?? '')?.textContent)).toMatch(/^Enter/)
  }
  await fill(page, email)
  await page.getByLabel('Phone number').fill('0803 123')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.locator('.field-error')).toHaveText(['Enter an 11-digit Nigerian mobile number'])
  await expect(page.getByLabel('Phone number')).toBeFocused()
  await expect(page.getByLabel('Contact name')).toHaveValue('Ada Test')
  await page.getByLabel('State or FCT').selectOption('Rivers')
  await expect(page.getByLabel('City / LGA')).toHaveValue('')
  await page.getByLabel('Phone number').fill('08031234567')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.locator('.field-error')).toHaveText(['Choose your city or LGA'])
  expect(sql(`select count(*) from auth.users where email = '${email}'`)).toBe('0')
})

test('finishing needs a long enough password, twice, and the terms', async ({ page }) => {
  const email = newAddress()
  await page.goto(await apply(page, email))
  await submit(page)
  await expect(page.locator('.field-error')).toHaveText(['Use at least 12 characters.', 'Tick the box to agree to the terms'])
  await expect(page.getByLabel(/^Password/)).toBeFocused()
  await setPasswords(page, password, `${password}x`)
  await submit(page)
  await expect(page.locator('.field-error')).toHaveText(['The two passwords are not the same.', 'Tick the box to agree to the terms'])
  await setPasswords(page, password)
  await submit(page)
  await expect(page.locator('.field-error')).toHaveText(['Tick the box to agree to the terms'])
  await page.waitForTimeout(500)
  expect(count(email)).toBe('0')
  await setPasswords(page, 'é'.repeat(40))
  await page.getByRole('checkbox').check()
  await submit(page)
  await expect(page.locator('.field-error')).toHaveText(['Use a shorter password.'])
  await fits(page)
  expect(count(email)).toBe('0')
})

test('an existing email gets the same screen and creates nothing', async ({ page }) => {
  const { email } = await newDistributor()
  const before = reference(email)
  await page.goto('/register')
  await fill(page, email)
  await page.getByRole('button', { name: 'Continue' }).click()
  await heading(page, 'Check your email')
  expect(count(email)).toBe('1')
  expect(reference(email)).toBe(before)
  expect(await emailsTo(email)).toEqual([])
})

test('the link can be sent again', async ({ page }) => {
  const email = newAddress()
  await apply(page, email)
  await page.waitForTimeout(1200)
  await page.getByRole('button', { name: 'Send again' }).click()
  await expect(page.getByRole('status')).toHaveText('If that address can be used, a link is on its way.')
  await page.goto(await latestLink(email, 2))
  await heading(page, 'Email verified. Finish your application')
})

test('a used link says so and offers a new one', async ({ page, browser }) => {
  const email = newAddress()
  const link = await apply(page, email)
  const other = await browser.newContext()
  await (await other.newPage()).goto(link)
  await other.close()
  await page.goto(link)
  await heading(page, 'This link no longer works')
  await expect(page).toHaveURL('/complete-profile')
  await fits(page)
  await page.getByRole('link', { name: 'Send a new link' }).click()
  await heading(page, 'Become a Charis distributor')
})

test('on another device the form is empty, and another email never sees the details', async ({ page, browser }) => {
  const email = newAddress()
  const link = await apply(page, email)
  const other = await browser.newContext()
  const elsewhere = await other.newPage()
  await elsewhere.goto(link)
  await heading(elsewhere, 'Email verified. Finish your application')
  await expect(elsewhere.getByLabel('Contact name')).toHaveValue('')
  await other.close()
  const second = await newUser()
  await enter(page, second.email, second.password)
  await heading(page, 'Email verified. Finish your application')
  await expect(page.getByLabel('Contact name')).toHaveValue('')
})

test('details older than 7 days, or damaged, are removed', async ({ page }) => {
  const email = newAddress()
  await apply(page, email)
  await page.evaluate((name) => {
    const draft: unknown = JSON.parse(localStorage.getItem(name) ?? '')
    if (typeof draft !== 'object') return
    localStorage.setItem(name, JSON.stringify({ ...draft, savedAt: Date.now() - 7 * 24 * 3600 * 1000 - 1000 }))
    localStorage.setItem('charis-application:bad', '{')
  }, `charis-application:${email}`)
  await page.reload()
  await heading(page, 'Become a Charis distributor')
  expect(await stored(page)).toEqual([])
})

test('a wrong password, an unknown email and a closed account show the same message', async ({ page }) => {
  const user = await newDistributor()
  await enter(page, user.email, 'wrong-password-1')
  await expect(page.getByRole('alert')).toContainText(failed)
  await expect(page.getByLabel('Email')).toHaveValue(user.email)
  await fits(page)
  const wrong = await page.getByRole('alert').textContent()
  await enter(page, newAddress(), password)
  await expect(page.getByRole('alert')).toContainText(failed)
  expect(await page.getByRole('alert').textContent()).toBe(wrong)
  setStatus(user.email, 'closed')
  await enter(page, user.email, user.password)
  await expect(page.getByRole('alert')).toContainText(failed)
  expect(await page.getByRole('alert').textContent()).toBe(wrong)
  await expect(page.getByRole('link', { name: 'Contact Charis' })).toHaveAttribute('href', 'https://foodsfromcharis.com/contact')
  await expect.poll(() => stored(page)).toEqual([])
})

test('a banned login shows the same message', async ({ page }) => {
  const user = await newDistributor()
  sql(`update auth.users set banned_until = now() + interval '1 day' where id = '${user.id}'`)
  await enter(page, user.email, user.password)
  await expect(page.getByRole('alert')).toContainText(failed)
})

test('declined people see only the reason and contact details', async ({ page }) => {
  const user = await newDistributor()
  setStatus(user.email, 'declined', 'We do not deliver there yet.')
  await enter(page, user.email, user.password)
  await heading(page, 'Charis could not approve your application')
  await expect(page.locator('main')).toContainText('From Charis: We do not deliver there yet.')
  await expect(page.locator('main')).toContainText('08000000000 · contact@example.test')
  await expect(page.locator('main')).not.toContainText(reference(user.email))
  await fits(page)
  await page.locator('main').getByRole('button', { name: 'Sign out' }).click()
  await heading(page, 'Welcome back')
})

test('a staff login is told, and signed out', async ({ page }) => {
  const user = await newUser()
  makeStaff(user)
  await enter(page, user.email, user.password)
  await heading(page, 'This is an admin account')
  await expect.poll(() => stored(page)).toEqual([])
  await fits(page)
  await page.getByRole('button', { name: 'Back to sign in' }).click()
  await heading(page, 'Welcome back')
  expect(sql(`select count(*) from auth.sessions where user_id = '${user.id}'`)).toBe('0')
})

test('an account closed while signed in is put out', async ({ page }) => {
  const user = await newDistributor()
  await enter(page, user.email, user.password)
  await heading(page, 'Thanks, Ada Test. Charis is reviewing your application')
  setStatus(user.email, 'closed')
  await page.reload()
  await heading(page, 'Welcome back')
  await expect.poll(() => stored(page)).toEqual([])
})

test('an approved person gets the approved page', async ({ page }) => {
  const user = await newDistributor()
  setStatus(user.email, 'approved')
  await enter(page, user.email, user.password)
  await heading(page, 'Welcome back, Ada Test')
})

test('forgot password: set a new one, and the old one stops', async ({ page }) => {
  const user = await newDistributor()
  await page.goto('/sign-in')
  await page.getByRole('link', { name: 'Forgot password?' }).click()
  await page.getByRole('button', { name: 'Send reset link' }).click()
  await expect(page.locator('.field-error')).toHaveText('Enter your email address')
  await page.getByLabel('Email').fill(user.email)
  await page.getByRole('button', { name: 'Send reset link' }).click()
  await expect(page.getByRole('status')).toHaveText('If that email has an account, a reset link is on its way.')
  await fits(page)
  const link = await latestLink(user.email)
  await page.goto(link)
  await heading(page, 'Set a new password')
  await fits(page)
  await expect(page.getByRole('link', { name: 'Dashboard' })).toHaveCount(0)
  for (const path of ['/', '/sign-in', '/complete-profile', '/update-password']) {
    await page.goto(path)
    await heading(page, 'Set a new password')
  }
  await setPasswords(page, 'short')
  await page.getByRole('button', { name: 'Save password' }).click()
  await expect(page.locator('.field-error')).toHaveText('Use at least 12 characters.')
  await setPasswords(page, password, `${password}x`)
  await page.getByRole('button', { name: 'Save password' }).click()
  await expect(page.locator('.field-error')).toHaveText('The two passwords are not the same.')
  await page.waitForTimeout(500)
  await heading(page, 'Set a new password')
  await setPasswords(page, user.password)
  await page.getByRole('button', { name: 'Save password' }).click()
  await expect(page.locator('.field-error')).toHaveText('Choose a password you have not used here before.')
  await setPasswords(page, password)
  await page.getByRole('button', { name: 'Save password' }).click()
  await heading(page, 'Thanks, Ada Test. Charis is reviewing your application')
  await page.goto('/update-password')
  await heading(page, 'Thanks, Ada Test. Charis is reviewing your application')
  await signOut(page)
  await enter(page, user.email, user.password)
  await expect(page.getByRole('alert')).toContainText(failed)
  await enter(page, user.email, password)
  await heading(page, 'Thanks, Ada Test. Charis is reviewing your application')
  await signOut(page)
  await page.goto(link)
  await heading(page, 'This link no longer works')
  await page.getByRole('link', { name: 'Send a new link' }).click()
  await heading(page, 'Reset your password')
})

test('if the service ever says an email is taken, the person is not told', async ({ page }) => {
  await page.route('**/auth/v1/signup*', (route) => route.fulfill({ status: 422, json: { code: 422, error_code: 'user_already_exists', msg: 'User already registered' } }))
  await page.goto('/register')
  await fill(page, newAddress())
  await page.getByRole('button', { name: 'Continue' }).click()
  await heading(page, 'Check your email')
})

test('a reset for an unknown email looks the same', async ({ page }) => {
  await page.goto('/reset-password')
  await page.getByLabel('Email').fill(newAddress())
  await page.getByRole('button', { name: 'Send reset link' }).click()
  await expect(page.getByRole('status')).toHaveText('If that email has an account, a reset link is on its way.')
})

test('a person who lost the first session finishes through Forgot password', async ({ page }) => {
  const email = newAddress()
  await page.goto(await apply(page, email))
  await heading(page, 'Email verified. Finish your application')
  await signOut(page)
  await page.goto('/reset-password')
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Send reset link' }).click()
  await page.goto(await latestLink(email, 2))
  await setPasswords(page, password)
  await page.getByRole('button', { name: 'Save password' }).click()
  await heading(page, 'Email verified. Finish your application')
  await expect(page.getByLabel('Contact name')).toHaveValue('')
  await expect(page.getByText('Your password is saved.')).toBeVisible()
  await expect(page.getByLabel(/^Password/)).toHaveCount(0)
})

test('double-clicking Submit makes one account', async ({ page }) => {
  const email = newAddress()
  await page.goto(await apply(page, email))
  await setPasswords(page, password)
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Submit application' }).dblclick()
  await heading(page, 'Thanks, Ada Test. Charis is reviewing your application')
  expect(sql(`select count(*) || '/' || (select count(*) from public.distributor_events e join public.distributors d on d.id = e.distributor_id where d.email = '${email}') from public.distributors where email = '${email}'`)).toBe('1/1')
})

test('when the reply to Submit is lost, nothing says success, and pressing again finds the same account', async ({ page }) => {
  const email = newAddress()
  await page.goto(await apply(page, email))
  await heading(page, 'Email verified. Finish your application')
  await page.route('**/rpc/register_distributor', async (route) => { await route.fetch(); await route.abort() }, { times: 1 })
  await page.route('**/rpc/my_account_status', (route) => route.abort())
  await setPasswords(page, password)
  await page.getByRole('checkbox').check()
  await submit(page)
  await expect(page.getByRole('alert')).toContainText(offline)
  await expect(page.getByLabel('Contact name')).toHaveValue('Ada Test')
  await expect(page.getByText('Your password is saved.')).toBeVisible()
  const saved = reference(email)
  expect(saved).toMatch(/^CHR-D-/)
  await page.unroute('**/rpc/my_account_status')
  await submit(page)
  await heading(page, 'Thanks, Ada Test. Charis is reviewing your application')
  expect(reference(email)).toBe(saved)
  expect(count(email)).toBe('1')
})

test('when Submit never arrives, the password is kept and only the rest is sent again', async ({ page }) => {
  const email = newAddress()
  await page.goto(await apply(page, email))
  await page.route('**/rpc/register_distributor', (route) => route.abort())
  await setPasswords(page, password)
  await page.getByRole('checkbox').check()
  await submit(page)
  await expect(page.getByRole('alert')).toContainText(offline)
  expect(count(email)).toBe('0')
  await page.unroute('**/rpc/register_distributor')
  await submit(page)
  await heading(page, 'Thanks, Ada Test. Charis is reviewing your application')
})

test('a refusal from the database is shown beside the field', async ({ page }) => {
  const email = newAddress()
  await page.goto(await apply(page, email))
  await page.route('**/rpc/register_distributor', (route) => {
    const body = z.object({ profile: z.looseObject({}), terms_version: z.string() }).parse(route.request().postDataJSON())
    return route.continue({ postData: JSON.stringify({ ...body, profile: { ...body.profile, phone: '1' }, terms_version: 'old' }) })
  })
  await setPasswords(page, password)
  await page.getByRole('checkbox').check()
  await submit(page)
  await expect(page.locator('.field-error')).toHaveText(['Enter an 11-digit Nigerian mobile number'])
  await expect(page.getByRole('alert')).toHaveText('The terms have changed. Reload this page and read them again.')
  expect(count(email)).toBe('0')
})

test('with no connection, no form shows success and entries stay', async ({ page, context }) => {
  const user = await newDistributor()
  const pages = [
    { path: '/register', ready: () => fill(page, newEmail()), press: 'Continue' },
    { path: '/reset-password', ready: () => page.getByLabel('Email').fill(user.email), press: 'Send reset link' },
    { path: '/sign-in', ready: async () => { await page.getByLabel('Email').fill(user.email); await page.getByLabel('Password').fill(user.password) }, press: 'Sign in' },
  ]
  for (const { path, ready, press } of pages) {
    await page.goto(path)
    await ready()
    await context.setOffline(true)
    await page.getByRole('button', { name: press }).click()
    await expect(page.getByRole('alert')).toContainText(offline, { timeout: 20_000 })
    await expect(page.getByLabel('Email')).toHaveValue(/@example\.test$/)
    await expect(page.getByRole('status')).toHaveCount(0)
    await context.setOffline(false)
  }
})

test('if the account cannot be read, the page says so, and Sign out still works', async ({ page, context }) => {
  const user = await newDistributor()
  await page.route('**/rpc/my_account_status', (route) => route.abort())
  await enter(page, user.email, user.password)
  await heading(page, 'Something went wrong')
  await expect(page.getByRole('alert')).toContainText(offline)
  await page.route('**/auth/v1/logout*', (route) => route.abort())
  await signOut(page)
  expect(await stored(page)).toEqual([])
  await page.unroute('**/rpc/my_account_status')
  await expect(page).toHaveURL('/sign-in')
  await context.close()
})

test('Try again works once the connection is back', async ({ page }) => {
  const user = await newDistributor()
  await page.route('**/rpc/my_account_status', (route) => route.abort())
  await enter(page, user.email, user.password)
  await heading(page, 'Something went wrong')
  await page.unroute('**/rpc/my_account_status')
  await page.getByRole('button', { name: 'Try again' }).click()
  await heading(page, 'Thanks, Ada Test. Charis is reviewing your application')
})

test('Keep me signed in starts empty and decides where the session is kept', async ({ page, context }) => {
  const user = await newDistributor()
  await page.goto('/sign-in')
  await expect(page.getByRole('checkbox')).not.toBeChecked()
  await enter(page, user.email, user.password)
  await heading(page, 'Thanks, Ada Test. Charis is reviewing your application')
  expect(await stored(page)).toEqual(['session charis-portal'])
  const closed = await context.newPage()
  await closed.goto('/')
  await heading(closed, 'Welcome back')
  await signOut(page)
  await page.goto('/sign-in')
  await page.getByLabel('Email').fill(user.email)
  await page.getByLabel('Password').fill(user.password)
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Sign in' }).click()
  await heading(page, 'Thanks, Ada Test. Charis is reviewing your application')
  expect(await stored(page)).toEqual(['local charis-keep', 'local charis-portal'])
  const later = await context.newPage()
  await later.goto('/')
  await heading(later, 'Thanks, Ada Test. Charis is reviewing your application')
})

test('signing in again never shows what was kept from before', async ({ page }) => {
  const user = await newDistributor()
  await enter(page, user.email, user.password)
  await expect(page.locator('.reference')).toHaveText(reference(user.email))
  await signOut(page)
  await page.route('**/rest/v1/my_profile*', async (route) => { await new Promise((resolve) => setTimeout(resolve, 2000)); await route.continue() })
  await page.getByLabel('Email').fill(user.email)
  await page.getByLabel('Password').fill(user.password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.locator('main')).toContainText('Loading…')
  await page.waitForTimeout(500)
  await expect(page.locator('.reference')).toHaveCount(0)
  await expect(page.locator('.reference')).toHaveText(reference(user.email))
})

test('an emailed link is never kept on the device, even if the last sign-in was', async ({ page }) => {
  const user = await newDistributor()
  await page.goto('/sign-in')
  await page.getByLabel('Email').fill(user.email)
  await page.getByLabel('Password').fill(user.password)
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Sign in' }).click()
  await heading(page, 'Thanks, Ada Test. Charis is reviewing your application')
  await call(z.unknown(), { path: '/auth/v1/recover?redirect_to=http://localhost:4173/update-password', body: { email: user.email } })
  await page.goto(await latestLink(user.email))
  await heading(page, 'Set a new password')
  expect(await stored(page)).toEqual(['session charis-portal', 'session charis-recovery'])
})

test('Sign out works when the service answers with an error', async ({ page }) => {
  const user = await newDistributor()
  await enter(page, user.email, user.password)
  await heading(page, 'Thanks, Ada Test. Charis is reviewing your application')
  await page.route('**/auth/v1/logout*', (route) => route.fulfill({ status: 500, json: { code: 500, msg: 'broken' } }))
  await signOut(page)
  expect(await stored(page)).toEqual([])
  await page.reload()
  await heading(page, 'Welcome back')
})

test('a second person on the same screen never sees the first', async ({ page }) => {
  const [first, second] = [await newDistributor(), await newDistributor()]
  await enter(page, first.email, first.password)
  await expect(page.locator('.reference')).toHaveText(reference(first.email))
  await signOut(page)
  await page.route('**/rest/v1/my_profile*', async (route) => { await new Promise((resolve) => setTimeout(resolve, 1500)); await route.continue() })
  await page.getByLabel('Email').fill(second.email)
  await page.getByLabel('Password').fill(second.password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.locator('main')).toContainText('Loading…')
  await expect(page.getByText(reference(first.email))).toHaveCount(0)
  await expect(page.locator('.reference')).toHaveText(reference(second.email))
})

test('signed-out people reach only the open pages', async ({ page }) => {
  for (const [path, title] of [['/', 'Welcome back'], ['/complete-profile', 'Welcome back'], ['/update-password', 'Reset your password'], ['/terms', 'Distributor terms and privacy notice']] as const) {
    await page.goto(path)
    await heading(page, title)
  }
})

test('signed-in people are not shown the sign-in pages, and unsafe return addresses are ignored', async ({ page }) => {
  const user = await newDistributor()
  for (const next of ['https://example.test/', '//example.test/', '/\\example.test/', 'javascript:alert(1)']) {
    await page.goto(`/sign-in?next=${encodeURIComponent(next)}`)
    await page.getByLabel('Email').fill(user.email)
    await page.getByLabel('Password').fill(user.password)
    await page.getByRole('button', { name: 'Sign in' }).click()
    await heading(page, 'Thanks, Ada Test. Charis is reviewing your application')
    expect(new URL(page.url()).pathname + new URL(page.url()).host).toBe('/localhost:4173')
    for (const path of ['/sign-in', '/register', '/reset-password', '/complete-profile']) {
      await page.goto(path)
      await heading(page, 'Thanks, Ada Test. Charis is reviewing your application')
    }
    await signOut(page)
  }
  await page.goto('/sign-in?next=%2Fterms')
  await page.getByLabel('Email').fill(user.email)
  await page.getByLabel('Password').fill(user.password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await heading(page, 'Distributor terms and privacy notice')
})

test('text typed by a person is shown as text', async ({ page }) => {
  const user = await newUser()
  const name = '<img src=x onerror=alert(1)>'
  await call(z.unknown(), { path: '/rest/v1/rpc/register_distributor', token: await signIn(user), body: { profile: { ...profile, contact_name: name, business_name: 'W'.repeat(160) }, terms_version: '2026-11-30-draft' } })
  await enter(page, user.email, user.password)
  await heading(page, `Thanks, ${name}. Charis is reviewing your application`)
  await fits(page)
})

test('the terms on screen are the words in TERMS.md', async ({ page }) => {
  const doc = readFileSync('docs/TERMS.md', 'utf8').replace(/\*\*|^#+ |^\d+\. /gm, '').split('\n').filter((line) => line !== '')
  await page.goto('/terms')
  expect(await page.locator('main :is(h1, h2, p, li)').allTextContents()).toEqual(doc)
})

test('the dealer reference can be copied, and says so', async ({ page, context, browserName }) => {
  const user = await newDistributor()
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await enter(page, user.email, user.password)
  await page.getByRole('button', { name: 'Copy reference' }).click()
  await expect(page.locator('.copy [role="status"]')).toHaveText(/Copied|Copy it by hand/)
  if (browserName === 'chromium') expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(reference(user.email))
})
