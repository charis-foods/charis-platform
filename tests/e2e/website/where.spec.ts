import { randomUUID } from 'node:crypto'
import type { Page } from '@playwright/test'
import { expect, test } from '../framework/fixtures'
import { expectNoSideScroll, isPhone } from '../framework/layout'
import { outletsDb } from '../framework/outlets'
import { step } from '../framework/step'

const unique = (words: string): string => `${words} ${randomUUID().slice(0, 8)}`
const slug = (name: string): string => name.toLowerCase().replace(/[^a-z0-9]+/g, '-')

test('browse to a town and see its shops, with directions and no contact details', async ({ page }) => {
  const town = unique('Sitetown')
  const townId = outletsDb.town('Rivers', town)
  const [first, second, draft] = [unique('Ada & Sons Store'), unique('Bisi Mart'), unique('Draft Mart')]
  const firstId = outletsDb.outlet(townId, first, 'published')
  outletsDb.contact(firstId, '+2348031112233', '+2348069175834')
  outletsDb.online(firstId, 'ada@example.test', 'https://www.facebook.com/adastore')
  outletsDb.stocks(firstId, 'Premium Date Fruit Syrup')
  outletsDb.outlet(townId, second, 'published')
  outletsDb.outlet(townId, draft)
  await page.goto('/where')
  await expect(page).toHaveTitle('Where To Buy | Charis Foods')
  await expect(page.getByRole('heading', { level: 2, name: /shops? that sells? Charis Foods$/ })).toBeVisible()
  await expect(page.getByRole('heading', { level: 3, name: first })).toBeVisible()
  await expect(page.getByRole('heading', { level: 3, name: draft })).toHaveCount(0)
  await page.getByLabel('or choose a town').selectOption({ label: `${town} (2)` })
  await expect(page).toHaveURL(new RegExp(`/where\\?state=rivers&town=${slug(town)}$`))
  await expect(page.getByRole('heading', { level: 2, name: `2 shops in ${town}, Rivers` })).toBeVisible()
  await expect(page).toHaveTitle(`Where to buy Charis in ${town} | Charis Foods`)
  await expect(page.getByRole('heading', { level: 3, name: draft })).toHaveCount(0)
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { level: 3, name: first }) })
  await step('The card shows the address, products and directions, and no contact details', async () => {
    await expect(card.getByText(`1 Test Road, ${town}, Rivers`)).toBeVisible()
    await expect(card.getByText('Usually stocks: Premium Date Fruit Syrup')).toBeVisible()
    const directions = card.getByRole('link', { name: `Get directions to ${first} (opens in new tab)` })
    await expect(directions).toHaveAttribute('href', `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${first}, 1 Test Road, ${town}, Rivers`)}`)
    await expect(directions).toHaveAttribute('target', '_blank')
    expect(await directions.getAttribute('href')).toContain('%26')
    await expect(card.getByRole('link')).toHaveCount(1)
    await expect(card.getByText(/0803 111 2233|0806 917 5834|ada@example\.test|facebook|WhatsApp/i)).toHaveCount(0)
    expect(await card.locator('a[href^="tel:"], a[href^="mailto:"], a[href*="wa.me"], a[href*="facebook.com"]').count()).toBe(0)
  })
  const plain = page.getByRole('listitem').filter({ has: page.getByRole('heading', { level: 3, name: second }) })
  await expect(plain.getByText(/Usually stocks/)).toHaveCount(0)
  await expect(plain.getByRole('link', { name: /^(Email|Call|WhatsApp|Website|Facebook|Instagram) / })).toHaveCount(0)
  await expectNoSideScroll(page)
  if (isPhone(page)) {
    expect(await page.locator('.whereTo a:visible, .whereTo button:visible').evaluateAll((items) => items.filter((e) => e.getBoundingClientRect().height < 44).map((e) => `${e.textContent} ${String(e.getBoundingClientRect().height)}`))).toEqual([])
  }
})

test('suggestions appear while typing and can be chosen with the keyboard', async ({ page }) => {
  const town = unique('Keytown')
  outletsDb.outlet(outletsDb.town('Rivers', town), unique('Key Shop'), 'published')
  await page.goto('/where')
  const box = page.getByRole('combobox', { name: 'Town, city or state' })
  const asked: string[] = []
  page.on('request', (request) => { if (request.url().includes('/rpc/outlet_places?q=')) asked.push(request.url()) })
  await box.fill(town.slice(0, 1))
  await page.waitForTimeout(400)
  expect(asked).toEqual([])
  await expect(page.getByRole('listbox', { name: 'Suggestions' })).toHaveCount(0)
  await box.fill(town)
  const option = page.getByRole('listbox', { name: 'Suggestions' }).getByRole('option', { name: new RegExp(`${town}.*Rivers.*1 shop`) })
  await expect(option).toBeVisible()
  await expect(option.locator('strong')).toHaveText(town)
  await box.press('ArrowDown')
  await expect(option).toHaveAttribute('aria-selected', 'true')
  await box.press('Escape')
  await expect(page.getByRole('listbox', { name: 'Suggestions' })).toHaveCount(0)
  await box.press('ArrowDown')
  await expect(option).toBeVisible()
  await box.press('ArrowDown')
  await expect(option).toHaveAttribute('aria-selected', 'true')
  await box.press('Enter')
  await expect(page).toHaveURL(new RegExp(`town=${slug(town)}`))
  await expect(page.getByRole('heading', { level: 2, name: `1 shop in ${town}, Rivers` })).toBeVisible()
})

test('suggestions for earlier text are gone while new ones load, and a closed list does not choose on Enter', async ({ page }) => {
  const first = unique('Oldtown')
  const second = unique('Newtown')
  outletsDb.outlet(outletsDb.town('Rivers', first), unique('Old Shop'), 'published')
  outletsDb.outlet(outletsDb.town('Rivers', second), unique('New Shop'), 'published')
  await page.goto('/where')
  const box = page.getByRole('combobox', { name: 'Town, city or state' })
  await box.fill(first)
  await expect(page.getByRole('listbox', { name: 'Suggestions' }).getByRole('option', { name: new RegExp(first) })).toBeVisible()
  let release = (): void => undefined
  const held = new Promise<void>((resolve) => { release = resolve })
  await page.route('**/rest/v1/rpc/outlet_places?q=**', async (route) => { await held; await route.continue() })
  await box.fill(second)
  await expect(page.getByRole('listbox', { name: 'Suggestions' }).getByRole('option', { name: new RegExp(first) })).toHaveCount(0)
  release()
  await expect(page.getByRole('listbox', { name: 'Suggestions' }).getByRole('option', { name: new RegExp(second) })).toBeVisible()
  await page.unroute('**/rest/v1/rpc/outlet_places?q=**')
  const start = `Two${randomUUID().slice(0, 6)}`
  outletsDb.outlet(outletsDb.town('Rivers', `${start} North`), unique('North Shop'), 'published')
  outletsDb.outlet(outletsDb.town('Lagos', `${start} South`), unique('South Shop'), 'published')
  await box.fill(start)
  const north = page.getByRole('listbox', { name: 'Suggestions' }).getByRole('option', { name: new RegExp(`${start} North`) })
  await expect(north).toBeVisible()
  await box.press('ArrowDown')
  await expect(north).toHaveAttribute('aria-selected', 'true')
  await box.blur()
  await expect(page.getByRole('listbox', { name: 'Suggestions' })).toHaveCount(0)
  await box.focus()
  await box.press('Enter')
  await expect(page.getByRole('heading', { level: 2, name: 'Did you mean…?' })).toBeVisible()
})

test('when places cannot load, the page offers Try again and Contact us', async ({ page }) => {
  outletsDb.outlet(outletsDb.town('Rivers', unique('Downtown')), unique('Down Shop'), 'published')
  await page.route(/\/rest\/v1\/rpc\/outlet_places\?$/, (route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"boom"}' }))
  await page.goto('/where')
  await expect(page.getByText('We couldn\'t load the towns right now.')).toBeVisible()
  await expect(page.locator('.whereTo__townsError').getByRole('link', { name: 'Contact us' })).toHaveAttribute('href', '/contact')
  await expect(page.locator('.whereTo__townsError').getByRole('button', { name: 'Try again' })).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: /shops? that sells? Charis Foods$/ })).toBeVisible()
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
  const town = unique('Browsetown')
  outletsDb.outlet(outletsDb.town('Rivers', town), unique('Browse Shop'), 'published')
  await page.goto('/where')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(page.getByText('Type a town, state or shop name.')).toBeVisible()
  await expect(page.getByRole('combobox', { name: 'Town, city or state' })).toHaveAttribute('aria-invalid', 'true')
  const nowhere = unique('Nowhere')
  await page.getByRole('combobox', { name: 'Town, city or state' }).fill(nowhere)
  const none = page.getByRole('listbox', { name: 'Suggestions' }).getByRole('option')
  await expect(none).toHaveText([`No suggestions for “${nowhere}”. Press Search to see where Charis is sold.`])
  await none.click()
  await expect(page.locator('.whereTo__results').getByText(`We don't have shops for “${nowhere}” yet.`, { exact: true })).toBeVisible()
  await expect(page.locator('.whereTo__results').getByRole('link', { name: 'Become a distributor' })).toHaveAttribute('href', '/distributors')
  await expect(page.locator('.whereTo__footerNote').getByRole('link', { name: 'Become a distributor' })).toHaveAttribute('href', '/distributors')
  await expect(page.getByRole('link', { name: 'Contact us' }).first()).toHaveAttribute('href', '/contact')
  await expect(page.getByText('Choose a town below, or contact us.')).toBeVisible()
  await page.getByRole('button', { name: `${town} (1)` }).click()
  await expect(page.getByRole('heading', { level: 2, name: `1 shop in ${town}, Rivers` })).toBeVisible()
  await expect(page.locator('.whereTo__footerNote').getByRole('link', { name: 'Become a distributor' })).toHaveAttribute('href', '/distributors')
  await expect(page.locator('.whereTo__results').getByRole('link', { name: 'Become a distributor' })).toHaveCount(0)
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
  await expect(types.getByRole('button')).toHaveCount(3)
  if (isPhone(page)) {
    expect(await page.locator('.whereTo__filters button:visible').evaluateAll((items) => items.filter((e) => e.getBoundingClientRect().height < 44).map((e) => e.textContent))).toEqual([])
    expect(await page.locator('.whereTo__chips').evaluateAll((rows) => rows.map((e) => getComputedStyle(e).flexWrap))).not.toContain('nowrap')
    await expectNoSideScroll(page)
  }
  let release = (): void => undefined
  const held = new Promise<void>((resolve) => { release = resolve })
  await page.route('**/rest/v1/rpc/search_outlets**', async (route) => { await held; await route.continue() })
  await types.getByRole('button', { name: 'Pharmacy 1' }).click()
  await expect(page).toHaveURL(/type=pharmacy/)
  await expect(page.getByText('Loading shops')).toBeAttached()
  await expect(page.getByRole('heading', { level: 3, name: shop })).toBeVisible()
  await expect(page.locator('.whereTo__skeletonCard')).toHaveCount(0)
  release()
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
  const shops = outletsDb.stateShops('Rivers')
  await page.goto(`/where?state=rivers&town=${slug(empty)}`)
  await expect(page.getByText(`No shops in ${empty} yet. ${shops === '1' ? 'Here is' : 'Here are'} ${shops} in Rivers State.`, { exact: true })).toBeVisible()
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
  await expect(page.getByRole('alert').getByRole('link', { name: 'Contact us' })).toHaveAttribute('href', '/contact')
  await expect(page.getByRole('combobox', { name: 'Town, city or state' })).toBeEditable()
  await page.unroute('**/rest/v1/rpc/search_outlets**')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('heading', { level: 2, name: `1 shop in ${town}, Rivers` })).toBeVisible()
})

