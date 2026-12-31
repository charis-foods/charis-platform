import { sql } from '../../../auth/local'
import { catalogue, variants } from '../../framework/catalogue'
import { expect, test } from '../../framework/fixtures'
import { people } from '../../framework/people'
import { step } from '../../framework/step'

// Part P (customer prices), PRD §P5.1 and §P5.2: a distributor with their own wholesale price pays it at checkout, the order
// keeps it, and another distributor still pays the base price. The syrup's base price is ₦10,000.00 per carton.

const ownPrice = (distributorId: string, kobo: number): void => {
  sql(`insert into public.own_prices (variant_id, kind, distributor_id, price_kobo, updated_at, updated_by)
    values ('${variants.syrup}', 'wholesale', '${distributorId}', ${String(kobo)}, now(), (select user_id from public.admins order by user_id limit 1))
    on conflict (variant_id, kind, distributor_id) where distributor_id is not null do update set price_kobo = excluded.price_kobo, version = public.own_prices.version + 1`)
}
const quotedPrice = (distributorId: string): string =>
  sql(`select private.compute_quote(d) -> 'lines' -> 0 ->> 'unit_price_kobo' from public.distributors d where d.id = '${distributorId}'`)

test('a distributor with their own price pays it at checkout and keeps it on the order; others pay the base price', async ({ portal }) => {
  const who = await portal.asNewDistributor()
  const other = await people.distributor()
  await step('Charis gives this distributor their own price of ₦9,000.00 per carton of syrup', () => {
    ownPrice(who.distributorId, 900000)
    catalogue.addToCart(who.distributorId, variants.syrup, 10)
    catalogue.addToCart(other.distributorId, variants.syrup, 10)
    return Promise.resolve()
  })

  await step('The cart charges their own price', async () => {
    await portal.cart.open()
    const items = portal.page.getByRole('region', { name: 'Items' })
    await expect(items).toContainText('₦9,000.00 per carton')
    await expect(items).not.toContainText('₦10,000.00')
    await expect(portal.cart.summary.locator('dd')).toHaveText(['₦90,000.00', '₦2,500.00', '₦92,500.00'])
    await expect(portal.page.getByText(/own price|base price|special/i)).toHaveCount(0)
  })

  await step('Another distributor is still charged the base price', () => {
    expect(quotedPrice(other.distributorId)).toBe('1000000')
    return Promise.resolve()
  })

  const order = await portal.cart.placeOrder()
  await step('The order and its invoice use their own price, and the line says it came from their own price', async () => {
    expect(sql(`select unit_price_kobo || ' ' || price_source from public.order_items where order_id = '${order}'`)).toBe('900000 own')
    expect(sql(`select total_kobo from public.orders where id = '${order}'`)).toBe('9250000')
    await expect(portal.main.getByText('₦92,500.00').first()).toBeVisible()
  })

  await step('A later price change does not touch the order already placed', () => {
    ownPrice(who.distributorId, 950000)
    expect(sql(`select unit_price_kobo from public.order_items where order_id = '${order}'`)).toBe('900000')
    expect(sql(`select total_kobo from public.orders where id = '${order}'`)).toBe('9250000')
    return Promise.resolve()
  })
})
