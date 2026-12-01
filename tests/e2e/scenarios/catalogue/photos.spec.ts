import { fits } from '../../support/checks'
import { randomUUID } from 'node:crypto'
import { sql } from '../../../auth/local'
import { add, buyer, card, loaded, portal, shows } from '../../support/photos'
import { expect, test, removeRemembered } from '../../support/test'
import { png, staffIn } from '../../support/world'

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
    removeRemembered()
    sql(`delete from public.variant_prices where variant_id in (select v.id from public.product_variants v join public.products p on p.id = v.product_id where p.category = '${mark}')`)
    sql(`delete from public.product_variants where product_id in (select id from public.products where category = '${mark}')`)
    sql(`delete from public.products where category = '${mark}'`)
  }
})