test('a neighbourhood and a shop still show in the suggestions when many towns match', async ({ page }) => {
  const start = `Mny${randomUUID().slice(0, 5)}`
  for (const n of ['A', 'B', 'C', 'D', 'E', 'F', 'G']) outletsDb.outlet(outletsDb.town('Rivers', `${start} ${n}town`), unique('Place Shop'), 'published')
  const shop = `${start} Corner Shop`
  const area = `${start} Close`
  outletsDb.set(outletsDb.outlet(outletsDb.town('Rivers', unique('Shoptown')), shop, 'published'), 'area', area)
  await page.goto('/where')
  await page.getByRole('combobox', { name: 'Town, city or state' }).fill(start)
  const options = page.getByRole('listbox', { name: 'Suggestions' }).getByRole('option')
  await expect(options).toHaveCount(6)
  await expect(options.nth(4)).toContainText(area)
  await expect(options.last()).toContainText(shop)
  if (isPhone(page)) {
    expect(await options.evaluateAll((rows) => rows.filter((e) => e.getBoundingClientRect().height < 44).map((e) => e.textContent))).toEqual([])
  }
})

test('a town\'s other name finds the town', async ({ page }) => {
  const town = unique('Aliastown')
  const other = `Zq${randomUUID().slice(0, 6)}`
  const townId = outletsDb.town('Rivers', town)
  outletsDb.townAliases(townId, other)
  outletsDb.outlet(townId, unique('Alias Shop'), 'published')
  await page.goto('/where')
  await page.getByRole('combobox', { name: 'Town, city or state' }).fill(other.toUpperCase())
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`/where\\?state=rivers&town=${slug(town)}$`))
  await expect(page.getByRole('heading', { level: 2, name: `1 shop in ${town}, Rivers` })).toBeVisible()
})

