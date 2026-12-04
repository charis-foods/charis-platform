import { randomUUID } from 'node:crypto'
import { expect, test } from '../framework/fixtures'
import { expectNoSideScroll } from '../framework/layout'
import { outletsDb } from '../framework/outlets'
import { step } from '../framework/step'

const unique = (words: string): string => `${words} ${randomUUID().slice(0, 8)}`
const slug = (name: string): string => name.toLowerCase().replace(/[^a-z0-9]+/g, '-')

test('browse to a town and see its shops with working contact links', async ({ page }) => {
  const town = unique('Sitetown')
  const townId = outletsDb.town('Rivers', town)
  const [first, second, draft] = [unique('Ada Store'), unique('Bisi Mart'), unique('Draft Mart')]
  const firstId = outletsDb.outlet(townId, first, 'published')
  outletsDb.contact(firstId, '+2348031112233', '+2348069175834')
  outletsDb.stocks(firstId, 'Premium Date Fruit Syrup')
  outletsDb.outlet(townId, second, 'published')
  outletsDb.outlet(townId, draft)
  await page.goto('/where')
  await expect(page).toHaveTitle('Where To Buy | Charis Foods')
  await page.getByRole('button', { name: `${town} (2)` }).click()
  await expect(page).toHaveURL(new RegExp(`/where\\?state=rivers&town=${slug(town)}$`))
  await expect(page.getByRole('heading', { level: 2, name: `2 shops in ${town}, Rivers` })).toBeVisible()
  await expect(page).toHaveTitle(`Where to buy Charis in ${town} | Charis Foods`)
  await expect(page.getByRole('heading', { level: 3, name: draft })).toHaveCount(0)
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { level: 3, name: first }) })
  await step('The card shows the address, phone, products and links', async () => {
    await expect(card.getByText(`1 Test Road, ${town}, Rivers`)).toBeVisible()
    await expect(card.getByText('Usually stocks: Premium Date Fruit Syrup')).toBeVisible()
    await expect(card.getByRole('link', { name: `Call ${first} on 0803 111 2233` })).toHaveAttribute('href', 'tel:+2348031112233')
    const directions = card.getByRole('link', { name: `Get directions to ${first} (opens in new tab)` })
    await expect(directions).toHaveAttribute('href', `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${first}, 1 Test Road, ${town}, Rivers`)}`)
    await expect(directions).toHaveAttribute('target', '_blank')
    await expect(card.getByRole('link', { name: `WhatsApp ${first} (opens in new tab)` })).toHaveAttribute('href', 'https://wa.me/2348069175834')
  })
  await expectNoSideScroll(page)
})

test('suggestions appear while typing and can be chosen with the keyboard', async ({ page }) => {
  const town = unique('Keytown')
  outletsDb.outlet(outletsDb.town('Rivers', town), unique('Key Shop'), 'published')
  await page.goto('/where')
  const box = page.getByRole('combobox', { name: 'Town, city or state' })
  await box.fill(town)
  const option = page.getByRole('option', { name: new RegExp(`${town}.*Rivers.*1 shop`) })
  await expect(option).toBeVisible()
  await box.press('ArrowDown')
  await expect(option).toHaveAttribute('aria-selected', 'true')
  await box.press('Enter')
  await expect(page).toHaveURL(new RegExp(`town=${slug(town)}`))
  await expect(page.getByRole('heading', { level: 2, name: `1 shop in ${town}, Rivers` })).toBeVisible()
})

test('a typed search moves to the place\'s own address', async ({ page }) => {
  const town = unique('Typedtown')
  outletsDb.outlet(outletsDb.town('Rivers', town), unique('Typed Shop'), 'published')
  await page.goto('/where')
  await page.getByRole('combobox', { name: 'Town, city or state' }).fill(town)
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`/where\\?state=rivers&town=${slug(town)}$`))
  await expect(page.getByRole('heading', { level: 2, name: `1 shop in ${town}, Rivers` })).toBeVisible()
})

test('an empty search asks for a place; an unknown place offers contact and becoming a distributor', async ({ page }) => {
  await page.goto('/where')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(page.getByText('Type a town, state or shop name.')).toBeVisible()
  await expect(page.getByRole('combobox', { name: 'Town, city or state' })).toHaveAttribute('aria-invalid', 'true')
  const nowhere = unique('Nowhere')
  await page.getByRole('combobox', { name: 'Town, city or state' }).fill(nowhere)
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(page.getByText(`We don't have shops for “${nowhere}” yet.`)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Become a distributor' }).first()).toHaveAttribute('href', 'https://distributors.foodsfromcharis.com/register')
  await expect(page.getByRole('link', { name: 'Contact us' }).first()).toHaveAttribute('href', '/contact')
  await expectNoSideScroll(page)
})

