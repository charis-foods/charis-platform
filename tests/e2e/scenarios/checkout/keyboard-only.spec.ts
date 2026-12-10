import { lagosToday, receipt } from '../../framework/data'
import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'
import { fromTop, tabTo, typeInto } from '../../framework/keyboard'
import { isPhone } from '../../framework/layout'
import { people } from '../../framework/people'

test('with the keyboard alone: sign in, add to cart, change the quantity, place the order, and report the payment', async ({ portal }) => {
  const who = await people.distributor()
  const { page } = portal
  await portal.signIn.open()
  await fromTop(page)
  await typeInto(page, portal.field('Email'), who.email)
  await typeInto(page, portal.field('Password'), who.password)
  await page.keyboard.press('Enter')
  await portal.expectTitle('Welcome back, Ada Test')
  await portal.products.open()
  await fromTop(page)
  await tabTo(page, portal.products.addButton(), 120)
  await page.keyboard.press('Enter')
  await expect(portal.text('Added to your cart.')).toBeVisible()
  await expect(portal.main.getByRole('link', { name: 'View cart' })).toHaveAttribute('href', '/cart')
  await expect(portal.main.getByRole('link', { name: 'View cart' })).toBeVisible()
  await fromTop(page)
  if (isPhone(page)) {
    await expect(portal.header.menu).toBeHidden()
    const cart = page.locator('.phone-cart')
    await expect(cart).toHaveText('Cart 1')
    await tabTo(page, cart)
  } else {
    await tabTo(page, portal.header.bar.getByRole('link', { name: /^Cart/ }))
  }
  await page.keyboard.press('Enter')
  await portal.expectTitle('Your cart')
  await tabTo(page, portal.cart.more())
  await page.keyboard.press('Enter')
  await expect(portal.cart.quantity()).toHaveValue('15')
  await expect(portal.main).toContainText('₦152,500.00')
  await tabTo(page, portal.cart.place)
  await page.keyboard.press('Enter')
  await portal.expectTitle(/^Invoice CHR-INV-/)
  const id = new URL(page.url()).pathname.split('/')[2] ?? ''
  await portal.invoice(id).waitForPdf()
  expect(db.ordersOf(who.distributorId)).toBe('1')
  const pay = portal.pay(id)
  await pay.open()
  await fromTop(page)
  const chooser = page.waitForEvent('filechooser')
  await tabTo(page, pay.receiptInput)
  await page.keyboard.press('Space')
  await (await chooser).setFiles(receipt())
  await expect(pay.files.getByText('Uploaded', { exact: true })).toBeVisible()
  await typeInto(page, pay.amount, '152500')
  await tabTo(page, pay.date)
  await pay.date.fill(lagosToday())
  await typeInto(page, pay.payer, 'Ada Test')
  await tabTo(page, pay.submit)
  await page.keyboard.press('Enter')
  await portal.order(id).expectHere()
  await expect(portal.main).toContainText('Payment under review')
})