test('a state search groups shops by town, sorts by area then name, and leaves out a missing phone', async ({ page }) => {
  const town = unique('Statetown')
  const townId = outletsDb.town('Ekiti', town)
  const [late, early, bare] = [unique('Zed Shop'), unique('Ayo Shop'), unique('Bee Shop')]
  outletsDb.set(outletsDb.outlet(townId, late, 'published'), 'area', 'Alpha Close')
  outletsDb.set(outletsDb.outlet(townId, early, 'published'), 'area', 'Beta Close')
  outletsDb.outlet(townId, bare, 'published')
  await page.goto('/where')
  await page.getByRole('combobox', { name: 'Town, city or state' }).fill('Ekiti')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(page).toHaveURL(/\/where\?state=ekiti$/)
  await expect(page.getByRole('heading', { level: 2, name: `${outletsDb.stateShops('Ekiti')} shops in Ekiti State` })).toBeVisible()
  const group = page.locator('section').filter({ has: page.getByRole('heading', { level: 3, name: town, exact: true }) })
  await expect(group.getByRole('listitem').getByRole('heading', { level: 3 })).toHaveText([late, early, bare])
  const card = group.getByRole('listitem').filter({ has: page.getByRole('heading', { level: 3, name: bare }) })
  await expect(card.getByRole('link', { name: /^Call / })).toHaveCount(0)
  await expect(card.getByRole('link', { name: /^WhatsApp / })).toHaveCount(0)
  await expect(card.getByText('-', { exact: true })).toHaveCount(0)
})

test('shared name and area addresses open straight away, and Back returns', async ({ page }) => {
  const town = unique('Areatown')
  const townId = outletsDb.town('Rivers', town)
  const area = unique('Trans Close')
  const shop = unique('Kitchen World')
  outletsDb.set(outletsDb.outlet(townId, shop, 'published'), 'area', area)
  outletsDb.outlet(townId, unique('Other Shop'), 'published')
  await page.goto('/where')
  await page.getByRole('combobox', { name: 'Town, city or state' }).fill(shop)
  await expect(page.getByRole('listbox', { name: 'Suggestions' }).getByRole('option', { name: new RegExp(shop) })).toBeVisible()
  await page.goto(`/where?name=${encodeURIComponent(shop)}`)
  await expect(page.getByRole('heading', { level: 2, name: `1 shop named “${shop}”` })).toBeVisible()
  await page.goto(`/where?area=${slug(area)}`)
  await expect(page.getByLabel('or choose a town')).toHaveValue('here')
  await expect(page.getByLabel('or choose a town').locator('option:checked')).toHaveText(area)
  await expect(page.getByRole('heading', { level: 2, name: `1 shop in ${area}` })).toBeVisible()
  await expect(page.getByRole('heading', { level: 3, name: shop })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { level: 2, name: `1 shop named “${shop}”` })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { level: 2, name: /shops? that sells? Charis Foods$/ })).toBeVisible()
})

