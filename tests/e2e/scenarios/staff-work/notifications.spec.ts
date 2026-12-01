import { fits } from '../../support/checks'
import { randomUUID } from 'node:crypto'
import { sql } from '../../../auth/local'
import { admin } from '../../support/staff'
import { expect, test } from '../../support/test'
import { staffIn } from '../../support/world'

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
