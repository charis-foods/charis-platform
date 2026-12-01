import { sql } from '../../../auth/local'
import { orderCount, startCart } from '../../support/orders'
import { expect, test } from '../../support/test'

test('the price changes before Place order: nothing is ordered and the new total is shown', async ({ page }) => {
  const who = await startCart(page)
  await expect(page.locator('main')).toContainText('₦102,500.00')
  try {
    sql(`update public.variant_prices set price_kobo = 1000100 where variant_id = '00000000-0000-4000-8000-00000000b001'`)
    await page.getByRole('button', { name: 'Place order' }).click()
    await expect(page.getByText('Something changed since you last saw this total. Check the details below, then place the order again.')).toBeVisible()
    await expect(page.locator('main')).toContainText('₦102,510.00')
    expect(orderCount(who)).toBe('0')
  } finally {
    sql(`update public.variant_prices set price_kobo = 1000000 where variant_id = '00000000-0000-4000-8000-00000000b001'`)
  }
})

test('a place Charis does not deliver to, a restricted product and an unavailable one each say why', async ({ page }) => {
  const who = await startCart(page)
  sql(`update public.distributors set location_id = (select min(id) from public.locations where state = 'Yobe') where id = '${who.distributorId}'`)
  await page.reload()
  await expect(page.getByText("We can't deliver to your area yet.", { exact: false })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Place order' })).toBeDisabled()
  sql(`update public.distributors set location_id = (select id from public.locations where state = 'Lagos' and city_lga = 'Ikeja') where id = '${who.distributorId}'`)
  try {
    sql(`insert into public.variant_restrictions (variant_id, zone_id) select '00000000-0000-4000-8000-00000000b001', id from public.delivery_zones where state = 'Lagos' and location_id is null`)
    await page.reload()
    await expect(page.getByText("Premium Date Fruit Syrup can't be delivered to your area. Remove it to continue.")).toBeVisible()
  } finally {
    sql(`delete from public.variant_restrictions where variant_id = '00000000-0000-4000-8000-00000000b001'`)
  }
  try {
    sql(`update public.product_variants set available = false where id = '00000000-0000-4000-8000-00000000b001'`)
    await page.reload()
    await expect(page.getByText('Premium Date Fruit Syrup is not available now. Remove it to continue.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Place order' })).toBeDisabled()
  } finally {
    sql(`update public.product_variants set available = true where id = '00000000-0000-4000-8000-00000000b001'`)
  }
})
