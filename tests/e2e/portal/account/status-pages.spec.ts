import { storedKeys } from '../../framework/browser'
import { words } from '../../framework/data'
import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'
import { people, setApproval } from '../../framework/people'

test('declined people see only the reason and contact details', async ({ portal }) => {
  const user = await people.registered()
  setApproval(user, 'declined', 'We do not deliver there yet.')
  await portal.signIn.as(user, 'Charis could not approve your application')
  await expect(portal.main).toContainText('From Charis: We do not deliver there yet.')
  await expect(portal.main).toContainText('08000000000 · contact@example.test')
  await expect(portal.main).not.toContainText(db.dealerRef(user.email))
  await portal.fits()
  await portal.main.getByRole('button', { name: 'Sign out' }).click()
  await portal.expectTitle('Welcome back')
})

test('an account closed while signed in is put out', async ({ portal }) => {
  const user = await people.registered()
  await portal.signIn.as(user, words.reviewing)
  setApproval(user, 'closed')
  await portal.reload()
  await portal.expectTitle('Welcome back')
  await expect.poll(() => storedKeys(portal.page)).toEqual([])
})

test('an approved person gets the approved page', async ({ portal }) => {
  const user = await people.registered()
  setApproval(user, 'approved')
  await portal.signIn.as(user, 'Welcome back, Ada Test')
})
