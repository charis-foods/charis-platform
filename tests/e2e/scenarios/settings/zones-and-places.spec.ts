import { randomUUID } from 'node:crypto'
import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'

test('zones and places', async ({ admin }) => {
  await admin.as()
  const settings = admin.settings
  await settings.open('zones')
  await settings.fits()
  db.removeZoneAfter('Oyo')
  await settings.button('Add zone').click()
  await expect(settings.fieldErrors).toHaveText('Choose a state')
  await settings.field('State or FCT').selectOption('Oyo')
  await settings.field('Delivery charge (₦)', true).fill('3,500')
  await settings.button('Add zone').click()
  await expect(settings.field('Delivery charge, Oyo, whole state (₦)')).toHaveValue('3500')
  const zone = settings.zone('Oyo, whole state')
  await expect(zone.getByLabel('Enabled')).not.toBeChecked()
  await zone.getByLabel('Enabled').check()
  await zone.getByRole('button', { name: 'Save Oyo, whole state' }).click()
  await expect.poll(() => db.zone('Oyo')).toBe('true 350000')
  await settings.field('State or FCT').selectOption('Oyo')
  await settings.button('Add zone').click()
  await expect(settings.text('That zone is already here')).toBeVisible()
  const place = `Test Place ${randomUUID().slice(0, 6)}`
  db.removePlaceAfter(place)
  await settings.open('places')
  await settings.field('State or FCT').selectOption('Oyo')
  await settings.field('City / LGA').fill(place)
  await settings.button('Add place').click()
  await expect(settings.text('Saved.', true)).toBeVisible()
  expect(db.places(place)).toBe('1')
})
