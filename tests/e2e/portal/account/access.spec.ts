import { fits } from '../../support/checks'
import { z } from 'zod'
import { call, signIn } from '../../../auth/local'
import { enter, heading, newDistributor, newUser, profile, signOut } from '../../support/signup'
import { expect, test } from '../../support/test'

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
