import { staffTwo } from '../../framework/data'
import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'

test('general settings: rules, saving, history, and a stale screen', async ({ admin, otherStaff }) => {
  db.keepSettings()
  await admin.as()
  const general = admin.settings
  await general.open('general')
  await general.fits()
  await otherStaff.as(staffTwo)
  await otherStaff.settings.open('general')
  await general.field('Lead time, calendar days').fill('6')
  await general.field('RC number').fill(' ')
  await general.field('Notification recipients, one per line').fill('')
  await general.save.click()
  await expect(general.fieldErrors).toHaveText(['Enter 7 or more', 'This cannot be empty', 'Enter at least one email address, and check each one'])
  await general.field('Lead time, calendar days').fill('8')
  await general.field('RC number').fill('TEST-RC-2')
  await general.field('Notification recipients, one per line').fill('staff1@example.test\nnot-an-email')
  await general.save.click()
  await expect(general.fieldErrors).toHaveText(['Enter at least one email address, and check each one'])
  await general.field('Notification recipients, one per line').fill('staff1@example.test\nstaff2@example.test')
  await general.save.click()
  await expect(general.text('Saved.', true)).toBeVisible()
  await otherStaff.settings.save.click()
  await expect(otherStaff.text('This changed since you opened it. Nothing was changed.')).toBeVisible()
  await expect(otherStaff.field('RC number')).toHaveValue('TEST-RC-2')
  await general.open('history')
  await expect(admin.page.getByRole('row').filter({ hasText: 'Settings: lead time days' }).first()).toContainText('Test Staff')
  await general.fits()
})
