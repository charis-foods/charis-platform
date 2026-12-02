import { seededBank } from '../../framework/data'
import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'
import { beside, photoLoaded } from '../../framework/layout'
import { portalUrl } from '../../framework/urls'

test('invoice: how to pay beside the invoice, with icons, copy buttons and the next step', async ({ portal }) => {
  const { who, id } = await portal.withOrderReady()
  const [number, dealer] = [db.invoiceNumber(id), db.dealerRef(who.email)]
  const invoice = portal.invoice(id)
  await portal.goto(`/orders/${id}/invoice?placed=1`)
  await expect(invoice.text(`Order placed. Invoice ${number} is ready. Download it before you pay.`)).toBeVisible()
  const pay = invoice.howToPay
  const card = invoice.page.getByRole('article', { name: `Invoice ${number}` })
  await expect(pay).toHaveCSS('background-color', 'rgb(255, 246, 214)')
  await beside(invoice.page, pay, card)
  await expect(pay.locator('dt')).toHaveText(['Amount to pay', 'Bank', 'Account name', 'Account number', 'Transfer narration'])
  await expect(pay.locator('dd strong')).toHaveText(['₦102,500.00', seededBank.bank, seededBank.accountName, seededBank.accountNumber, `${dealer} ${number}`])
  await expect(pay.locator('dt svg')).toHaveCount(5)
  await expect(pay.getByRole('button')).toHaveText(['Copy amount to pay', 'Copy account number', 'Copy dealer reference', 'Copy invoice number'])
  await expect(pay.getByText('Good to know')).toBeVisible()
  await expect(card.getByAltText('Charis Foods')).toBeVisible()
  expect(await photoLoaded(card.getByAltText('Charis Foods'))).toBe(true)
  await expect(card).toContainText('Status: Unpaid')
  await expect(card).toContainText('Delivery (Lagos)')
  await expect(card).toContainText('Amount due₦102,500.00')
  await expect(card).not.toContainText(seededBank.accountNumber)
  await expect(invoice.text('Awaiting payment', true)).toHaveCount(0)
  await invoice.fits()
  const paid = pay.getByRole('link', { name: 'I have paid' })
  await paid.hover()
  await expect(paid).toHaveCSS('color', 'rgb(255, 255, 255)')
  await paid.click()
  await expect(invoice.page).toHaveURL(`${portalUrl}/orders/${id}/pay`)
})

test('invoice: "Order placed" is shown only for a new order', async ({ portal }) => {
  const { id } = await portal.withOrderReady()
  const invoice = portal.invoice(id)
  await invoice.open()
  await expect(invoice.howToPay).toBeVisible()
  await expect(invoice.text('Order placed.')).toHaveCount(0)
  db.setStatus(id, 'payment_under_review')
  await portal.goto(`/orders/${id}/invoice?placed=1`)
  await expect(invoice.text('Receipt received, under review.').first()).toBeVisible()
  await expect(invoice.text('Order placed.')).toHaveCount(0)
  await expect(invoice.howToPay).toHaveCount(0)
  await expect(invoice.main).not.toContainText(seededBank.accountNumber)
  await expect(invoice.page.locator('.invoice-word')).toContainText('Receipt received, under review')
})
