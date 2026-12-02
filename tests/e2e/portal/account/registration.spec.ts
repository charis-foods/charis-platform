import { z } from 'zod'
import { emailsTo } from '../../../auth/local'
import { storedKeys } from '../../framework/browser'
import { newAddress } from '../../framework/cleanup'
import { newPassword, words } from '../../framework/data'
import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'
import { watchProblems, watchRequests } from '../../framework/layout'
import { mail } from '../../framework/mail'
import { people } from '../../framework/people'
import { portalUrl } from '../../framework/urls'

test('apply, verify, finish, sign out, sign in', async ({ portal }) => {
  const [outside, problems] = [watchRequests(portal.page), watchProblems(portal.page)]
  const email = newAddress()
  const form = portal.register
  await form.apply({ email })
  await expect(form.text('If you already have an account, sign in or use Forgot password.')).toBeVisible()
  await form.fits()
  expect(db.signUpData(email)).not.toMatch(/Ada|Street|0803/)
  await portal.page.goto(await mail.latestLink(email))
  await form.expectTitle(words.verified)
  await expect(portal.page).toHaveURL(/\/complete-profile#?$/)
  await expect(form.field('Contact name')).toHaveValue('Ada Test')
  await expect(form.field('City / LGA').locator('option:checked')).toHaveText('Ikeja')
  await expect(form.field('Email')).toHaveValue(email)
  await expect(form.field('Email')).not.toBeEditable()
  await expect(form.terms).not.toBeChecked()
  await form.fits()
  await form.setPasswords(newPassword)
  await form.terms.check()
  expect(db.distributors(email)).toBe('0')
  await form.submit.click()
  await form.expectTitle(words.reviewing)
  await expect(portal.page).toHaveURL(`${portalUrl}/`)
  expect(db.dealerRef(email)).toMatch(/^CHR-D-\d{5}$/)
  await expect(portal.page.locator('.reference')).toHaveText(db.dealerRef(email))
  expect(db.registration(email)).toBe('08031234567|Ikeja|14 Test Street')
  expect(await storedKeys(portal.page)).not.toContain(`local charis-application:${email}`)
  await form.fits()
  await portal.reload()
  await form.expectTitle(words.reviewing)
  await portal.header.signOut()
  expect(await storedKeys(portal.page)).toEqual([])
  await portal.signIn.as({ email, password: newPassword }, words.reviewing)
  expect(outside.filter((url) => !url.startsWith('http://localhost:5173'))).toEqual([])
  expect(problems).toEqual([])
})

test('missing fields are named beside the field, and the rest stays', async ({ portal }) => {
  const email = newAddress()
  const form = portal.register
  await form.open()
  await form.button('Continue').click()
  await expect(form.fieldErrors).toHaveText(['Enter your contact name', 'Enter your business or trading name', 'Enter your email address', 'Enter your phone number', 'Choose your state', 'Enter your delivery address'])
  await expect(form.field('Contact name')).toBeFocused()
  await form.fits()
  await expect(form.field('City / LGA')).toHaveCSS('background-color', 'rgb(248, 248, 248)')
  await expect(form.field('City / LGA')).toHaveCSS('opacity', '1')
  for (const label of ['Contact name', 'Email', 'Phone number']) {
    const input = form.field(label)
    await expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(await input.evaluate((e) => document.getElementById(e.getAttribute('aria-describedby') ?? '')?.textContent)).toMatch(/^Enter/)
  }
  await form.fill({ email })
  await form.field('Phone number').fill('0803 123')
  await form.button('Continue').click()
  await expect(form.fieldErrors).toHaveText(['Enter an 11-digit Nigerian mobile number'])
  await expect(form.field('Phone number')).toBeFocused()
  await expect(form.field('Contact name')).toHaveValue('Ada Test')
  await form.field('State or FCT').selectOption('Rivers')
  await expect(form.field('City / LGA')).toHaveValue('')
  await form.field('Phone number').fill('08031234567')
  await form.button('Continue').click()
  await expect(form.fieldErrors).toHaveText(['Choose your city or LGA'])
  expect(db.users(email)).toBe('0')
})

test('finishing needs a long enough password, twice, and the terms', async ({ portal }) => {
  const email = newAddress()
  const form = portal.register
  await form.apply({ email })
  await portal.page.goto(await mail.latestLink(email))
  await form.submit.click()
  await expect(form.fieldErrors).toHaveText(['Use at least 12 characters.', 'Tick the box to agree to the terms'])
  await expect(form.field(/^Password/)).toBeFocused()
  await form.setPasswords(newPassword, `${newPassword}x`)
  await form.submit.click()
  await expect(form.fieldErrors).toHaveText(['The two passwords are not the same.', 'Tick the box to agree to the terms'])
  await form.setPasswords(newPassword)
  await form.submit.click()
  await expect(form.fieldErrors).toHaveText(['Tick the box to agree to the terms'])
  await portal.page.waitForTimeout(500)
  expect(db.distributors(email)).toBe('0')
  await form.setPasswords('é'.repeat(40))
  await form.terms.check()
  await form.submit.click()
  await expect(form.fieldErrors).toHaveText(['Use a shorter password.'])
  await form.fits()
  expect(db.distributors(email)).toBe('0')
})

test('an existing email gets the same screen and creates nothing', async ({ portal }) => {
  const { email } = await people.registered()
  const before = db.dealerRef(email)
  await portal.register.apply({ email })
  expect(db.distributors(email)).toBe('1')
  expect(db.dealerRef(email)).toBe(before)
  expect(await emailsTo(email)).toEqual([])
})

test('if the service ever says an email is taken, the person is not told', async ({ portal }) => {
  await portal.page.route('**/auth/v1/signup*', (route) => route.fulfill({ status: 422, json: { code: 422, error_code: 'user_already_exists', msg: 'User already registered' } }))
  await portal.register.apply({ email: newAddress() })
})

test('double-clicking Submit makes one account', async ({ portal }) => {
  const email = newAddress()
  const form = portal.register
  await form.apply({ email })
  await portal.page.goto(await mail.latestLink(email))
  await form.setPasswords(newPassword)
  await form.terms.check()
  await form.submit.dblclick()
  await form.expectTitle(words.reviewing)
  expect(db.accountAndEvents(email)).toBe('1/1')
})

test('a refusal from the database is shown beside the field', async ({ portal }) => {
  const email = newAddress()
  const form = portal.register
  await form.apply({ email })
  await portal.page.goto(await mail.latestLink(email))
  await portal.page.route('**/rpc/register_distributor', (route) => {
    const body = z.object({ profile: z.looseObject({}), terms_version: z.string() }).parse(route.request().postDataJSON())
    return route.continue({ postData: JSON.stringify({ ...body, profile: { ...body.profile, phone: '1' }, terms_version: 'old' }) })
  })
  await form.finish()
  await expect(form.fieldErrors).toHaveText(['Enter an 11-digit Nigerian mobile number'])
  await expect(form.alert).toHaveText('The terms have changed. Reload this page and read them again.')
  expect(db.distributors(email)).toBe('0')
})