test('choosing a suggestion fills the box with it, the town list follows, and All towns shows every shop again', async ({ page }) => {
  const town = unique('Picktown')
  const shop = unique('Pick Shop')
  outletsDb.outlet(outletsDb.town('Rivers', town), shop, 'published')
  await page.goto('/where')
  const box = page.getByRole('combobox', { name: 'Town, city or state' })
  await box.fill(town.slice(0, 8))
  await page.getByRole('listbox', { name: 'Suggestions' }).getByRole('option', { name: new RegExp(town) }).click()
  await expect(page.getByRole('heading', { level: 2, name: `1 shop in ${town}, Rivers` })).toBeVisible()
  await expect(box).toHaveValue(town)
  await expect(page.getByLabel('or choose a town')).toHaveValue(`town:rivers:${slug(town)}`)
  await page.getByLabel('or choose a town').selectOption('')
  await expect(page).toHaveURL(/\/where$/)
  await expect(page.getByRole('heading', { level: 2, name: /shops? that sells? Charis Foods$/ })).toBeVisible()
  await expect(page.getByRole('heading', { level: 3, name: shop })).toBeVisible()
  await expect(box).toHaveValue('')
  await page.goto(`/where?state=rivers&town=${slug(town)}`)
  await page.getByRole('button', { name: 'Show all shops' }).click()
  await expect(page).toHaveURL(/\/where$/)
  await expectNoSideScroll(page)
})

test('the town list leaves a neighbourhood for all shops, and same-name towns are told apart by state', async ({ page }) => {
  const twin = unique('Twintown')
  const riversTwin = outletsDb.town('Rivers', twin)
  outletsDb.outlet(riversTwin, unique('Alpha Shop'), 'published')
  outletsDb.outlet(outletsDb.town('Lagos', twin), unique('Bravo Shop'), 'published')
  outletsDb.outlet(riversTwin, unique('Charlie Shop'), 'published')
  const area = unique('Leafy Close')
  outletsDb.set(outletsDb.outlet(outletsDb.town('Rivers', unique('Leaftown')), unique('Leaf Shop'), 'published'), 'area', area)
  await page.goto(`/where?area=${slug(area)}`)
  await page.getByLabel('or choose a town').selectOption('')
  await expect(page).toHaveURL(/\/where$/)
  await expect(page.getByRole('heading', { level: 3, name: `${twin}, Rivers` })).toHaveCount(1)
  await expect(page.getByRole('heading', { level: 3, name: `${twin}, Lagos` })).toHaveCount(1)
  await expect(page.getByRole('heading', { level: 3, name: twin, exact: true })).toHaveCount(0)
  await page.getByRole('combobox', { name: 'Town, city or state' }).fill('P')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(page.getByText('Type at least 2 letters.')).toBeVisible()
})

test('a slow first load or a filter never wipes what the shopper is typing, and Back still fills the box', async ({ page }) => {
  const town = unique('Slowtown')
  outletsDb.stocks(outletsDb.outlet(outletsDb.town('Rivers', town), unique('Slow Shop'), 'published'), 'Premium Date Fruit Syrup')
  let release = (): void => undefined
  const held = new Promise<void>((resolve) => { release = resolve })
  await page.route('**/rest/v1/rpc/search_outlets**', async (route) => { await held; await route.continue() })
  await page.goto('/where')
  const box = page.getByRole('combobox', { name: 'Town, city or state' })
  await box.fill('Port')
  release()
  await expect(page.getByRole('heading', { level: 2, name: /shops? that sells? Charis Foods$/ })).toBeVisible()
  await expect(box).toHaveValue('Port')
  await page.unrouteAll()
  await page.goto(`/where?state=rivers&town=${slug(town)}`)
  await expect(box).toHaveValue(town)
  await box.fill('Lag')
  await page.getByRole('group', { name: 'Stocks' }).getByRole('button', { name: 'Premium Date Fruit Syrup' }).click()
  await expect(page).toHaveURL(/product=/)
  await expect(box).toHaveValue('Lag')
  await page.goBack()
  await expect(page).toHaveURL(new RegExp(`town=${slug(town)}$`))
  await expect(box).toHaveValue(town)
  await box.fill('Lag')
  let releaseForward = (): void => undefined
  const heldForward = new Promise<void>((resolve) => { releaseForward = resolve })
  await page.route('**/rest/v1/rpc/search_outlets**', async (route) => { await heldForward; await route.continue() })
  await page.goForward()
  await expect(page).toHaveURL(/product=/)
  await expect(box).toHaveValue('Lag')
  releaseForward()
  await expect(box).toHaveValue(town)
  await page.unrouteAll()
})

test('Back straight after a filter tap puts the place back in the box', async ({ page }) => {
  const town = unique('Quicktown')
  outletsDb.stocks(outletsDb.outlet(outletsDb.town('Rivers', town), unique('Quick Shop'), 'published'), 'Premium Date Fruit Syrup')
  await page.goto(`/where?state=rivers&town=${slug(town)}`)
  const box = page.getByRole('combobox', { name: 'Town, city or state' })
  await expect(box).toHaveValue(town)
  await box.fill('Lag')
  await page.getByRole('group', { name: 'Stocks' }).getByRole('button', { name: 'Premium Date Fruit Syrup' }).click()
  await page.goBack()
  await expect(page).toHaveURL(new RegExp(`town=${slug(town)}$`))
  await expect(box).toHaveValue(town)
})

