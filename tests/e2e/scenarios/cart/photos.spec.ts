import { catalogue, variants } from '../../framework/catalogue'
import { expect, test } from '../../framework/fixtures'
import { box, expectPhoto, isPhone } from '../../framework/layout'

test('the cart shows a photo beside each item', async ({ portal }) => {
  const who = await portal.asNewDistributor()
  catalogue.addToCart(who.distributorId, variants.syrup, 10)
  catalogue.addToCart(who.distributorId, variants.oats, 5)
  await portal.cart.open()
  const photo = (name: string) => portal.cart.lines.getByRole('listitem').filter({ hasText: name }).locator('.photo')
  await expectPhoto(photo('Premium Date Fruit Syrup'), /\/syrup1/)
  await expectPhoto(photo('Oats Cereal Mix'), /\/oats1/)
  const size = isPhone(portal.page) ? 64 : 88
  const frame = await box(photo('Oats Cereal Mix'))
  expect([frame.width, frame.height]).toEqual([size, size])
  await portal.fits()
})
