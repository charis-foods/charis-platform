import { sql } from '../../../auth/local'
import { variants } from '../../framework/catalogue'
import { afterTest } from '../../framework/cleanup'
import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'
import { people } from '../../framework/people'
import { step } from '../../framework/step'

// Part P, PR 4 (PRD §P10): a distributor approved with their own prices sees them in the portal, and sees the base price
// again once staff take their own price away. The syrup's base price is ₦10,000.00 per carton.
const syrup = 'Premium Date Fruit Syrup, TEST 500 ml'

test('approved with their own prices, a distributor sees and pays them; taken away, they see the base price again', async ({ portal, staff }) => {
  const who = await people.applicant()
  afterTest(() => { sql(`delete from public.own_prices where distributor_id = '${who.distributorId}'`) })
  const business = sql(`select business_name from public.distributors where id = '${who.distributorId}'`)
  const quoted = (): string => sql(`select private.compute_quote(d) -> 'lines' -> 0 ->> 'unit_price_kobo' from public.distributors d where d.id = '${who.distributorId}'`)

  await step('Staff approve them with two own prices', async () => {
    await staff.as()
    await staff.applications.open('pending', who.distributorId)
    await staff.field('Set their own prices now').check()
    for (const [kind, price] of [['Wholesale', '9,500'], ['Middleman', '9,000']] as const) {
      const cell = staff.page.getByRole('group', { name: `${kind} price for ${syrup}` })
      await cell.getByLabel('Own price', { exact: true }).check()
      await cell.getByLabel(`${kind} price for ${syrup} (₦)`).fill(price)
    }
    await staff.confirm('Approve distributor', 'Yes, approve')
    await expect.poll(() => db.approval(who.distributorId)).toBe('approved')
  })

  await step('The portal shows their own price, with no word of base or own', async () => {
    await portal.signIn.as(who, 'Welcome back, Ada Test')
    await portal.products.open()
    await expect(portal.main).toContainText('Premium Date Fruit Syrup')
    await expect(portal.products.variant('TEST 500 ml')).toContainText('₦9,500.00 per carton')
    await expect(portal.main).not.toContainText(/own price|base price/i)
    await portal.products.add()
    await portal.cart.open()
    await expect(portal.page.getByRole('region', { name: 'Items' })).toContainText('₦9,500.00 per carton')
    expect(quoted()).toBe('950000')
  })

  await step('Staff take their own wholesale price away, with a reason', async () => {
    await staff.goto(`/distributors/${who.distributorId}?tab=prices`)
    const cell = staff.page.getByRole('group', { name: `Wholesale price for ${syrup}` })
    await cell.getByLabel('Use base price', { exact: true }).check()
    await staff.button('Save prices', true).click()
    const confirm = staff.page.locator('.confirm-prices')
    await expect(confirm.getByRole('row').nth(1)).toContainText('Back to base price')
    await confirm.getByLabel('Reason for the 1 change to saved prices').fill('Promotion ended')
    await confirm.getByRole('button', { name: 'Yes, save these prices' }).click()
    await expect(staff.text(`Saved. New orders for ${business} use these prices. Invoices already issued don't change.`, true)).toBeVisible()
  })

  await step('The portal shows the base price again', async () => {
    await portal.products.open()
    await expect(portal.products.variant('TEST 500 ml')).toContainText('₦10,000.00 per carton')
    expect(quoted()).toBe('1000000')
    expect(sql(`select price_kobo from public.own_prices where distributor_id = '${who.distributorId}' and variant_id = '${variants.syrup}' and kind = 'middleman'`)).toBe('900000')
    await portal.fits()
  })
})
