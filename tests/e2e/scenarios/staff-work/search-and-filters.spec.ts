import { randomUUID } from 'node:crypto'
import { sql } from '../../../auth/local'
import { newDistributor, placeOrder } from '../../../auth/orders'
import { admin } from '../../support/staff'
import { expect, remember, test } from '../../support/test'
import { staffIn } from '../../support/world'

test('search finds an order every way, and each filter narrows it', async ({ page }) => {
  const who = await newDistributor(remember)
  const id = await placeOrder(who)
  const [number, invoice, reference] = sql(`select o.order_number || ',' || o.invoice_number || ',' || d.dealer_ref from public.orders o join public.distributors d on d.id = o.distributor_id where o.id = '${id}'`).split(',')
  const payer = `Payer ${randomUUID().slice(0, 8)}`
  sql(`insert into public.payment_submissions (order_id, idempotency_key, request_hash, reported_amount_kobo, payment_date, payer_name, submitted_at) values ('${id}', gen_random_uuid(), 'x', 1, current_date, '${payer}', now())`)
  await staffIn(page)
  for (const text of [number, invoice, reference, payer]) {
    await page.goto(`${admin}/orders`)
    await page.getByLabel('Dealer ref, invoice, order, business or payer').fill(text ?? '')
    await page.getByRole('button', { name: 'Search' }).click()
    await expect(page.getByRole('link', { name: `Open ${number ?? ''}` })).toBeVisible()
    await expect(page.locator('.queue-row')).toHaveCount(1)
  }
  await page.goto(`${admin}/orders?q=${number ?? ''}&status=delivered`)
  await expect(page.getByText('Nothing here yet.')).toBeVisible()
  await page.goto(`${admin}/orders?q=${number ?? ''}&state=FCT`)
  await expect(page.getByText('Nothing here yet.')).toBeVisible()
  await page.goto(`${admin}/orders?q=${number ?? ''}&to=2020-01-01`)
  await expect(page.getByText('Nothing here yet.')).toBeVisible()
  await page.goto(`${admin}/orders?q=${number ?? ''}&status=awaiting_payment&state=Lagos&from=2020-01-01`)
  await expect(page.locator('.queue-row')).toHaveCount(1)
  for (const odd of ['%', '_', '"', ',', '(', ')', '\\', "'", '*']) {
    await page.goto(`${admin}/orders?q=${encodeURIComponent(odd + randomUUID())}`)
    await expect(page.getByText('Nothing here yet.')).toBeVisible()
    await expect(page.getByRole('alert')).toHaveCount(0)
  }
})
