import { expect, test, type Locator, type Page } from '@playwright/test'
import { removeEverythingFor, sql } from '../../auth/local'
import { fillCart, newDistributor, placeOrder, type Distributor } from '../../auth/orders'
import { expectNoSideScroll, isPhone, lowContrast, smallTargets } from '../checks'
import { distributorIn, png, receipt } from '../world'

const portal = 'http://localhost:4173'
const emails: string[] = []
test.afterEach(() => { for (const email of emails.splice(0)) removeEverythingFor(email) })

type Box = Readonly<{ x: number; y: number; width: number; height: number }>
const box = async (item: Locator): Promise<Box> => {
  const found = await item.boundingBox()
  if (found === null) throw new Error('not shown')
  return found
}
const fits = async (page: Page): Promise<void> => {
  await expectNoSideScroll(page)
  expect(await lowContrast(page)).toEqual([])
  expect(await smallTargets(page)).toEqual([])
}
const buyer = async (page: Page): Promise<Distributor> => {
  const who = await newDistributor((email) => { emails.push(email) })
  await distributorIn(page, who.email, who.password)
  return who
}
const ordered = async (page: Page): Promise<Readonly<{ who: Distributor; id: string; number: string; dealer: string }>> => {
  const who = await buyer(page)
  const id = await placeOrder(who)
  await expect.poll(() => sql(`select pdf_status from public.invoices where order_id = '${id}'`), { timeout: 30_000 }).toBe('ready')
  return { who, id, number: sql(`select invoice_number from public.orders where id = '${id}'`), dealer: sql(`select dealer_ref from public.distributors where email = '${who.email}'`) }
}
const beside = async (page: Page, left: Locator, right: Locator): Promise<void> => {
  const [a, b] = [await box(left), await box(right)]
  if (isPhone(page)) expect(b.y).toBeGreaterThanOrEqual(a.y + a.height)
  else expect(b.x).toBeGreaterThanOrEqual(a.x + a.width)
}

test('invoice: how to pay beside the invoice, with icons, copy buttons and the next step', async ({ page }) => {
  const { id, number, dealer } = await ordered(page)
  await page.goto(`${portal}/orders/${id}/invoice?placed=1`)
  await expect(page.getByText(`Order placed. Invoice ${number} is ready. Download it before you pay.`)).toBeVisible()
  const pay = page.getByRole('region', { name: 'How to pay' })
  const card = page.getByRole('article', { name: `Invoice ${number}` })
  await expect(pay).toHaveCSS('background-color', 'rgb(255, 246, 214)')
  await beside(page, pay, card)
  await expect(pay.locator('dt')).toHaveText(['Amount to pay', 'Bank', 'Account name', 'Account number', 'Transfer narration'])
  await expect(pay.locator('dd strong')).toHaveText(['₦102,500.00', 'TEST BANK (not real)', 'TEST Charis account', '0000000000', `${dealer} ${number}`])
  await expect(pay.locator('dt svg')).toHaveCount(5)
  await expect(pay.getByRole('button')).toHaveText(['Copy amount to pay', 'Copy account number', 'Copy dealer reference', 'Copy invoice number'])
  await expect(pay.getByText('Good to know')).toBeVisible()
  await expect(card.getByAltText('Charis Foods')).toBeVisible()
  expect(await card.getByAltText('Charis Foods').evaluate((e) => e instanceof HTMLImageElement && e.naturalWidth > 0)).toBe(true)
  await expect(card).toContainText('Status: Unpaid')
  await expect(card).toContainText('Delivery (Lagos)')
  await expect(card).toContainText('Amount due₦102,500.00')
  await expect(card).not.toContainText('0000000000')
  await expect(page.getByText('Awaiting payment', { exact: true })).toHaveCount(0)
  await fits(page)
  await pay.getByRole('link', { name: 'I have paid' }).hover()
  await expect(pay.getByRole('link', { name: 'I have paid' })).toHaveCSS('color', 'rgb(255, 255, 255)')
  await pay.getByRole('link', { name: 'I have paid' }).click()
  await expect(page).toHaveURL(`${portal}/orders/${id}/pay`)
})

test('invoice: "Order placed" is shown only for a new order', async ({ page }) => {
  const { id } = await ordered(page)
  await page.goto(`${portal}/orders/${id}/invoice`)
  await expect(page.getByRole('region', { name: 'How to pay' })).toBeVisible()
  await expect(page.getByText('Order placed.', { exact: false })).toHaveCount(0)
  sql(`update public.orders set status = 'payment_under_review' where id = '${id}'`)
  await page.goto(`${portal}/orders/${id}/invoice?placed=1`)
  await expect(page.getByText('Receipt received, under review.', { exact: false }).first()).toBeVisible()
  await expect(page.getByText('Order placed.', { exact: false })).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'How to pay' })).toHaveCount(0)
  await expect(page.locator('main')).not.toContainText('0000000000')
  await expect(page.locator('.invoice-word')).toContainText('Receipt received, under review')
})

