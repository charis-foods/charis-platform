import { lagosToday, receipt } from '../../framework/data'
import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'

const uploads = '**/storage/v1/object/receipts/**'
const submit = '**/rpc/submit_payment'

test('the connection is lost between two uploads, then the missing one is sent', async ({ portal }) => {
  const { id } = await portal.withPlacedOrder()
  const pay = portal.pay(id)
  await pay.open()
  await pay.attach(receipt('1.png'))
  await expect(pay.uploaded).toHaveCount(1)
  await portal.page.route(uploads, (route) => route.abort())
  await pay.attach(receipt('2.png'))
  await expect(pay.text('Not uploaded. Try again.')).toBeVisible()
  await pay.amount.fill('102500')
  await pay.date.fill(lagosToday())
  await pay.payer.fill('Ada')
  await pay.submit.click()
  await expect(pay.fieldErrors.first()).toHaveText('Add 1 to 3 files, and wait until each is uploaded')
  expect(db.orderState(id)).toBe('awaiting_payment')
  await portal.page.unroute(uploads)
  await pay.button('Try 2.png again').click()
  await expect(pay.uploaded).toHaveCount(2)
  await pay.submit.click()
  await portal.order(id).expectHere()
  expect(db.submittedFiles(id)).toBe('2')
})

test('the reply to Submit payment is lost, then a refresh finds it', async ({ portal }) => {
  const { id } = await portal.withPlacedOrder()
  const pay = portal.pay(id)
  await pay.open()
  await portal.page.route(submit, async (route) => { await route.fetch(); await route.abort() })
  await pay.report({ amount: '102500' })
  await expect(pay.alert).toContainText("We couldn't reach Charis.")
  expect(db.orderState(id)).toBe('payment_under_review')
  await portal.page.unroute(submit)
  await pay.reload()
  await expect(pay.text('Charis has your receipt.')).toBeVisible()
  expect(db.submissions(id)).toBe('1')
})

test('Submit payment never arrives: a refresh sends nothing, keeps everything, and a new press sends one', async ({ portal }) => {
  const { id } = await portal.withPlacedOrder()
  const pay = portal.pay(id)
  await pay.open()
  await portal.page.route(submit, (route) => route.abort())
  await pay.report({ amount: '102,500' })
  await expect(pay.alert).toContainText("We couldn't reach Charis.")
  await portal.page.unroute(submit)
  await pay.reload()
  await expect(pay.text('Your last try did not reach Charis.')).toBeVisible()
  await expect(pay.amount).toHaveValue('102,500')
  await expect(pay.payer).toHaveValue('Ada Test')
  await expect(pay.uploaded).toHaveCount(1)
  await portal.page.waitForTimeout(800)
  expect(db.orderState(id)).toBe('awaiting_payment')
  await pay.submit.dblclick()
  await portal.order(id).expectHere()
  expect(db.submissions(id)).toBe('1')
})
