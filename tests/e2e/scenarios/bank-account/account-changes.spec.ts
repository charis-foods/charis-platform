import { fits } from '../../support/checks'
import { sql } from '../../../auth/local'
import { admin, placed, portal, ready, second, two } from '../../support/orders'
import { expect, test } from '../../support/test'
import { confirmWith, staffIn } from '../../support/world'

test('the bank account changes: old account hidden, revised invoice, new account shown', async ({ page, browser }) => {
  test.setTimeout(120_000)
  const lock = (number: string): void => { sql(`select private.set_bank_account_lock('TEST BANK (not real)', 'TEST Charis account', '${number}', 'Charis', 'test')`) }
  const staff = await second(browser, page)
  const { id } = await placed(page)
  await staffIn(staff)
  try {
    lock('1111111111')
    await expect.poll(() => sql(`select status from public.notification_jobs where order_id = '${id}' and template = 'do_not_pay'`), { timeout: 30_000 }).toBe('sent')
    await page.reload()
    await expect(page.getByText('Charis is updating its bank details. Do not pay until you receive a new invoice.')).toBeVisible()
    await expect(page.locator('main')).not.toContainText('0000000000')
    await expect(page.getByText('Invoice not available to download')).toBeVisible()
    await page.goto(`${portal}/cart`)
    await staff.goto(admin)
    await expect(staff.getByText('Ordering is paused: the bank account does not match', { exact: false })).toBeVisible()
    await staff.goto(`${admin}/settings/bank`)
    await staff.getByLabel('Bank', { exact: true }).fill('TEST BANK (not real)')
    await staff.getByLabel('Account name').fill('TEST Charis account')
    await staff.getByLabel('Account number').fill('2222222222')
    await staff.getByRole('button', { name: 'Save account' }).click()
    await expect(staff.getByText('This does not match the account approved by the lead developer. Nothing was changed.')).toBeVisible()
    await staff.getByLabel('Account number').fill('1111111111')
    await staff.getByLabel('Account name').fill('test  CHARIS account')
    await staff.getByRole('button', { name: 'Save account' }).click()
    await expect(staff.getByText('Ready. Matches the approved account.')).toBeVisible()
    await expect(staff.getByText('Saved.', { exact: true })).toBeVisible()
    await fits(staff)
    await staff.goto(`${admin}/?queue=new_version`)
    const number = sql(`select order_number from public.orders where id = '${id}'`)
    await staff.getByRole('link', { name: `Open ${number}` }).click()
    await two(staff, 'Issue revised invoice', 'Yes, issue it', 'We have a new account')
    await expect.poll(() => sql(`select count(*) from public.invoices where order_id = '${id}'`)).toBe('2')
    await page.goto(`${portal}/orders/${id}/invoice`)
    await ready(page)
    await expect(page.locator('main')).toContainText('1111111111')
    await expect(page.locator('main')).toContainText('version 2')
    await expect.poll(() => sql(`select string_agg(distinct template || ':' || status, ' ' order by template || ':' || status) from public.notification_jobs where order_id = '${id}'`), { timeout: 30_000 }).toBe('do_not_pay:sent invoice_ready:sent')
  } finally {
    lock('0000000000')
    sql(`update public.settings set bank_name = 'TEST BANK (not real)', bank_account_name = 'TEST Charis account', bank_account_number = '0000000000', version = version + 1 where id = 1`)
  }
  await staff.context().close()
})

test('the lock is set back by mistake: staff tell distributors they can pay', async ({ page, browser }) => {
  const lock = (number: string): void => { sql(`select private.set_bank_account_lock('TEST BANK (not real)', 'TEST Charis account', '${number}', 'Charis', 'test')`) }
  const staff = await second(browser, page)
  const { id } = await placed(page)
  await staffIn(staff)
  try { lock('3333333333') } finally { lock('0000000000') }
  await staff.goto(`${admin}/orders/${id}`)
  await confirmWith(staff, 'Tell distributor they can pay', 'Yes, send the email')
  await expect.poll(() => sql(`select count(*) from public.notification_jobs where order_id = '${id}' and template = 'invoice_ready'`)).toBe('2')
  await staff.context().close()
})
