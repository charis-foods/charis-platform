import { fits } from '../../support/checks'
import { randomUUID } from 'node:crypto'
import { sql } from '../../../auth/local'
import { admin } from '../../support/staff'
import { expect, test } from '../../support/test'
import { staffIn } from '../../support/world'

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
