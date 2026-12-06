import { randomUUID } from 'node:crypto'
import { sql } from '../../auth/local'
import { catalogue } from '../framework/catalogue'
import { expect, test } from '../framework/fixtures'
import { step } from '../framework/step'
import { adminUrl } from '../framework/urls'

const newVariant = (prefix: string): Readonly<{ name: string; variantId: string }> => {
  const name = `${prefix} ${randomUUID().slice(0, 8)}`
  catalogue.retireAfter(name)
  const variantId = catalogue.addVariant(catalogue.addProduct(name, 'Tests'), '1 kg', 100000)
  catalogue.dropSmPriceAfter(variantId)
  return { name, variantId }
}

test('one price screen: distributor and supermarket prices side by side, the margin and its warning', async ({ admin }) => {
  const { name, variantId } = newVariant('Both prices')
  const smPrice = (): string => sql(`select price_kobo from public.variant_sm_prices where variant_id = '${variantId}'`)
  const distPrice = (): string => sql(`select price_kobo from public.variant_prices where variant_id = '${variantId}'`)
  await admin.as()
  await admin.settings.open('prices')
  const settings = admin.settings
  const row = settings.price(name, '1 kg')
  const dist = row.getByLabel(`Distributor price for ${name}, 1 kg (₦)`)
  const sm = row.getByLabel(`Supermarket price for ${name}, 1 kg (₦)`)
  const margin = row.getByRole('cell').last()
  const warning = row.getByText('Distributors earn nothing on this product.')

  await step('Each size shows both prices, its unit and no margin yet', async () => {
    await expect(admin.page.getByRole('navigation', { name: 'Settings sections' }).getByRole('link', { name: 'Prices' })).toHaveAttribute('aria-current', 'page')
    await expect(admin.page.getByRole('columnheader')).toHaveText(['Product and size', 'Sold per', 'Distributor price (₦)', 'Supermarket price (₦)', 'Margin'])
    await expect(row).toContainText('Carton of 12')
    await expect(dist).toHaveValue('1000')
    await expect(row.getByText('Now ₦1,000.00.')).toBeVisible()
    await expect(sm).toHaveValue('')
    await expect(row.getByText('Not set yet. It cannot go on a supermarket order.')).toBeVisible()
    await expect(margin).toHaveText('None')
    await expect(warning).toHaveCount(0)
  })

  await step('A supermarket price below the distributor price shows the warning, and still saves', async () => {
    await sm.fill('900')
    await expect(warning).toBeVisible()
    await row.getByRole('button', { name: `Save supermarket price for ${name}, 1 kg` }).click()
    await expect(admin.text('Supermarket price saved.', true)).toBeVisible()
    await expect.poll(smPrice).toBe('90000')
    await expect(row.getByText('Now ₦900.00.')).toBeVisible()
    await expect(warning).toBeVisible()
  })

  await step('A supermarket price equal to the distributor price earns nothing', async () => {
    await sm.fill('1,000')
    await expect(margin).toContainText('₦0.00')
    await expect(warning).toBeVisible()
  })

  await step('A supermarket price above it shows the margin and no warning', async () => {
    await sm.fill('1,500')
    await row.getByRole('button', { name: `Save supermarket price for ${name}, 1 kg` }).click()
    await expect.poll(smPrice).toBe('150000')
    await expect(margin).toHaveText('₦500.00')
    await expect(warning).toHaveCount(0)
  })

  await step('Saving the distributor price keeps what was typed for the supermarket price, and the margin follows', async () => {
    await sm.fill('1,800')
    await dist.fill('1,200')
    await row.getByRole('button', { name: `Save distributor price for ${name}, 1 kg` }).click()
    await expect.poll(distPrice).toBe('120000')
    await expect(row.getByText('Now ₦1,200.00.')).toBeVisible()
    await expect(sm).toHaveValue('1,800')
    await expect(margin).toHaveText('₦600.00')
    expect(smPrice()).toBe('150000')
    await sm.fill('1,500')
    await dist.fill('1,600')
    await expect(warning).toBeVisible()
    await settings.fits()
  })

  await step('Both prices keep their history', async () => {
    await settings.open('history')
    await expect(admin.page.getByRole('row').filter({ hasText: `Distributor price: ${name}, 1 kg` }).first()).toContainText('₦1,200.00')
    await expect(admin.page.getByRole('row').filter({ hasText: `Supermarket price: ${name}, 1 kg` }).first()).toContainText('₦1,500.00')
  })

  await step('The old supermarket prices address opens the one price screen', async () => {
    await admin.page.goto(`${adminUrl}/supermarkets/prices`)
    await expect(admin.page).toHaveURL(`${adminUrl}/settings/prices`)
    await expect(row).toBeVisible()
  })
})

test('a price changed by another admin after the screen opened is refused, then saves again', async ({ admin }) => {
  const { name, variantId } = newVariant('Stale price')
  sql(`insert into public.variant_sm_prices (variant_id, price_kobo) values ('${variantId}', 150000)`)
  const smPrice = (): string => sql(`select price_kobo from public.variant_sm_prices where variant_id = '${variantId}'`)
  const distPrice = (): string => sql(`select price_kobo from public.variant_prices where variant_id = '${variantId}'`)
  await admin.as()
  await admin.settings.open('prices')
  const row = admin.settings.price(name, '1 kg')
  const dist = row.getByLabel(`Distributor price for ${name}, 1 kg (₦)`)
  const sm = row.getByLabel(`Supermarket price for ${name}, 1 kg (₦)`)
  await expect(sm).toHaveValue('1500')

  await step('Distributor price: another admin saves first, so this save is refused and their price is shown', async () => {
    await dist.fill('1,500')
    sql(`update public.variant_prices set price_kobo = 200000, version = version + 1 where variant_id = '${variantId}'`)
    await row.getByRole('button', { name: `Save distributor price for ${name}, 1 kg` }).click()
    await expect(admin.text('Another admin changed this while you had it open. Their values are shown now. Nothing was saved. Make your change again if you still need it.')).toBeVisible()
    expect(distPrice()).toBe('200000')
    await expect(dist).toHaveValue('2000')
  })

  await step('Distributor price: a price entered again saves', async () => {
    await dist.fill('2,500')
    await row.getByRole('button', { name: `Save distributor price for ${name}, 1 kg` }).click()
    await expect.poll(distPrice).toBe('250000')
    await expect(row.getByText('Now ₦2,500.00.')).toBeVisible()
  })

  await step('Supermarket price: another admin saves first, so this save is refused', async () => {
    await sm.fill('2,700')
    sql(`update public.variant_sm_prices set price_kobo = 260000, version = version + 1 where variant_id = '${variantId}'`)
    await row.getByRole('button', { name: `Save supermarket price for ${name}, 1 kg` }).click()
    await expect(row.getByText(/Nothing was changed\./)).toBeVisible()
    expect(smPrice()).toBe('260000')
    await expect(row.getByText('Now ₦2,600.00.')).toBeVisible()
  })

  await step('Supermarket price: saved again against the price now shown', async () => {
    await row.getByRole('button', { name: `Save supermarket price for ${name}, 1 kg` }).click()
    await expect.poll(smPrice).toBe('270000')
    await expect(row.getByText('Now ₦2,700.00.')).toBeVisible()
  })
})