test('pay: the order is named, the steps are beside the form, and files can be dropped', async ({ page }) => {
  const { id, number, dealer } = await ordered(page)
  await page.goto(`${portal}/orders/${id}/pay`)
  const summary = page.locator('.pay-summary')
  await expect(summary.locator('dd')).toHaveText([number.replace('INV', 'ORD'), number, '₦102,500.00', `${dealer} ${number}`])
  await expect(summary).toHaveCSS('background-color', 'rgb(255, 246, 214)')
  const steps = page.getByRole('complementary', { name: 'What happens next' })
  await expect(steps.locator('li strong')).toHaveText(['Payment under review', 'Payment confirmed', 'Delivery date set'])
  await expect(steps).toContainText('At least 7 days after confirmation.')
  await beside(page, page.locator('form'), steps)
  const [amount, date] = [await box(page.getByLabel('Amount you paid (₦)')), await box(page.getByLabel('Date of payment'))]
  expect(Math.abs(amount.y - date.y) < 4).toBe(!isPhone(page))
  const input = page.getByLabel('Receipt or proof of transfer')
  await input.focus()
  await expect(page.locator('.picker')).toHaveCSS('outline-style', 'solid')
  await input.setInputFiles(receipt())
  const files = page.getByRole('list', { name: 'Your files' })
  await expect(files.getByText('Uploaded', { exact: true })).toHaveCount(1)
  const dropped = await page.evaluateHandle((bytes) => {
    const data = new DataTransfer()
    data.items.add(new File([new Uint8Array(bytes)], 'dropped.png', { type: 'image/png' }))
    return data
  }, [...png])
  await page.locator('.picker').dispatchEvent('drop', { dataTransfer: dropped })
  await expect(files.getByText('dropped.png', { exact: false })).toBeVisible()
  await expect(files.getByText('Uploaded', { exact: true })).toHaveCount(2)
  await fits(page)
  await page.getByRole('button', { name: 'Remove dropped.png' }).click()
  await expect(files.getByRole('listitem')).toHaveCount(1)
})

test('pay: a missing receipt marks the picker, and the Charis message is shown', async ({ page }) => {
  const { id } = await ordered(page)
  sql(`update public.orders set status = 'payment_needs_attention', attention_category = 'no_payment_found', attention_message = 'Please check the date' where id = '${id}'`)
  await page.goto(`${portal}/orders/${id}/pay`)
  await expect(page.locator('.message')).toHaveText("We can't find your payment. If you have paid, do not pay again: send another receipt. If you have not paid, pay ₦102,500.00 to this exact account by bank transfer outside this site, then tell us.")
  await expect(page.getByText('From Charis: Please check the date')).toBeVisible()
  await page.getByRole('button', { name: 'Submit payment' }).click()
  await expect(page.getByText('Add 1 to 3 files, and wait until each is uploaded')).toBeVisible()
  await expect(page.locator('.picker')).toHaveCSS('border-top-color', 'rgb(198, 40, 40)')
})

test('cart: items in a card beside the summary, with the amounts lined up', async ({ page }) => {
  const who = await buyer(page)
  await fillCart(who)
  sql(`insert into public.cart_items (cart_id, variant_id, qty) select id, '00000000-0000-4000-8000-00000000b002', 5 from public.carts where distributor_id = '${who.distributorId}'`)
  await page.goto(`${portal}/cart`)
  const items = page.getByRole('region', { name: 'Items' })
  const summary = page.locator('.cart-summary')
  await expect(items).toContainText('₦10,000.00 per carton · min 10, steps of 5')
  await expect(items).toContainText('₦7,500.50 per carton · min 5')
  await beside(page, items, summary)
  await expect(summary.locator('dt')).toHaveText(['Items (15 cartons)', 'Delivery, Lagos', 'Total to pay'])
  await expect(summary.locator('dd')).toHaveText(['₦137,502.50', '₦2,500.00', '₦140,002.50'])
  for (const cells of [summary.locator('dd'), items.locator('.amount')]) {
    const edges = await cells.evaluateAll((list) => list.map((c) => c.getBoundingClientRect().right))
    expect(Math.max(...edges) - Math.min(...edges)).toBeLessThan(1)
  }
  const line = items.getByRole('listitem').first()
  const [photo, title] = [await box(line.locator('.cart-photo')), await box(line.locator('.cart-name'))]
  expect(title.x).toBeGreaterThanOrEqual(photo.x + photo.width)
  expect(title.y).toBeLessThan(photo.y + photo.height)
  const [name, total] = [await box(summary.locator('.money-total dt')), await box(summary.locator('.money-total dd'))]
  expect(total.y).toBeLessThan(name.y + name.height)
  await expect(page.getByRole('link', { name: 'Change address' })).toHaveAttribute('href', '/profile')
  await fits(page)
  await page.getByRole('button', { name: 'Remove Oats Cereal Mix, TEST 500 g' }).click()
  await expect(items.getByRole('listitem')).toHaveCount(1)
  await expect(summary.locator('dd').last()).toHaveText('₦102,500.00')
})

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
