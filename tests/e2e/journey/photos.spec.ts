import { randomUUID } from 'node:crypto'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { removeEverythingFor, sql } from '../../auth/local'
import { newDistributor } from '../../auth/orders'
import { expectNoSideScroll, lowContrast, smallTargets } from '../checks'
import { distributorIn, png, staffIn } from '../world'

const portal = 'http://localhost:4173'
const emails: string[] = []
test.afterEach(() => { for (const email of emails.splice(0)) removeEverythingFor(email) })

const loaded = (photo: Locator): Promise<boolean> => photo.evaluate((e) => e instanceof HTMLImageElement && e.complete && e.naturalWidth > 0)
const shows = async (box: Locator, file: RegExp): Promise<void> => {
  const photo = box.locator('img')
  await expect(photo).toHaveAttribute('src', file)
  await expect.poll(() => loaded(photo)).toBe(true)
  expect(await photo.evaluate((e) => getComputedStyle(e).objectFit)).toBe('contain')
  const inside = await photo.boundingBox()
  const frame = await box.boundingBox()
  if (inside === null || frame === null) throw new Error('the photo is not shown')
  expect(inside.width).toBeGreaterThan(20)
  expect(inside.height).toBeGreaterThan(20)
  expect(inside.x).toBeGreaterThanOrEqual(frame.x)
  expect(inside.x + inside.width).toBeLessThanOrEqual(frame.x + frame.width)
  expect(inside.y).toBeGreaterThanOrEqual(frame.y)
  expect(inside.y + inside.height).toBeLessThanOrEqual(frame.y + frame.height)
}
const fits = async (page: Page): Promise<void> => {
  await expectNoSideScroll(page)
  expect(await lowContrast(page)).toEqual([])
  expect(await smallTargets(page)).toEqual([])
}
const card = (page: Page, name: string): Locator => page.getByRole('list', { name: 'Products' }).getByRole('listitem').filter({ has: page.getByRole('heading', { name, exact: true }) }).locator('.photo')
const buyer = async (page: Page): Promise<string> => {
  const who = await newDistributor((email) => { emails.push(email) })
  await distributorIn(page, who.email, who.password)
  return who.distributorId
}
const add = (distributor: string, variant: string, qty: number): void => { sql(`insert into public.carts (distributor_id) values ('${distributor}') on conflict do nothing; insert into public.cart_items (cart_id, variant_id, qty) select id, '${variant}', ${String(qty)} from public.carts where distributor_id = '${distributor}'`) }

test('every website product shows its photo, and an unknown product shows an empty box', async ({ page }) => {
  const mark = randomUUID().slice(0, 8)
  const unknown = `Test product ${mark}`
  const names = [['Multi Grain Cereal', /\/multigrain1/], ['  multi grain WHOLE meal ', /\/wholemeal1/]] as const
  try {
    for (const name of [...names.map(([n]) => n), unknown]) sql(`insert into public.products (name, category, description, active) values ('${name}', '${mark}', 'TEST', true)`)
    await buyer(page)
    await page.goto(`${portal}/products`)
    await shows(card(page, 'Premium Date Fruit Syrup'), /\/syrup1/)
    await shows(card(page, 'Oats Cereal Mix'), /\/oats1/)
    await shows(card(page, 'Dates Seed Tea'), /\/datesseed/)
    for (const [name, file] of names) await shows(card(page, name.trim()), file)
    await expect(card(page, unknown)).toBeVisible()
    await expect(card(page, unknown).locator('img')).toHaveCount(0)
    await expect(card(page, unknown)).toHaveCSS('background-color', 'rgb(255, 246, 214)')
    const frame = await card(page, unknown).boundingBox()
    const whole = await card(page, unknown).locator('xpath=..').boundingBox()
    expect(frame?.height).toBe(220)
    expect(frame?.width).toBeCloseTo((whole?.width ?? 0) - 2, 0)
    expect(frame?.y).toBeCloseTo((whole?.y ?? 0) + 1, 0)
    for (const each of await page.locator('.product .quantity').all()) expect(await each.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true)
    await fits(page)
  } finally {
    sql(`delete from public.products where category = '${mark}'`)
  }
})

test('the cart shows a photo beside each item', async ({ page }) => {
  const who = await buyer(page)
  add(who, '00000000-0000-4000-8000-00000000b001', 10)
  add(who, '00000000-0000-4000-8000-00000000b002', 5)
  await page.goto(`${portal}/cart`)
  const line = (name: string): Locator => page.getByRole('list', { name: 'Cart' }).getByRole('listitem').filter({ hasText: name }).locator('.photo')
  await shows(line('Premium Date Fruit Syrup'), /\/syrup1/)
  await shows(line('Oats Cereal Mix'), /\/oats1/)
  const size = (page.viewportSize()?.width ?? 0) < 650 ? 64 : 88
  const frame = await line('Oats Cereal Mix').boundingBox()
  expect([frame?.width, frame?.height]).toEqual([size, size])
  await fits(page)
})

test('a photo staff upload replaces the website photo on the card and in the cart', async ({ page, browser }) => {
  const mark = randomUUID().slice(0, 8)
  try {
    const id = sql(`insert into public.products (name, category, description, active) values ('Multi Grain Cereal', '${mark}', 'TEST', true) returning id`).split('\n')[0] ?? ''
    const variant = sql(`insert into public.product_variants (product_id, label, ordering_unit, units_per_ordering_unit, available, min_qty, qty_increment) values ('${id}', '${mark}', 'carton', 12, true, 1, 1) returning id`).split('\n')[0] ?? ''
    sql(`insert into public.variant_prices (variant_id, price_kobo) values ('${variant}', 100000)`)
    const who = await buyer(page)
    add(who, variant, 1)
    await page.goto(`${portal}/products`)
    await shows(card(page, 'Multi Grain Cereal'), /\/multigrain1/)
    const staff = await (await browser.newContext({ viewport: page.viewportSize() })).newPage()
    await staffIn(staff)
    await staff.goto('http://localhost:4174/settings/products')
    const product = staff.locator('details').filter({ hasText: 'Multi Grain Cereal' })
    await product.locator('summary').click()
    await product.getByLabel('Image (JPG or PNG)').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: png })
    await expect(product.getByText('Uploaded. Press Save to use it.')).toBeVisible()
    await product.getByRole('button', { name: 'Save product' }).click()
    await expect.poll(() => sql(`select image_path is not null from public.products where id = '${id}'`)).toBe('t')
    const uploaded = new RegExp(`/product-images/${sql(`select image_path from public.products where id = '${id}'`)}$`)
    await page.reload()
    await expect(card(page, 'Multi Grain Cereal').locator('img')).toHaveAttribute('src', uploaded)
    await expect.poll(() => loaded(card(page, 'Multi Grain Cereal').locator('img'))).toBe(true)
    await page.goto(`${portal}/cart`)
    const line = page.getByRole('list', { name: 'Cart' }).locator('.photo img')
    await expect(line).toHaveAttribute('src', uploaded)
    await expect.poll(() => loaded(line)).toBe(true)
    await staff.context().close()
  } finally {
    for (const email of emails.splice(0)) removeEverythingFor(email)
    sql(`delete from public.variant_prices where variant_id in (select v.id from public.product_variants v join public.products p on p.id = v.product_id where p.category = '${mark}')`)
    sql(`delete from public.product_variants where product_id in (select id from public.products where category = '${mark}')`)
    sql(`delete from public.products where category = '${mark}'`)
  }
})
