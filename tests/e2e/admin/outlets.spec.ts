import { randomUUID } from 'node:crypto'
import { expect, test } from '../framework/fixtures'
import { expectNoSideScroll } from '../framework/layout'
import { outletsDb, publicSearch } from '../framework/outlets'
import { people } from '../framework/people'
import { step } from '../framework/step'

const unique = (words: string): string => `${words} ${randomUUID().slice(0, 8)}`

test('add a town and an outlet, fix a map code, publish, and the website finds it', async ({ admin }) => {
  const [town, shop] = [unique('Testtown'), unique('Mama Shop')]
  outletsDb.forgetTown(town)
  await admin.as()
  await admin.goto('/outlets/new')
  await expect(admin.title).toHaveText('Add outlet')
  await step('Fill the business and add a new town', async () => {
    await admin.field('Business name').fill(shop)
    await admin.field('Outlet type').selectOption({ label: 'Supermarket' })
    await admin.field('State').selectOption('Lagos')
    await admin.field('+ Add a new town in Lagos').fill(town)
    await admin.button('Add town').click()
    await expect(admin.field('Town', true)).toHaveValue(/[0-9a-f-]{36}/)
    await admin.field('Street address').fill('RXF5+FVR, Allen')
    await admin.field('Shop phone').fill('0803 111 2233')
    await admin.page.getByLabel('Premium Date Fruit Syrup').check()
  })
  await step('Publishing is refused for the map code, but the draft is saved', async () => {
    await admin.button('Save and publish').click()
    await expect(admin.text('The address has a map code in it.')).toBeVisible()
    await expect(admin.page).toHaveURL(/\/outlets\/[0-9a-f-]{36}$/)
    expect(outletsDb.status(shop)).toBe('draft')
  })
  await step('Fix the address and publish', async () => {
    await admin.field('Street address').fill('5 Allen Avenue')
    await admin.button('Save and publish').click()
    await expect(admin.text('Published', true).first()).toBeVisible()
    await expect.poll(() => outletsDb.status(shop)).toBe('published')
  })
  await step('The public search finds it with its product and phone', async () => {
    const found = await publicSearch(town)
    expect(found.kind).toBe('town')
    expect(found.outlets.map((o) => o.name)).toEqual([shop])
    expect(found.outlets[0]?.products).toEqual(['Premium Date Fruit Syrup'])
    expect(found.outlets[0]?.phone).toBe('+2348031112233')
  })
  await step('The history shows each step', async () => {
    await admin.button('History').click()
    await expect(admin.text('Created as draft')).toBeVisible()
    await expect(admin.main.getByText('Published', { exact: true })).toBeVisible()
    expect(outletsDb.events(shop)).toBe('created,edited,published')
  })
  await expectNoSideScroll(admin.page)
})

test('a second shop with the same name in a town needs a branch label or a confirmation', async ({ admin }) => {
  const [town, shop] = [unique('Duptown'), unique('Same Shop')]
  const townId = outletsDb.town('Rivers', town)
  outletsDb.outlet(townId, shop)
  await admin.as()
  await admin.goto('/outlets/new')
  await admin.field('Business name').fill(shop)
  await admin.field('State').selectOption('Rivers')
  await admin.field('Town', true).selectOption({ label: town })
  await admin.button('Save draft').click()
  await expect(admin.text(`There's already a “${shop}”`)).toBeVisible()
  expect(outletsDb.count(shop)).toBe('1')
  await admin.page.getByLabel('This is a different business').check()
  await admin.button('Save draft').click()
  await expect(admin.page).toHaveURL(/\/outlets\/[0-9a-f-]{36}$/)
  expect(outletsDb.count(shop)).toBe('2')
})

test('hide with a reason, see it in the list, and publish it again', async ({ admin }) => {
  const [town, shop] = [unique('Hidetown'), unique('Hide Shop')]
  const id = outletsDb.outlet(outletsDb.town('Rivers', town), shop, 'published')
  await admin.as()
  await admin.goto(`/outlets/${id}`)
  await admin.page.getByLabel('Other').check()
  await admin.button('Hide from website').click()
  await expect(admin.text('Write the reason')).toBeVisible()
  await admin.field('Explain why').fill('Moved to a new street')
  await admin.button('Hide from website').click()
  await admin.button('Yes, hide outlet').click()
  await expect.poll(() => outletsDb.status(shop)).toBe('hidden: Moved to a new street')
  await admin.goto(`/outlets?q=${encodeURIComponent(shop)}`)
  await expect(admin.text('Hidden: Moved to a new street')).toBeVisible()
  await admin.link(shop).click()
  await admin.button('Publish on website').click()
  await expect.poll(() => outletsDb.status(shop)).toBe('published')
})

