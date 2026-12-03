import { randomUUID } from 'node:crypto'
import { db } from '../../framework/db'
import { expect, test } from '../../framework/fixtures'
import { orderFor, people } from '../../framework/people'

test('search finds an order every way, and each filter narrows it', async ({ admin }) => {
  const id = await orderFor(await people.distributor())
  const [number = '', invoice = '', reference = ''] = db.searchKeys(id)
  const payer = `Payer ${randomUUID().slice(0, 8)}`
  db.addSubmission(id, payer)
  await admin.as()
  const list = admin.orders
  for (const text of [number, invoice, reference, payer]) {
    await list.search(text)
    await expect(list.link(`Open ${number}`)).toBeVisible()
    await expect(list.rows).toHaveCount(1)
  }
  await list.field('Who owes money').selectOption({ label: 'Charis owes' })
  await list.button('Search').click()
  await expect(list.nothing).toBeVisible()
  await list.field('Who owes money').selectOption({ label: 'The customer owes' })
  await list.button('Search').click()
  await expect(list.rows).toHaveCount(1)
  for (const filter of ['status=delivered', 'state=FCT', 'to=2020-01-01', 'owes=nobody', 'owes=charis']) {
    await list.open(`q=${number}&${filter}`)
    await expect(list.nothing).toBeVisible()
  }
  await list.open(`q=${number}&status=awaiting_payment&state=Lagos&from=2020-01-01`)
  await expect(list.rows).toHaveCount(1)
  for (const odd of ['%', '_', '"', ',', '(', ')', '\\', "'", '*']) {
    await list.open(`q=${encodeURIComponent(odd + randomUUID())}`)
    await expect(list.nothing).toBeVisible()
    await expect(list.alert).toHaveCount(0)
  }
})