test('type and product filters narrow the shops and can be cleared', async ({ page }) => {
  const town = unique('Filtertown')
  const townId = outletsDb.town('Rivers', town)
  const [shop, chemist] = [unique('Market Shop'), unique('Chemist Shop')]
  const shopId = outletsDb.outlet(townId, shop, 'published')
  outletsDb.stocks(shopId, 'Oats Cereal Mix')
  outletsDb.kind(outletsDb.outlet(townId, chemist, 'published'), 'pharmacy')
  await page.goto(`/where?state=rivers&town=${slug(town)}`)
  await expect(page.getByRole('heading', { level: 2, name: `2 shops in ${town}, Rivers` })).toBeVisible()
  const types = page.getByRole('group', { name: 'Type' })
  await types.getByRole('button', { name: 'Pharmacy 1' }).click()
  await expect(page).toHaveURL(/type=pharmacy/)
  await expect(types.getByRole('button', { name: /Pharmacy 1/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('heading', { level: 3, name: chemist })).toBeVisible()
  await expect(page.getByRole('heading', { level: 3, name: shop })).toHaveCount(0)
  await types.getByRole('button', { name: 'All' }).click()
  await page.getByRole('group', { name: 'Stocks' }).getByRole('button', { name: 'Oats Cereal Mix' }).click()
  await expect(page.getByRole('heading', { level: 3, name: shop })).toBeVisible()
  await expect(page.getByRole('heading', { level: 3, name: chemist })).toHaveCount(0)
})

test('a town with no shops shows the state\'s shops instead', async ({ page }) => {
  const [empty, busy] = [unique('Emptytown'), unique('Busytown')]
  outletsDb.town('Rivers', empty)
  outletsDb.outlet(outletsDb.town('Rivers', busy), unique('Busy Shop'), 'published')
  await page.goto(`/where?state=rivers&town=${slug(empty)}`)
  await expect(page.getByText(new RegExp(`No shops in ${empty} yet\\. Here are \\d+ shops? in Rivers State\\.`))).toBeVisible()
  await expect(page.getByRole('heading', { level: 3, name: busy })).toBeVisible()
})

test('a town name in two states asks which one', async ({ page }) => {
  const town = unique('Twintown')
  outletsDb.outlet(outletsDb.town('Rivers', town), unique('Rivers Twin'), 'published')
  outletsDb.outlet(outletsDb.town('Lagos', town), unique('Lagos Twin'), 'published')
  await page.goto(`/where?q=${encodeURIComponent(town)}`)
  await expect(page.getByRole('heading', { level: 2, name: `Which ${town}?` })).toBeVisible()
  await page.getByRole('button', { name: `${town}, Lagos (1)` }).click()
  await expect(page).toHaveURL(new RegExp(`state=lagos&town=${slug(town)}`))
  await expect(page.getByRole('heading', { level: 2, name: `1 shop in ${town}, Lagos` })).toBeVisible()
})

test('when shops cannot load, the page says so and can try again', async ({ page }) => {
  const town = unique('Failtown')
  outletsDb.outlet(outletsDb.town('Rivers', town), unique('Fail Shop'), 'published')
  await page.route('**/rest/v1/rpc/search_outlets**', (route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"boom"}' }))
  await page.goto(`/where?state=rivers&town=${slug(town)}`)
  await expect(page.getByRole('alert')).toContainText('We couldn\'t load shops right now.')
  await page.unroute('**/rest/v1/rpc/search_outlets**')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('heading', { level: 2, name: `1 shop in ${town}, Rivers` })).toBeVisible()
})
