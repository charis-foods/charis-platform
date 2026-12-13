import { randomUUID } from 'node:crypto'
import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'

test('notifications: test email, unsent, resend, a sent email is history, alerts', async ({ admin }) => {
  await admin.as()
  const notices = admin.notifications
  await notices.open()
  await notices.button('Send test email', true).click()
  await expect(notices.text('Saved.', true)).toBeVisible()
  await expect.poll(() => db.latestTestEmail(), { timeout: 20_000 }).toBe('sent')
  const recipient = `r-${randomUUID().slice(0, 8)}@example.test`
  db.addFailedOwnerEmail(recipient)
  await notices.open()
  const row = notices.panel('Unsent emails').locator('tr.email-row').filter({ hasText: recipient })
  await expect(row).toContainText('Failed')
  await expect(row).toContainText('The email provider answered 422')
  await notices.fits()
  await row.getByRole('button', { name: /^Resend/ }).click()
  await expect.poll(() => db.emailsTo(recipient), { timeout: 20_000 }).toBe('failed,sent')
  await notices.open(recipient)
  const sent = notices.panel('All emails').locator('tr.email-row').filter({ hasText: 'Accepted by the email provider' })
  await expect(sent).toBeVisible()
  await expect(sent.getByRole('button', { name: /^Resend/ })).toHaveCount(0)
  await expect(notices.panel('All emails').locator('tr.email-row').filter({ hasText: 'Failed' })).toHaveCount(0)
  expect(db.countEmailsTo(recipient)).toBe('2')
  const title = `Alert ${randomUUID().slice(0, 8)}`
  db.addAlert(title)
  await notices.reload()
  await notices.button(`Mark seen: ${title}`).click()
  await expect(notices.text(title)).toHaveCount(0)
})
