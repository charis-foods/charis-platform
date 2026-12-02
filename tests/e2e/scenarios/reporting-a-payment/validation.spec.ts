import { receipt } from '../../framework/data'
import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'

test('reporting a payment: every wrong field is named, and bad files are refused', async ({ portal }) => {
  const { id } = await portal.withPlacedOrder()
  const pay = portal.pay(id)
  await pay.open()
  await pay.submit.click()
  await expect(pay.fieldErrors).toHaveText(['Add 1 to 3 files, and wait until each is uploaded', 'Enter the amount you paid, in naira', 'Enter the date you paid, not in the future', 'Enter the name on the account that sent the money'])
  await pay.fits()
  await pay.attach({ name: 'photo.heic', mimeType: 'image/heic', buffer: Buffer.from('x') })
  await expect(pay.text("photo.heic couldn't be added. Use PDF, JPG or PNG. On an iPhone, take a screenshot of the receipt and choose that.")).toBeVisible()
  await pay.attach({ name: 'big.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(10 * 1024 * 1024 + 1) })
  await expect(pay.text("big.pdf couldn't be added.")).toBeVisible()
  await pay.attach(receipt('1.png'), receipt('2.png'), receipt('3.png'), receipt('4.png'))
  await expect(pay.text("4.png couldn't be added. You can send up to 3 files.")).toBeVisible()
  await expect(pay.files.getByRole('listitem')).toHaveCount(3)
  await expect(pay.uploaded).toHaveCount(3)
  await pay.button('Remove 2.png').click()
  await expect(pay.files.getByRole('listitem')).toHaveCount(2)
  await pay.amount.fill('12.345')
  await pay.submit.click()
  await expect(pay.text('Enter the amount you paid, in naira')).toBeVisible()
  expect(db.submissions(id)).toBe('0')
})
