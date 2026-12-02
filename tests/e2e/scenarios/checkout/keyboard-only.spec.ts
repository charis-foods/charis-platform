import { newDistributor } from '../../../auth/orders'
import { isPhone } from '../../support/checks'
import { fromTop, tabTo, typeInto } from '../../support/keys'
import { orderCount, portal, ready } from '../../support/orders'
import { expect, remember, test } from '../../support/test'
import { heading, lagosToday, receipt } from '../../support/world'

const syrup = 'Premium Date Fruit Syrup, TEST 500 ml'

test('with the keyboard alone: sign in, add to cart, change the quantity, place the order, and report the payment', async ({ page }) => {
  const who = await newDistributor(remember)
  await page.goto(`${portal}/sign-in`)
  await fromTop(page)
  await typeInto(page, page.getByLabel('Email'), who.email)
  await typeInto(page, page.getByLabel('Password'), who.password)
  await page.keyboard.press('Enter')
  await heading(page, 'Welcome back, Ada Test')
  await page.goto(`${portal}/products`)
  await fromTop(page)
  await tabTo(page, page.getByRole('button', { name: `Add ${syrup} to cart` }), 120)
  await page.keyboard.press('Enter')
  await expect(page.getByText('Added to your cart.')).toBeVisible()
  await fromTop(page)
  if (isPhone(page)) {
    await tabTo(page, page.getByRole('button', { name: 'Open menu' }))
    await page.keyboard.press('Enter')
    await tabTo(page, page.getByRole('navigation', { name: 'Account menu' }).getByRole('link', { name: /^Cart/ }))
  } else {
    await tabTo(page, page.locator('header').getByRole('link', { name: /^Cart/ }))
  }
  await page.keyboard.press('Enter')
  await heading(page, 'Your cart')
  await tabTo(page, page.getByRole('button', { name: `More ${syrup}` }))
  await page.keyboard.press('Enter')
  await expect(page.getByLabel(`Quantity of ${syrup}`)).toHaveValue('15')
  await expect(page.locator('main')).toContainText('₦152,500.00')
  await tabTo(page, page.getByRole('button', { name: 'Place order' }))
  await page.keyboard.press('Enter')
  await heading(page, /^Invoice CHR-INV-/)
  await ready(page)
  expect(orderCount(who)).toBe('1')
  const id = new URL(page.url()).pathname.split('/')[2] ?? ''
  await page.goto(`${portal}/orders/${id}/pay`)
  await fromTop(page)
  const chooser = page.waitForEvent('filechooser')
  await tabTo(page, page.getByLabel('Receipt or proof of transfer'))
  await page.keyboard.press('Space')
  await (await chooser).setFiles(receipt())
  await expect(page.getByRole('list', { name: 'Your files' }).getByText('Uploaded', { exact: true })).toBeVisible()
  await typeInto(page, page.getByLabel('Amount you paid (₦)'), '152500')
  await tabTo(page, page.getByLabel('Date of payment'))
  await page.getByLabel('Date of payment').fill(lagosToday())
  await typeInto(page, page.getByLabel('Payer name'), 'Ada Test')
  await tabTo(page, page.getByRole('button', { name: 'Submit payment' }))
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(`${portal}/orders/${id}`)
  await expect(page.locator('main')).toContainText('Payment under review')
})