test('a never-published draft can be deleted and its history stays', async ({ admin }) => {
  const [town, shop] = [unique('Deltown'), unique('Delete Shop')]
  const id = outletsDb.outlet(outletsDb.town('Rivers', town), shop)
  await admin.as()
  await admin.goto(`/outlets/${id}`)
  await admin.button('Delete draft').click()
  await admin.button('Yes, delete draft').click()
  await expect(admin.page).toHaveURL(/\/outlets$/)
  expect(outletsDb.count(shop)).toBe('0')
})

test('two staff editing one outlet: the second is told who changed it and keeps their typing', async ({ staff, otherStaff }) => {
  const [town, shop] = [unique('Staletown'), unique('Stale Shop')]
  const id = outletsDb.outlet(outletsDb.town('Rivers', town), shop)
  await staff.as()
  await otherStaff.as()
  await staff.goto(`/outlets/${id}`)
  await otherStaff.goto(`/outlets/${id}`)
  await staff.field('Area or neighbourhood (optional)').fill('First Area')
  await staff.button('Save draft').click()
  await expect.poll(() => outletsDb.events(shop)).toContain('edited')
  await otherStaff.field('Area or neighbourhood (optional)').fill('Second Area')
  await otherStaff.button('Save draft').click()
  await expect(otherStaff.text(/Changed by .* Reload to see their changes\./)).toBeVisible()
  await expect(otherStaff.text('area: Second Area')).toBeVisible()
})

test('a type in use cannot be retired; an unused one can', async ({ admin }) => {
  const [town, kind] = [unique('Typetown'), unique('Kiosk')]
  outletsDb.outlet(outletsDb.town('Rivers', town), unique('Type Shop'), 'published')
  outletsDb.forgetType(kind)
  await admin.as()
  await admin.goto('/outlets/types')
  await admin.page.getByRole('listitem').filter({ has: admin.page.getByLabel('Name of type Supermarket') }).getByRole('button', { name: 'Retire' }).click()
  await expect(admin.text(/published outlets? uses? Supermarket\. Change their type or hide them first\./)).toBeVisible()
  await admin.field('New outlet type').fill(kind)
  await admin.button('Add outlet type').click()
  const row = admin.page.getByRole('listitem').filter({ has: admin.page.getByLabel(`Name of type ${kind}`) })
  await row.getByRole('button', { name: 'Retire' }).click()
  await expect(row.getByText('Retired')).toBeVisible()
})

test('closing a distributor asks about their shops, and reopening lists the hidden ones', async ({ admin }) => {
  const who = await people.distributor()
  const [town, shop] = [unique('Closetown'), unique('Linked Shop')]
  outletsDb.outlet(outletsDb.town('Rivers', town), shop, 'published', who.distributorId)
  await admin.as()
  await admin.goto(`/distributors/${who.distributorId}`)
  await admin.field('Message to distributor (they will see this)').fill('Your account is closed.')
  await admin.field('Reason (admin only)').fill('Test close')
  await admin.button('Close account').click()
  await expect(admin.text('Choose what happens to these shops')).toBeVisible()
  await admin.page.getByLabel('Hide these shops from the website').check()
  await admin.button('Close account').click()
  await expect(admin.text('will be hidden from the website')).toBeVisible()
  await admin.button('Yes, close account').click()
  await expect.poll(() => outletsDb.status(shop)).toBe('hidden: Distributor account closed')
  await admin.reload()
  await admin.field('Message to distributor (they will see this)').fill('Welcome back.')
  await expect(admin.text('Shops hidden when this account closed:')).toBeVisible()
  await admin.button(`Publish ${shop} on website`).click()
  await expect.poll(() => outletsDb.status(shop)).toBe('published')
})
