import { fits } from '../../support/checks'
import { pay, placed, portal, review, second } from '../../support/orders'
import { expect, test } from '../../support/test'
import { confirmWith, orderState, staffIn } from '../../support/world'

for (const { label, category, words, next, shown } of [
  { label: 'No payment found', category: 'no_payment_found', words: "We can't find your payment. If you have paid, do not pay again: send another receipt. If you have not paid, pay ₦102,500.00 to this exact account by bank transfer outside this site, then tell us.", next: 'Send another receipt', shown: true },
  { label: 'Wrong receipt', category: 'wrong_receipt', words: 'Charis needs another receipt. Do not pay again.', next: 'Send corrected receipt', shown: false },
  { label: 'Other', category: 'other', words: 'Charis needs to speak to you about this payment. Do not pay again.', next: 'Send another receipt', shown: false },
] as const) {
  test(`staff flag "${label}": the distributor sees the right words and can answer`, async ({ page, browser }) => {
    const staff = await second(browser, page)
    const { id } = await placed(page)
    await pay(page, id)
    await staffIn(staff)
    await review(staff, id)
    await staff.getByRole('button', { name: 'Flag a problem' }).click()
    await staff.getByRole('button', { name: 'Flag as needing attention' }).click()
    await expect(staff.getByText('Choose one')).toBeVisible()
    await expect(staff.getByText('Write a message for the distributor')).toBeVisible()
    await staff.getByLabel('What is wrong?').selectOption({ label })
    await staff.getByLabel('Message to distributor (they will see this)').fill('Please call us')
    await staff.getByLabel('Internal note (admin only)').fill('Seen by staff only')
    await confirmWith(staff, 'Flag as needing attention', 'Yes, flag it')
    await expect(staff.getByText('Saved. Payment needs attention.')).toBeVisible()
    expect(orderState(id)).toBe(`payment_needs_attention:${category}`)
    await page.goto(`${portal}/orders/${id}/invoice`)
    await expect(page.locator('.message')).toHaveText(words)
    await expect(page.getByText('From Charis: Please call us')).toBeVisible()
    await expect(page.locator('main')).not.toContainText('Seen by staff only')
    await expect(page.getByText('0000000000')).toHaveCount(shown ? 1 : 0)
    await fits(page)
    await page.getByRole('link', { name: next }).click()
    await pay(page, id)
    expect(orderState(id)).toBe('payment_under_review')
    await staff.context().close()
  })
}