test('one shop on the first view reads "1 shop that sells Charis Foods"', async ({ page }) => {
  await page.route(/\/rest\/v1\/rpc\/search_outlets\?$/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({
    kind: 'all', place: {}, fallback: false, total: 1, type_counts: [], product_counts: [],
    outlets: [{ name: 'Solo Shop', branch_label: null, type: 'Supermarket', type_slug: 'supermarket', description: null, area: null, address: '1 Solo Road', town: 'Solotown', town_slug: 'solotown', state: 'Rivers', state_slug: 'rivers', phone: null, whatsapp: null, email: null, web_url: null, products: [] }],
  }) }))
  await page.goto('/where')
  await expect(page.getByRole('heading', { level: 2, name: '1 shop that sells Charis Foods' })).toBeVisible()
})

test('an old link with an empty search and a shop name shows the shop name', async ({ page }) => {
  const shop = unique('Linked Shop')
  outletsDb.outlet(outletsDb.town('Rivers', unique('Linktown')), shop, 'published')
  await page.goto(`/where?q=&name=${encodeURIComponent(shop)}`)
  await expect(page.getByRole('combobox', { name: 'Town, city or state' })).toHaveValue(shop)
  await expect(page.getByRole('heading', { level: 2, name: `1 shop named “${shop}”` })).toBeVisible()
})

test('the start of several places asks "Did you mean"', async ({ page }) => {
  const start = `Pfx${randomUUID().slice(0, 6)}`
  const [north, south] = [`${start} North`, `${start} South`]
  outletsDb.outlet(outletsDb.town('Rivers', north), unique('North Shop'), 'published')
  outletsDb.outlet(outletsDb.town('Lagos', south), unique('South Shop'), 'published')
  await page.goto(`/where?q=${encodeURIComponent(start)}`)
  await expect(page.getByRole('heading', { level: 2, name: 'Did you mean…?' })).toBeVisible()
  await page.getByRole('button', { name: `${south}, Lagos (1)` }).click()
  await expect(page.getByRole('heading', { level: 2, name: `1 shop in ${south}, Lagos` })).toBeVisible()
  await expect(page.getByRole('combobox', { name: 'Town, city or state' })).toHaveValue(south)
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(page.getByRole('heading', { level: 2, name: `1 shop in ${south}, Lagos` })).toBeVisible()
})

test('typing after an old no-shops link does not change its message or what is announced', async ({ page }) => {
  const code = randomUUID().slice(0, 8)
  await page.goto(`/where?area=nowhere-close-${code}`)
  const message = `We don't have shops in Nowhere Close ${code.charAt(0).toUpperCase()}${code.slice(1)} yet.`
  const live = page.locator('.whereTo__live')
  await expect(page.locator('.whereTo__results').getByText(message, { exact: true })).toBeVisible()
  await expect(live).toHaveText(message)
  const box = page.getByRole('combobox', { name: 'Town, city or state' })
  await box.fill('')
  await box.pressSequentially('Abc')
  await expect(box).toHaveValue('Abc')
  await expect(page.locator('.whereTo__results').getByText(message, { exact: true })).toBeVisible()
  await expect(page.locator('.whereTo__noticeTitle')).toHaveText(message)
  await expect(live).toHaveText(message)
})

test('a screen reader hears "Did you mean" and "no shops" results, not only shop counts', async ({ page }) => {
  const start = `Ann${randomUUID().slice(0, 6)}`
  outletsDb.outlet(outletsDb.town('Rivers', `${start} North`), unique('North Shop'), 'published')
  outletsDb.outlet(outletsDb.town('Lagos', `${start} South`), unique('South Shop'), 'published')
  const live = page.locator('.whereTo__live')
  await page.goto(`/where?q=${encodeURIComponent(start)}`)
  await expect(live).toHaveAttribute('aria-live', 'polite')
  await expect(page.getByRole('heading', { level: 2, name: 'Did you mean…?' })).toBeVisible()
  await expect(live).toHaveText('Did you mean…? 2 choices.')
  const nowhere = unique('Nowhere')
  await page.goto(`/where?q=${encodeURIComponent(nowhere)}`)
  await expect(page.locator('.whereTo__results').getByText(`We don't have shops for “${nowhere}” yet.`)).toBeVisible()
  await expect(live).toHaveText(`We don't have shops for “${nowhere}” yet.`)
  await page.goto('/where?state=zamfara')
  await expect(live).toHaveText('We don\'t have shops in Zamfara State yet.')
})

test('part of a shop name that also starts a place asks which, with the shop listed', async ({ page }) => {
  const start = `Shp${randomUUID().slice(0, 5)}`
  outletsDb.outlet(outletsDb.town('Rivers', `${start}ville`), unique('Village Shop'), 'published')
  const shop = `${start}ford Stores`
  outletsDb.outlet(outletsDb.town('Lagos', unique('Storetown')), shop, 'published')
  await page.goto(`/where?q=${encodeURIComponent(start)}`)
  await expect(page.getByRole('heading', { level: 2, name: 'Did you mean…?' })).toBeVisible()
  await expect(page.getByRole('button', { name: `${start}ville, Rivers (1)` })).toBeVisible()
  await page.getByRole('button', { name: `${shop} (1)` }).click()
  await expect(page.getByRole('heading', { level: 2, name: `1 shop named “${shop}”` })).toBeVisible()
  await expect(page.getByRole('heading', { level: 3, name: shop })).toBeVisible()
})

