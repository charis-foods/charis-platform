import { randomUUID } from 'node:crypto'
import { sql } from '../../../auth/local'
import { admin, buyer, portal, ready, second } from '../../support/orders'
import { expect, test } from '../../support/test'
import { heading, staffIn } from '../../support/world'

test('renaming and repricing a product later leaves an existing order and its invoice as they were', async ({ page, browser }) => {
  const mark = randomUUID().slice(0, 8)
  const before = `Changing product ${mark}`
  const after = `Renamed product ${mark}`
  try {
    const product = sql(`insert into public.products (name, category, description, active) values ('${before}', '${mark}', 'TEST', true) returning id`).split('\n')[0] ?? ''
    const variant = sql(`insert into public.product_variants (product_id, label, ordering_unit, units_per_ordering_unit, available, min_qty, qty_increment) values ('${product}', '1 kg', 'carton', 12, true, 1, 1) returning id`).split('\n')[0] ?? ''
    sql(`insert into public.variant_prices (variant_id, price_kobo) values ('${variant}', 100000)`)
    await buyer(page)
    await page.goto(`${portal}/products`)
    await page.getByLabel('Search products').fill(mark)
    await expect(page.getByText('₦1,000.00 per carton')).toBeVisible()
    await page.getByRole('button', { name: `Add ${before}, 1 kg to cart` }).click()
    await expect(page.getByText('Added to your cart.')).toBeVisible()
    await page.goto(`${portal}/cart`)
    await page.getByRole('button', { name: 'Place order' }).click()
    await heading(page, /^Invoice CHR-INV-/)
    const id = new URL(page.url()).pathname.split('/')[2] ?? ''
    await ready(page)
    const invoice = sql(`select row(total_kobo, version_no, pdf_status)::text from public.invoices where order_id = '${id}'`)
    await expect(page.locator('main')).toContainText(before)
    await expect(page.locator('main')).toContainText('₦1,000.00')
    const staff = await second(browser, page)
    await staffIn(staff)
    await staff.goto(`${admin}/settings/products`)
    const row = staff.locator('details').filter({ hasText: before })
    await row.locator('summary').click()
    await row.getByLabel('Product name').fill(after)
    await row.getByRole('button', { name: 'Save product' }).click()
    await expect.poll(() => sql(`select name from public.products where id = '${product}'`)).toBe(after)
    const edited = staff.locator('details').filter({ hasText: after })
    await edited.getByLabel('Price of 1 kg (₦)').fill('2,000')
    await edited.getByRole('button', { name: 'Save price of 1 kg' }).click()
    await expect(edited.getByText('Now ₦2,000.00')).toBeVisible()
    await staff.context().close()
    for (const path of [`/orders/${id}/invoice`, `/orders/${id}`]) {
      await page.goto(`${portal}${path}`)
      await expect(page.locator('main')).toContainText(before)
      await expect(page.locator('main')).toContainText('₦1,000.00')
      await expect(page.locator('main')).not.toContainText(after)
      await expect(page.locator('main')).not.toContainText('₦2,000.00')
    }
    expect(sql(`select row(total_kobo, version_no, pdf_status)::text from public.invoices where order_id = '${id}'`)).toBe(invoice)
    expect(sql(`select count(*) from public.invoices where order_id = '${id}'`)).toBe('1')
    await page.goto(`${portal}/products`)
    await page.getByLabel('Search products').fill(mark)
    await expect(page.getByRole('heading', { name: after })).toBeVisible()
    await expect(page.getByText('₦2,000.00 per carton')).toBeVisible()
  } finally {
    sql(`update public.products set active = false where category = '${mark}'`)
  }
})
