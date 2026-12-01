import { sql } from '../../../auth/local'
import { fits, isPhone } from '../../support/checks'
import { box, ordered, portal } from '../../support/money'
import { expect, test } from '../../support/test'

for (const { name, attention, words, amount, copies } of [
  { name: 'awaiting payment', attention: null, words: 'Pay this exact account by bank transfer outside this site, then tell us.', amount: 'Amount to pay', copies: 'Copy amount to pay' },
  { name: 'no payment found', attention: 'no_payment_found', words: "We can't find your payment. If you have paid, do not pay again: send another receipt. If you have not paid, pay ₦102,500.00 to this exact account by bank transfer outside this site, then tell us.", amount: 'Amount to pay', copies: 'Copy amount to pay' },
  { name: 'short payment', attention: 'short_payment', words: 'Received ₦0.00. Pending ₦102,500.00. Pay only ₦102,500.00 to this exact account by bank transfer outside this site, then tell us.', amount: 'Pending amount', copies: 'Copy pending amount' },
] as const) {
  test(`pay: full words and the account for ${name}`, async ({ page }) => {
    const { id, number, dealer } = await ordered(page)
    if (attention !== null) sql(`update public.orders set status = 'payment_needs_attention', attention_category = '${attention}', attention_message = 'Please check' where id = '${id}'`)
    await page.goto(`${portal}/orders/${id}/pay`)
    await expect(page.locator('.message')).toHaveText(words)
    const panel = page.getByRole('region', { name: 'How to pay' })
    await expect(panel.locator('dt')).toHaveText([amount, 'Bank', 'Account name', 'Account number', 'Transfer narration'])
    await expect(panel.locator('dd strong')).toHaveText(['₦102,500.00', 'TEST BANK (not real)', 'TEST Charis account', '0000000000', `${dealer} ${number}`])
    await expect(panel.getByRole('button')).toHaveText([copies, 'Copy account number', 'Copy dealer reference', 'Copy invoice number'])
    await expect(panel.getByRole('link')).toHaveCount(0)
    await expect(panel.getByText('One transfer for each invoice is easiest.', { exact: false })).toHaveCount(attention === null ? 1 : 0)
    const [account, form] = [await box(panel), await box(page.locator('.pay-form'))]
    if (isPhone(page)) expect(form.y).toBeGreaterThanOrEqual(account.y + account.height)
    else {
      expect(account.x).toBeGreaterThanOrEqual(form.x + form.width)
      expect(account.width).toBeGreaterThanOrEqual(400)
      expect(Math.abs(account.y - form.y)).toBeLessThan(2)
    }
    await fits(page)
  })
}

for (const { category, words } of [
  { category: 'wrong_receipt', words: 'Charis needs another receipt. Do not pay again.' },
  { category: 'other', words: 'Charis needs to speak to you about this payment. Do not pay again.' },
] as const) {
  test(`pay: no account when they must not pay again (${category})`, async ({ page }) => {
    const { id } = await ordered(page)
    sql(`update public.orders set status = 'payment_needs_attention', attention_category = '${category}', attention_message = 'Please check' where id = '${id}'`)
    await page.goto(`${portal}/orders/${id}/pay`)
    await expect(page.locator('.message')).toHaveText(words)
    await expect(page.getByRole('button', { name: 'Submit payment' })).toBeVisible()
    await expect(page.getByRole('region', { name: 'How to pay' })).toHaveCount(0)
    await expect(page.locator('main')).not.toContainText('0000000000')
  })
}

test('pay: a revised invoice being prepared shows Retry, the form and no account', async ({ page }) => {
  const { id } = await ordered(page)
  sql(`update public.invoices set pdf_status = 'pending' where order_id = '${id}'`)
  await page.goto(`${portal}/orders/${id}/pay`)
  await expect(page.locator('.message')).toHaveText('Preparing your invoice')
  await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Submit payment' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'How to pay' })).toHaveCount(0)
  await expect(page.locator('main')).not.toContainText('0000000000')
})