test('filters with no match say so and can be cleared', async ({ page }) => {
  const town = unique('Cleartown')
  const townId = outletsDb.town('Rivers', town)
  const [shop, chemist] = [unique('Market Shop'), unique('Chemist Shop')]
  outletsDb.stocks(outletsDb.outlet(townId, shop, 'published'), 'Oats Cereal Mix')
  outletsDb.kind(outletsDb.outlet(townId, chemist, 'published'), 'pharmacy')
  await page.goto(`/where?state=rivers&town=${slug(town)}&type=pharmacy&product=${outletsDb.productId('Oats Cereal Mix')}`)
  await expect(page.getByText('No shops match these filters.')).toBeVisible()
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(page).toHaveURL(new RegExp(`/where\\?state=rivers&town=${slug(town)}$`))
  await expect(page.getByRole('heading', { level: 3, name: shop })).toBeVisible()
  await expect(page.getByRole('heading', { level: 3, name: chemist })).toBeVisible()
})

test('a switched-off product is not shown on the page', async ({ page }) => {
  const town = unique('Offtown')
  const [kept, off] = [unique('Kept Syrup'), unique('Off Syrup')]
  const id = outletsDb.outlet(outletsDb.town('Rivers', town), unique('Off Shop'), 'published')
  outletsDb.product(kept)
  outletsDb.productOff(outletsDb.product(off))
  outletsDb.stocks(id, kept)
  outletsDb.stocks(id, off)
  await page.goto(`/where?state=rivers&town=${slug(town)}`)
  await expect(page.getByText(`Usually stocks: ${kept}`, { exact: true })).toBeVisible()
  await expect(page.getByRole('group', { name: 'Stocks' }).getByRole('button', { name: off })).toHaveCount(0)
})

