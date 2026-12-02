import { seededBank } from '../../framework/data'
import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'

for (const { situation, category, words, next, accountShown } of [
  { situation: 'No payment found', category: 'no_payment_found', words: "We can't find your payment. If you have paid, do not pay again: send another receipt. If you have not paid, pay ₦102,500.00 to this exact account by bank transfer outside this site, then tell us.", next: 'Send another receipt', accountShown: true },
  { situation: 'Wrong receipt', category: 'wrong_receipt', words: 'Charis needs another receipt. Do not pay again.', next: 'Send corrected receipt', accountShown: false },
  { situation: 'Other', category: 'other', words: 'Charis needs to speak to you about this payment. Do not pay again.', next: 'Send another receipt', accountShown: false },
] as const) {
  test(`staff flag "${situation}": the distributor sees the right words and can answer`, async ({ portal, staff }) => {
    const { id } = await portal.withPlacedOrder()
    await portal.reportPayment(id)
    await staff.as()
    const review = staff.review(id)
    await review.open()
    await review.openFlag()
    await review.button('Flag as needing attention').click()
    await expect(review.text('Choose one')).toBeVisible()
    await expect(review.text('Write a message for the distributor')).toBeVisible()
    await review.flagAs(situation, 'Please call us', 'Seen by staff only')
    expect(db.orderState(id)).toBe(`payment_needs_attention:${category}`)
    const invoice = portal.invoice(id)
    await invoice.open()
    await expect(invoice.message).toHaveText(words)
    await expect(invoice.text('From Charis: Please call us')).toBeVisible()
    await expect(invoice.main).not.toContainText('Seen by staff only')
    await expect(invoice.text(seededBank.accountNumber)).toHaveCount(accountShown ? 1 : 0)
    await invoice.fits()
    await invoice.link(next).click()
    await portal.reportPayment(id)
    expect(db.orderState(id)).toBe('payment_under_review')
  })
}
