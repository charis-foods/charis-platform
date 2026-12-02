import { seededBank } from '../../framework/data'
import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'
import { box, isPhone } from '../../framework/layout'

for (const { name, attention, words, amount, copies } of [
  { name: 'awaiting payment', attention: null, words: 'Pay this exact account by bank transfer outside this site, then tell us.', amount: 'Amount to pay', copies: 'Copy amount to pay' },
  { name: 'no payment found', attention: 'no_payment_found', words: "We can't find your payment. If you have paid, do not pay again: send another receipt. If you have not paid, pay ₦102,500.00 to this exact account by bank transfer outside this site, then tell us.", amount: 'Amount to pay', copies: 'Copy amount to pay' },
  { name: 'short payment', attention: 'short_payment', words: 'Received ₦0.00. Pending ₦102,500.00. Pay only ₦102,500.00 to this exact account by bank transfer outside this site, then tell us.', amount: 'Pending amount', copies: 'Copy pending amount' },
] as const) {
  test(`pay: full words and the account for ${name}`, async ({ portal }) => {
    const { who, id } = await portal.withOrderReady()
    const [number, dealer] = [db.invoiceNumber(id), db.dealerRef(who.email)]
    if (attention !== null) db.needsAttention(id, attention)
    const pay = portal.pay(id)
    await pay.open()
    await expect(pay.message).toHaveText(words)
    await expect(pay.howToPay.locator('dt')).toHaveText([amount, 'Bank', 'Account name', 'Account number', 'Transfer narration'])
    await expect(pay.howToPay.locator('dd strong')).toHaveText(['₦102,500.00', seededBank.bank, seededBank.accountName, seededBank.accountNumber, `${dealer} ${number}`])
    await expect(pay.howToPay.getByRole('button')).toHaveText([copies, 'Copy account number', 'Copy dealer reference', 'Copy invoice number'])
    await expect(pay.howToPay.getByRole('link')).toHaveCount(0)
    await expect(pay.howToPay.getByText('One transfer for each invoice is easiest.', { exact: false })).toHaveCount(attention === null ? 1 : 0)
    const [account, form] = [await box(pay.howToPay), await box(pay.page.locator('.pay-form'))]
    if (isPhone(pay.page)) expect(form.y).toBeGreaterThanOrEqual(account.y + account.height)
    else {
      expect(account.x).toBeGreaterThanOrEqual(form.x + form.width)
      expect(account.width).toBeGreaterThanOrEqual(400)
      expect(Math.abs(account.y - form.y)).toBeLessThan(2)
    }
    await pay.fits()
  })
}

for (const { category, words } of [
  { category: 'wrong_receipt', words: 'Charis needs another receipt. Do not pay again.' },
  { category: 'other', words: 'Charis needs to speak to you about this payment. Do not pay again.' },
] as const) {
  test(`pay: no account when they must not pay again (${category})`, async ({ portal }) => {
    const { id } = await portal.withOrderReady()
    db.needsAttention(id, category)
    const pay = portal.pay(id)
    await pay.open()
    await expect(pay.message).toHaveText(words)
    await expect(pay.submit).toBeVisible()
    await expect(pay.howToPay).toHaveCount(0)
    await expect(pay.main).not.toContainText(seededBank.accountNumber)
  })
}

test('pay: a revised invoice being prepared shows Retry, the form and no account', async ({ portal }) => {
  const { id } = await portal.withOrderReady()
  db.pdfPending(id)
  const pay = portal.pay(id)
  await pay.open()
  await expect(pay.message).toHaveText('Preparing your invoice')
  await expect(pay.button('Retry')).toBeVisible()
  await expect(pay.submit).toBeVisible()
  await expect(pay.howToPay).toHaveCount(0)
  await expect(pay.main).not.toContainText(seededBank.accountNumber)
})
