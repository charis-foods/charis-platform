import { randomUUID } from 'node:crypto'
import { sql } from '../../../auth/local'
import { accept, pay, placed, review, second } from '../../support/orders'
import { expect, test } from '../../support/test'
import { credit, orderState, staffIn } from '../../support/world'

test('two staff at once: the second is told who already did it', async ({ page, browser }) => {
  const [one, other] = [await second(browser, page), await second(browser, page)]
  const { id } = await placed(page)
  await pay(page, id)
  await staffIn(one)
  await staffIn(other, 'staff-two@example.test')
  await review(one, id)
  await review(other, id)
  await credit(other, randomUUID(), '102500')
  await accept(one, id)
  await other.getByRole('button', { name: 'Record payment', exact: true }).last().click()
  await expect(other.getByText(/^Already confirmed by Test Staff at .* Nothing was changed\.$/)).toBeVisible()
  expect(sql(`select count(*) from public.payment_credits where order_id = '${id}'`)).toBe('1')
  await one.context().close()
  await other.context().close()
})

test('double-clicking Accept records one payment', async ({ page, browser }) => {
  const staff = await second(browser, page)
  const { id } = await placed(page)
  await pay(page, id)
  await staffIn(staff)
  await review(staff, id)
  await credit(staff, randomUUID(), '102500')
  await staff.getByRole('button', { name: 'Record payment', exact: true }).last().dblclick()
  await expect.poll(() => orderState(id)).toBe('payment_confirmed')
  expect(sql(`select count(*) from public.payment_credits where order_id = '${id}'`)).toBe('1')
  await staff.context().close()
})
