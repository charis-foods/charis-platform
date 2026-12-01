import { fits } from '../../support/checks'
import { sql } from '../../../auth/local'
import { admin } from '../../support/staff'
import { expect, test } from '../../support/test'
import { staffIn } from '../../support/world'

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
