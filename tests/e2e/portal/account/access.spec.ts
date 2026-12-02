import { z } from 'zod'
import { call, signIn } from '../../../auth/local'
import { registeredProfile, words } from '../../framework/data'
import { expect, test } from '../../framework/fixtures'
import { people } from '../../framework/people'

test('signed-out people reach only the open pages', async ({ portal }) => {
  for (const [path, title] of [['/', 'Welcome back'], ['/complete-profile', 'Welcome back'], ['/update-password', 'Reset your password'], ['/terms', 'Distributor terms and privacy notice']] as const) {
    await portal.goto(path)
    await portal.expectTitle(title)
  }
})

test('signed-in people are not shown the sign-in pages, and unsafe return addresses are ignored', async ({ portal }) => {
  const user = await people.registered()
  for (const next of ['https://example.test/', '//example.test/', '/\\example.test/', 'javascript:alert(1)']) {
    await portal.signIn.open(`/sign-in?next=${encodeURIComponent(next)}`)
    await portal.signIn.submit(user)
    await portal.expectTitle(words.reviewing)
    expect(new URL(portal.page.url()).pathname + new URL(portal.page.url()).host).toBe('/localhost:4173')
    for (const path of ['/sign-in', '/register', '/reset-password', '/complete-profile']) {
      await portal.goto(path)
      await portal.expectTitle(words.reviewing)
    }
    await portal.header.signOut()
  }
  await portal.signIn.open('/sign-in?next=%2Fterms')
  await portal.signIn.submit(user)
  await portal.expectTitle('Distributor terms and privacy notice')
})

test('text typed by a person is shown as text', async ({ portal }) => {
  const user = await people.user()
  const name = '<img src=x onerror=alert(1)>'
  await call(z.unknown(), { path: '/rest/v1/rpc/register_distributor', token: await signIn(user), body: { profile: { ...registeredProfile, contact_name: name, business_name: 'W'.repeat(160) }, terms_version: '2026-11-30-draft' } })
  await portal.signIn.as(user, `Thanks, ${name}. Charis is reviewing your application`)
  await portal.fits()
})