test('a town and state with no shops at all offers contact', async ({ page }) => {
  const town = unique('Lonetown')
  outletsDb.town('Kebbi', town)
  await page.goto(`/where?state=kebbi&town=${slug(town)}`)
  await expect(page.locator('.whereTo__results').getByText(`We don't have shops in ${town} yet.`, { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Contact us' }).first()).toHaveAttribute('href', '/contact')
})

test('a state with no shops says so and offers contact', async ({ page }) => {
  await page.goto('/where')
  await page.getByRole('combobox', { name: 'Town, city or state' }).fill('Zamfara')
  await expect(page.getByRole('listbox', { name: 'Suggestions' }).getByRole('option')).toHaveText(['No suggestions for “Zamfara”. Press Search to see where Charis is sold.'])
  await page.getByRole('combobox', { name: 'Town, city or state' }).press('Escape')
  await expect(page.getByRole('listbox', { name: 'Suggestions' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(page).toHaveURL(/\/where\?state=zamfara$/)
  await expect(page.locator('.whereTo__results').getByText('We don\'t have shops in Zamfara State yet.', { exact: true })).toBeVisible()
  await expect(page.locator('.whereTo__results').getByRole('link', { name: 'Become a distributor' })).toHaveAttribute('href', '/distributors')
  await expect(page.locator('.whereTo__footerNote').getByRole('link', { name: 'Become a distributor' })).toHaveAttribute('href', '/distributors')
  await expect(page.getByRole('heading', { level: 2, name: /0 shops/ })).toHaveCount(0)
})

test('choosing another place clears the old shops while the new ones load', async ({ page }) => {
  const [here, there] = [unique('Heretown'), unique('Theretown')]
  const old = unique('Old Shop')
  outletsDb.outlet(outletsDb.town('Rivers', here), old, 'published')
  outletsDb.outlet(outletsDb.town('Rivers', there), unique('New Shop'), 'published')
  await page.goto(`/where?state=rivers&town=${slug(here)}`)
  await expect(page.getByRole('heading', { level: 3, name: old })).toBeVisible()
  let release = (): void => undefined
  const held = new Promise<void>((resolve) => { release = resolve })
  await page.route('**/rest/v1/rpc/search_outlets**', async (route) => { await held; await route.continue() })
  await page.getByRole('combobox', { name: 'Town, city or state' }).fill(there)
  await page.getByRole('listbox', { name: 'Suggestions' }).getByRole('option', { name: new RegExp(there) }).click()
  await expect(page.getByRole('heading', { level: 3, name: old })).toHaveCount(0)
  await expect(page.locator('.whereTo__skeletonCard')).toHaveCount(4)
  release()
  await expect(page.getByRole('heading', { level: 2, name: `1 shop in ${there}, Rivers` })).toBeVisible()
})

test('old links to a place or shop with no shops say so plainly', async ({ page }) => {
  const nobody = unique('Nobody Shop')
  await page.goto(`/where?name=${encodeURIComponent(nobody)}`)
  await expect(page.locator('.whereTo__results').getByText(`We don't have shops for “${nobody}” yet.`, { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: /0 shops/ })).toHaveCount(0)
  const code = randomUUID().slice(0, 8)
  await page.goto(`/where?area=nowhere-close-${code}`)
  await expect(page.locator('.whereTo__results').getByText(`We don't have shops in Nowhere Close ${code.charAt(0).toUpperCase()}${code.slice(1)} yet.`, { exact: true })).toBeVisible()
  await expect(page.locator('.whereTo__results').getByRole('link', { name: 'Become a distributor' })).toHaveAttribute('href', '/distributors')
  await expect(page.locator('.whereTo__footerNote').getByRole('link', { name: 'Become a distributor' })).toHaveAttribute('href', '/distributors')
})

test('the state fallback says "Here is 1" for a single shop', async ({ page }) => {
  const [empty, busy] = [unique('Quiettown'), unique('Onetown')]
  outletsDb.town('Yobe', empty)
  outletsDb.outlet(outletsDb.town('Yobe', busy), unique('Only Shop'), 'published')
  const shops = outletsDb.stateShops('Yobe')
  expect(shops).toBe('1')
  await page.goto(`/where?state=yobe&town=${slug(empty)}`)
  await expect(page.getByText(`No shops in ${empty} yet. ${shops === '1' ? 'Here is' : 'Here are'} ${shops} in Yobe State.`, { exact: true })).toBeVisible()
})

test('placeholder cards show while shops load', async ({ page }) => {
  const town = unique('Slowtown')
  outletsDb.outlet(outletsDb.town('Rivers', town), unique('Slow Shop'), 'published')
  let release = (): void => undefined
  const held = new Promise<void>((resolve) => { release = resolve })
  await page.route('**/rest/v1/rpc/search_outlets**', async (route) => { await held; await route.continue() })
  await page.goto(`/where?state=rivers&town=${slug(town)}`)
  await expect(page.locator('.whereTo__skeletonCard')).toHaveCount(4)
  await expect(page.getByText('Loading shops')).toBeAttached()
  release()
  await expect(page.getByRole('heading', { level: 2, name: `1 shop in ${town}, Rivers` })).toBeVisible()
  await expect(page.locator('.whereTo__skeletonCard')).toHaveCount(0)
})

test('a shop staff publish shows to a new visitor, and one they hide does not', async ({ admin, browser, page }) => {
  const town = unique('Showtown')
  const shop = unique('Show Shop')
  const townId = outletsDb.town('Rivers', town)
  const id = outletsDb.outlet(townId, shop)
  outletsDb.contact(id, '+2348031112233', '+2348069175834')
  outletsDb.outlet(townId, unique('Stay Shop'), 'published')
  const visit = async (): Promise<Page> => {
    const fresh = await (await browser.newContext({ baseURL: test.info().project.use.baseURL ?? 'http://localhost:4175', viewport: page.viewportSize() })).newPage()
    await fresh.goto(`/where?state=rivers&town=${slug(town)}`)
    await expect(fresh.getByRole('heading', { level: 2 })).toHaveText(/shops? in /)
    return fresh
  }
  const before = await visit()
  await expect(before.getByRole('heading', { level: 3, name: shop })).toHaveCount(0)
  await before.context().close()
  await admin.as()
  await admin.goto(`/outlets/${id}`)
  await admin.button('Save and publish').click()
  await expect.poll(() => outletsDb.status(shop)).toBe('published')
  const shown = await visit()
  await expect(shown.getByRole('heading', { level: 3, name: shop })).toBeVisible()
  await shown.context().close()
  await admin.page.getByLabel('Shop has closed').check()
  await admin.button('Hide from website').click()
  await admin.button('Yes, hide outlet').click()
  await expect.poll(() => outletsDb.status(shop)).toBe('hidden: Shop has closed')
  const hidden = await visit()
  await expect(hidden.getByRole('heading', { level: 2, name: `1 shop in ${town}, Rivers` })).toBeVisible()
  await expect(hidden.getByRole('heading', { level: 3, name: shop })).toHaveCount(0)
  await hidden.context().close()
})

const shopsInATown = async (page: Page, count: number): Promise<string> => {
  const town = unique('Looktown')
  const townId = outletsDb.town('Rivers', town)
  for (let i = 0; i < count; i += 1) {
    const id = outletsDb.outlet(townId, unique(`Look Shop ${String(i)}`), 'published')
    if (i === 0) outletsDb.kind(id, 'pharmacy')
  }
  await page.goto(`/where?state=rivers&town=${slug(town)}`)
  await expect(page.getByRole('heading', { level: 2, name: `${String(count)} ${count === 1 ? 'shop' : 'shops'} in ${town}, Rivers` })).toBeVisible()
  return town
}

const photoSettled = async (page: Page): Promise<void> => {
  await expect(page.locator('.whereTo__photo')).toHaveClass(/aos-animate/)
  await expect(page.locator('.whereTo__photo')).toHaveCSS('opacity', '1')
  await expect(page.locator('.whereTo__photo')).toHaveCSS('transform', /^(none|matrix\(1, 0, 0, 1, 0, 0\))$/)
}

test('the page top has the title, the lead line and the ringed photo, with no cream band or corner pictures', async ({ page }) => {
  await shopsInATown(page, 1)
  await page.evaluate(() => { window.scrollTo(0, 0) })
  const top = page.locator('.whereTo__top')
  await expect(top.getByRole('heading', { level: 1, name: 'Where To Buy' })).toBeVisible()
  await expect(top.getByText('Find a supermarket, store or distributor near you that sells Charis Foods.', { exact: true })).toBeVisible()
  await expect(top.getByRole('img')).toHaveCount(1)
  await expect(top.getByRole('img', { name: 'A smiling mother holding her young son' })).toHaveAttribute('src', /LadyWithABaby/)
  await expect(page.locator('img[src*="Where1"], img[src*="Where2"], .whereTo__header, .whereTo__images')).toHaveCount(0)
  expect(await top.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgba(0, 0, 0, 0)')
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('font-size', isPhone(page) ? '40px' : '64px')
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('font-weight', '900')
  await expect(page.getByRole('combobox', { name: 'Town, city or state' })).toBeInViewport()
  await photoSettled(page)
  const photo = await page.locator('.whereTo__ring').boundingBox()
  const title = await page.getByRole('heading', { level: 1 }).boundingBox()
  expect(photo !== null && title !== null && (isPhone(page) ? photo.y + photo.height <= title.y : photo.x >= title.x + title.width)).toBe(true)
})

test('only the photo and the shop pin circles animate, a pin below the fold zooms in when reached, and new results animate too', async ({ page }) => {
  await shopsInATown(page, 4)
  expect(await page.locator('[data-aos]').evaluateAll((items) => items.map((e) => `${e.classList.item(0) ?? ''} ${e.getAttribute('data-aos') ?? ''}`))).toEqual(['whereTo__photo fade-left', 'outletCard__icon zoom-in', 'outletCard__icon zoom-in', 'outletCard__icon zoom-in', 'outletCard__icon zoom-in'])
  for (const still of ['.outletCard', '.whereTo__search', '.whereTo__search *', '.whereTo__filters', '.whereTo__filters *', '.whereTo__chip', 'h1', 'h2', 'h3', 'p', 'label', '.outletCard__directions', '.outletCard__place']) {
    expect(await page.locator(still).evaluateAll((items) => items.filter((e) => e.hasAttribute('data-aos') || e.closest('[data-aos]') !== null).length), still).toBe(0)
  }
  await expect(page.locator('body')).toHaveAttribute('data-aos-duration', '800')
  const last = page.locator('.outletCard__icon').last()
  await page.evaluate(() => { window.scrollTo(0, 0) })
  await expect.poll(() => last.evaluate((e) => e.getBoundingClientRect().top > window.innerHeight)).toBe(true)
  await expect(last).not.toHaveClass(/aos-animate/)
  await expect(last).toHaveCSS('opacity', '0')
  await expect(last).toHaveCSS('transform', 'matrix(0.6, 0, 0, 0.6, 0, 0)')
  await last.evaluate((e) => { e.scrollIntoView({ block: 'center' }) })
  await expect(last).toHaveClass(/aos-animate/)
  await expect(last).toHaveCSS('opacity', '1')
  await expect(last).toHaveCSS('transform', /^(none|matrix\(1, 0, 0, 1, 0, 0\))$/)
  const types = page.getByRole('group', { name: 'Type' })
  await types.getByRole('button', { name: /^Pharmacy/ }).click()
  await expect(page.locator('.outletCard')).toHaveCount(1)
  await types.getByRole('button', { name: 'All', exact: true }).click()
  await expect(page.locator('.outletCard')).toHaveCount(4)
  await expect(page.locator('.outletCard__icon.aos-init')).toHaveCount(4)
})

test('with reduced motion nothing moves', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await shopsInATown(page, 3)
  await page.evaluate(() => { window.scrollTo(0, 0) })
  expect(await page.locator('.whereTo [data-aos]').count()).toBe(4)
  expect(await page.locator('.whereTo [data-aos]').evaluateAll((items) => items.map((e) => getComputedStyle(e)).filter((style) => style.opacity !== '1' || style.transform !== 'none' || style.transitionDuration !== '0s').length)).toBe(0)
})

test('no side scroll at 375px, 800px and 1440px, with cards 360px wide, three to a row at 1440px, one on phones, and the photo first at tablet width', async ({ page }) => {
  await shopsInATown(page, 4)
  for (const width of isPhone(page) ? [375] : [800, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.evaluate(() => { window.scrollTo(0, 0) })
    await photoSettled(page)
    await page.evaluate(() => { window.scrollTo(0, document.documentElement.scrollHeight) })
    await expect(async () => { await expectNoSideScroll(page) }).toPass()
    const boxes = await page.locator('.outletCard').evaluateAll((cards) => cards.map((card) => { const box = card.getBoundingClientRect(); return { width: Math.round(box.width), top: Math.round(box.top + window.scrollY) } }))
    expect(boxes.map((box) => box.width)).toEqual(Array.from({ length: 4 }, () => (width === 375 ? 330 : 360)))
    const rows = boxes.map((box) => boxes.filter((other) => other.top === box.top).length)
    if (width === 1440) expect(rows).toEqual([3, 3, 3, 1])
    if (width === 375) expect(rows).toEqual([1, 1, 1, 1])
    if (width === 800) {
      const ring = await page.locator('.whereTo__ring').evaluate((e) => { const box = e.getBoundingClientRect(); return { width: Math.round(box.width), bottom: box.bottom + window.scrollY } })
      const title = await page.getByRole('heading', { level: 1 }).evaluate((e) => e.getBoundingClientRect().top + window.scrollY)
      expect(ring.width).toBe(340)
      expect(ring.bottom).toBeLessThanOrEqual(title)
    }
  }
})

const leftOf = async (page: Page, selector: string): Promise<number[]> => page.locator(selector).evaluateAll((items) => items.map((e) => e.getBoundingClientRect().left))

test('result cards start at the left under the heading, alone or on a short last row', async ({ page }) => {
  test.skip(isPhone(page), 'phones show one centred card per row')
  await shopsInATown(page, 1)
  const [heading] = await leftOf(page, '.whereTo__resultsTitle')
  const [only] = await leftOf(page, '.outletCard')
  expect(Math.abs((only ?? 0) - (heading ?? 0))).toBeLessThanOrEqual(2)
  await shopsInATown(page, 4)
  for (const width of [1440, 800]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(async () => {
      const [title] = await leftOf(page, '.whereTo__resultsTitle')
      const cards = await leftOf(page, '.outletCard')
      expect(cards).toHaveLength(4)
      expect(Math.abs((cards[0] ?? 0) - (title ?? 0))).toBeLessThanOrEqual(2)
      expect(Math.abs((cards[3] ?? 0) - (cards[0] ?? 0))).toBeLessThanOrEqual(2)
    }).toPass()
  }
})
