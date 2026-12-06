import { randomUUID } from 'node:crypto'
import type { Page } from '@playwright/test'
import { staffTwo } from '../framework/data'
import { expect, test } from '../framework/fixtures'
import { expectNoSideScroll } from '../framework/layout'
import { pastYear, recordsDb } from '../framework/records'
import { step } from '../framework/step'

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
const unique = (words: string): string => `${words} ${randomUUID().slice(0, 8)}`
const monthName = (month: string): string => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(new Date(`${month}-01T00:00:00Z`))

const pill = async (page: Page, group: string, name: string): Promise<void> => { await page.getByRole('group', { name: group }).getByRole('button', { name, exact: true }).click() }

const recordExpense = async (page: Page, values: Readonly<{ date: string; amount: string; payee: string; note: string; file?: boolean }>): Promise<void> => {
  await pill(page, 'What is it?', 'Expense')
  await page.getByLabel('Date paid').fill(values.date)
  await page.getByLabel('Amount (₦)').fill(values.amount)
  await page.getByLabel('Category').selectOption({ label: 'Delivery and logistics › Fuel' })
  await page.getByLabel('Paid to').fill(values.payee)
  await pill(page, 'How was it paid?', 'Cash')
  await page.getByLabel('Note', { exact: true }).fill(values.note)
  if (values.file === true) {
    await page.getByLabel(/^Receipts/).setInputFiles({ name: 'fuel.png', mimeType: 'image/png', buffer: png })
    await expect(page.getByText('Uploaded', { exact: true })).toBeVisible()
  }
}

test('an expense with a receipt, a possible duplicate, an edit with a reason and a void', async ({ admin }) => {
  const year = pastYear()
  const payee = unique('E2E Depot')
  const note = unique('E2E diesel for the van')
  test.info().annotations.push({ type: 'year', description: year })
  try {
    await admin.as()
    await admin.goto('/records/entries/new')
    await step('Business records is in the staff menu and the form records an expense with a receipt', async () => {
      await expect(admin.page.getByRole('link', { name: 'Business records' }).first()).toBeAttached()
      await expect(admin.page.getByLabel(/^Receipts/)).toHaveAttribute('accept', 'image/jpeg,image/png,application/pdf')
      await expect(admin.page.getByLabel(/^Receipts/)).not.toHaveAttribute('capture')
      await admin.page.getByRole('button', { name: 'Save entry' }).click()
      await expect(admin.page.getByText('Pick a date.')).toBeVisible()
      await recordExpense(admin.page, { date: `${year}-03-05`, amount: '15000', payee, note, file: true })
      await expectNoSideScroll(admin.page)
      await admin.page.getByRole('button', { name: 'Save entry' }).click()
      await expect(admin.page.getByRole('heading', { level: 1, name: note })).toBeVisible()
      await expect(admin.page.getByText(`Saved: ₦15,000.00, ${note}`, { exact: false })).toBeVisible()
      await expect(admin.page.getByRole('button', { name: /^Receipt 1 \(PNG/ })).toBeVisible()
      expect(recordsDb.entryAmount(note)).toBe('1500000 false')
    })
    await step('The same payment again shows the possible duplicate, and Save waits for the tick', async () => {
      await admin.goto('/records/entries/new')
      await recordExpense(admin.page, { date: `${year}-03-05`, amount: '15000', payee, note: `${note} again` })
      await expect(admin.page.locator(`datalist option[value="${payee}"]`)).toHaveCount(1)
      await admin.page.getByRole('button', { name: 'Save entry' }).click()
      await expect(admin.page.getByText('This looks like a payment already recorded:')).toBeVisible()
      await expect(admin.page.getByText('recorded by', { exact: false })).toBeVisible()
      await expect(admin.page.getByRole('button', { name: 'Save entry' })).toBeDisabled()
      await admin.page.getByLabel('This is a different payment').check()
      await admin.page.getByRole('button', { name: 'Save entry' }).click()
      await expect(admin.page.getByRole('heading', { level: 1, name: `${note} again` })).toBeVisible()
    })
    await step('Edit needs a reason, keeps the kind, and adds a version to the history', async () => {
      await admin.goto('/records/entries')
      await admin.page.getByLabel('Month').selectOption('')
      await admin.page.getByLabel('Search').fill(note)
      await admin.page.getByRole('link', { name: note, exact: true }).click()
      await admin.page.getByRole('link', { name: 'Edit' }).click()
      await expect(admin.page.getByText('What kind it is can\'t change: Expense.')).toBeVisible()
      await expect(admin.page.getByText('Was ₦15,000.00')).toBeVisible()
      await admin.page.getByLabel('Amount (₦)').fill('16000')
      await admin.page.getByRole('button', { name: 'Save changes' }).click()
      await expect(admin.page.getByText('Say why. A reason is needed.')).toBeVisible()
      await admin.page.getByLabel('Why are you changing it? (needed)').fill('The receipt says 16,000')
      await admin.page.getByRole('button', { name: 'Save changes' }).click()
      await expect(admin.page.getByText('₦16,000.00').first()).toBeVisible()
      await expect(admin.page.getByText('The receipt says 16,000', { exact: false })).toBeVisible()
      await expectNoSideScroll(admin.page)
    })
    await step('Void needs a reason, then the two-step confirmation, and the entry becomes read-only', async () => {
      await admin.page.getByRole('button', { name: 'Void', exact: true }).click()
      await expect(admin.page.getByText('Say why. A reason is needed.')).toBeVisible()
      await admin.page.getByLabel('Why void it? (needed)').fill('Recorded on the wrong card')
      await admin.confirm('Void', 'Yes, void it')
      await expect(admin.page.getByText('Voided. Record it again to change it or add a receipt.')).toBeVisible()
      await expect(admin.page.getByRole('button', { name: 'Edit' })).toBeDisabled()
      expect(recordsDb.entryAmount(note)).toBe('1600000 true')
    })
  } finally {
    recordsDb.clean(year, [payee])
  }
})

test('a month is locked in two steps, new and saved records say so before anything is typed, and a reopen needs a reason', async ({ admin }) => {
  const year = pastYear()
  const month = `${year}-04`
  const note = unique('E2E owner top-up')
  try {
    await admin.as()
    await admin.goto('/records/entries/new')
    await pill(admin.page, 'What is it?', 'Owner money in')
    await expect(admin.page.getByText('Owner money has no category. It shows in the cash view only.')).toBeVisible()
    await admin.page.getByLabel('Date paid').fill(`${month}-10`)
    await admin.page.getByLabel('Amount (₦)').fill('500')
    await pill(admin.page, 'How was it paid?', 'Transfer')
    await admin.page.getByLabel('Note', { exact: true }).fill(note)
    await admin.page.getByRole('button', { name: 'Save entry' }).click()
    await expect(admin.page.getByRole('heading', { level: 1, name: note })).toBeVisible()
    const entryUrl = admin.page.url()

    await step('Lock asks first, then says to keep the Months CSV', async () => {
      await admin.goto('/records/months')
      const card = admin.page.locator('li.month-card', { has: admin.page.getByRole('heading', { name: monthName(month) }) })
      await card.getByRole('button', { name: 'Lock', exact: true }).click()
      await expect(card.getByRole('group', { name: 'Confirm: Lock' })).toBeFocused()
      expect(recordsDb.monthLocked(month)).toBe('none')
      await card.getByRole('button', { name: `Yes, lock ${monthName(month)}` }).click()
      await expect(card.getByText(`Saved. ${monthName(month)} is locked. Download the Months CSV and keep it with your records.`)).toBeVisible()
      expect(recordsDb.monthLocked(month)).toBe('true')
    })
    await step('A new entry dated in the month shows the locked panel and Save is off', async () => {
      await admin.goto('/records/entries/new')
      await pill(admin.page, 'What is it?', 'Owner money out')
      await admin.page.getByLabel('Date paid').fill(`${month}-12`)
      await expect(admin.page.getByText(`${monthName(month)} is locked. Reopen it on Months to record anything dated in it.`)).toBeVisible()
      await expect(admin.page.getByRole('button', { name: 'Save entry' })).toBeDisabled()
    })
    await step('The saved entry says so before anything is typed, with Edit and Void off', async () => {
      await admin.page.goto(entryUrl)
      await expect(admin.page.getByText(`${monthName(month)} is locked. Reopen it on Months to change this entry or its receipts.`)).toBeVisible()
      await expect(admin.page.getByRole('button', { name: 'Edit' })).toBeDisabled()
      await expect(admin.page.getByRole('button', { name: 'Void', exact: true })).toBeDisabled()
      await expectNoSideScroll(admin.page)
    })
    await step('Reopen needs a reason, then asks, and the month offers Lock again', async () => {
      await admin.goto('/records/months')
      const card = admin.page.locator('li.month-card', { has: admin.page.getByRole('heading', { name: monthName(month) }) })
      await card.getByRole('button', { name: 'Reopen', exact: true }).click()
      await expect(card.getByText('Say why. A reason is needed.')).toBeVisible()
      await card.getByLabel('Why reopen it? (needed)').fill('A late receipt')
      await card.getByRole('button', { name: 'Reopen', exact: true }).click()
      await card.getByRole('button', { name: `Yes, reopen ${monthName(month)}` }).click()
      await expect(card.getByText(`Saved. ${monthName(month)} is reopened.`, { exact: false })).toBeVisible()
      await expect(card.getByRole('button', { name: 'Lock again' })).toBeVisible()
      await expect(card.getByText('Reopened by', { exact: false })).toBeVisible()
      expect(recordsDb.monthLocked(month)).toBe('false')
    })
  } finally {
    recordsDb.clean(year)
  }
})

test('salaries: every tick starts empty, Save is off until someone is ticked, and a second salary asks first', async ({ admin }) => {
  const name = unique('E2E Packer')
  const now = new Date()
  const back = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1))
  const month = `${String(back.getUTCFullYear())}-${String(back.getUTCMonth() + 1).padStart(2, '0')}`
  try {
    await admin.as()
    await admin.goto('/records/salaries')
    await step('Add a person to the pay list', async () => {
      await admin.page.getByRole('button', { name: '+ Add a person' }).click()
      await admin.page.getByLabel('Name').fill(name)
      await admin.page.getByLabel('Usual monthly pay (₦)').fill('50000')
      await admin.page.getByLabel('Started (month)').selectOption(month)
      await admin.page.getByRole('button', { name: 'Add to the pay list' }).click()
      await expect(admin.page.getByRole('cell', { name, exact: true })).toBeVisible()
    })
    await step('Ticks start empty and Save is off', async () => {
      await admin.page.getByLabel('Salary month').selectOption(month)
      const box = admin.page.getByRole('checkbox', { name: new RegExp(name) })
      await expect(box).not.toBeChecked()
      await expect(admin.page.getByRole('button', { name: 'Save 0 salary entries' })).toBeDisabled()
      await expect(admin.page.getByText('Tick who was paid', { exact: true })).toBeVisible()
      await box.check()
      await expect(admin.page.getByLabel(`Amount paid to ${name} (₦)`)).toHaveValue('50000.00')
      await admin.page.getByLabel('Date paid').fill(`${month}-25`)
      await pill(admin.page, 'How was it paid?', 'Transfer')
      await admin.page.getByRole('button', { name: 'Save 1 salary entry' }).click()
      await expect(admin.page.getByText('Saved: 1 salary, total ₦50,000.00.')).toBeVisible()
      await expectNoSideScroll(admin.page)
    })
    await step('Ticking someone already paid asks first; No unticks, Yes records another', async () => {
      const box = admin.page.getByRole('checkbox', { name: new RegExp(name) })
      await expect(admin.page.getByText('Already paid ₦50,000.00', { exact: false })).toBeVisible()
      await box.check()
      await expect(admin.page.getByText(`${name} already has a salary for ${monthName(month)}`, { exact: false })).toBeVisible()
      await admin.page.getByRole('button', { name: 'No, untick' }).click()
      await expect(box).not.toBeChecked()
      await box.check()
      await admin.page.getByRole('button', { name: 'Yes, record another' }).click()
      await expect(box).toBeChecked()
      await admin.page.getByLabel(`Amount paid to ${name} (₦)`).fill('5000')
      await admin.page.getByLabel('Date paid').fill(`${month}-26`)
      await pill(admin.page, 'How was it paid?', 'Cash')
      await admin.page.getByRole('button', { name: 'Save 1 salary entry' }).click()
      await expect(admin.page.getByText('Saved: 1 salary, total ₦5,000.00.')).toBeVisible()
    })
  } finally {
    recordsDb.clean('1900', [name])
  }
})

test('a stale save keeps what was typed and names who changed it', async ({ admin, otherStaff }) => {
  const year = pastYear()
  const payee = unique('E2E Stale Depot')
  const note = unique('E2E stale fuel')
  try {
    await admin.as()
    await admin.goto('/records/entries/new')
    await recordExpense(admin.page, { date: `${year}-05-02`, amount: '1000', payee, note })
    await admin.page.getByRole('button', { name: 'Save entry' }).click()
    await expect(admin.page.getByRole('heading', { level: 1, name: note })).toBeVisible()
    const editUrl = `${admin.page.url()}/edit`
    await admin.page.goto(editUrl)
    await admin.page.getByLabel('Amount (₦)').fill('1200')
    await admin.page.getByLabel('Why are you changing it? (needed)').fill('Mine')
    await otherStaff.as(staffTwo)
    await otherStaff.page.goto(editUrl)
    await otherStaff.page.getByLabel('Amount (₦)').fill('1100')
    await otherStaff.page.getByLabel('Why are you changing it? (needed)').fill('Theirs')
    await otherStaff.page.getByRole('button', { name: 'Save changes' }).click()
    await expect(otherStaff.page.getByText('₦1,100.00').first()).toBeVisible()
    await admin.page.getByRole('button', { name: 'Save changes' }).click()
    await expect(admin.page.getByText(/^Changed by .+ at .+\. Reload to see it\.$/)).toBeVisible()
    await expect(admin.page.getByLabel('Amount (₦)')).toHaveValue('1200')
  } finally {
    recordsDb.clean(year, [payee])
  }
})

test('a report figure opens Entries with a Counted total equal to the figure, and the report downloads as CSV', async ({ admin }) => {
  const year = pastYear()
  const month = `${year}-06`
  const payee = unique('E2E Report Depot')
  try {
    await admin.as()
    await admin.goto('/records/entries/new')
    await recordExpense(admin.page, { date: `${month}-03`, amount: '2500', payee, note: unique('E2E fuel for the report') })
    await admin.page.getByRole('button', { name: 'Save entry' }).click()
    await expect(admin.page.getByText('Saved: ₦2,500.00', { exact: false })).toBeVisible()
    await admin.goto(`/records?month=${month}`)
    await expect(admin.page.getByText('Nothing recorded', { exact: false })).toHaveCount(0)
    await expect(admin.page.getByText('from orders').first()).toBeVisible()
    await expect(admin.page.getByText('Loss: ₦2,500.00').first()).toBeVisible()
    const download = admin.page.waitForEvent('download')
    await admin.page.getByRole('button', { name: 'Download CSV' }).click()
    expect((await download).suggestedFilename()).toBe(`report-${month}.csv`)
    await admin.page.getByRole('link', { name: 'Fuel', exact: true }).click()
    await expect(admin.page.getByRole('button', { name: new RegExp(`Expenses, ${monthName(month)}`) })).toBeVisible()
    await expect(admin.page.locator('.sm-totals > div', { has: admin.page.getByText('Counted', { exact: true }) }).getByText('₦2,500.00')).toBeVisible()
    await expect(admin.page.getByText('Show voided')).toHaveCount(0)
    await expectNoSideScroll(admin.page)
  } finally {
    recordsDb.clean(year, [payee])
  }
})

test('a loan with a repayment: the loan page tiles and the repayment form opened from the loan', async ({ admin }) => {
  const year = pastYear()
  const lender = unique('E2E Lender')
  try {
    await admin.as()
    await admin.goto('/records/loans/new')
    await admin.page.getByLabel('Lender').fill(lender)
    await admin.page.getByLabel('Date received').fill(`${year}-07-01`)
    await admin.page.getByLabel('Amount borrowed (₦)').fill('100000')
    await pill(admin.page, 'How was it received?', 'Transfer')
    await admin.page.getByRole('button', { name: 'Save loan' }).click()
    await expect(admin.page.getByRole('heading', { level: 1, name: `Loan from ${lender}` })).toBeVisible()
    await expect(admin.page.locator('.tile', { hasText: 'Still owed' }).getByText('₦100,000.00')).toBeVisible()
    await admin.page.getByRole('link', { name: '+ Record a repayment' }).click()
    await expect(admin.page.getByLabel('Loan', { exact: true })).toHaveValue(/.+/)
    await admin.page.getByLabel('Date paid').fill(`${year}-08-01`)
    await admin.page.getByLabel('Amount (₦)').fill('11000')
    await admin.page.getByRole('button', { name: 'Save entry' }).click()
    await expect(admin.page.getByText('Type the interest part. Type 0.00 if there is none.')).toBeVisible()
    await admin.page.getByLabel('Interest part (₦, needed)').fill('1000')
    await pill(admin.page, 'How was it paid?', 'Transfer')
    await admin.page.getByRole('button', { name: 'Save entry' }).click()
    await expect(admin.page.getByText('Saved: ₦11,000.00', { exact: false })).toBeVisible()
    await admin.page.getByRole('link', { name: 'Open the loan' }).click()
    await expect(admin.page.locator('.tile', { hasText: 'Still owed' }).getByText('₦90,000.00')).toBeVisible()
    await expect(admin.page.locator('.tile', { hasText: 'Interest paid' }).getByText('₦1,000.00')).toBeVisible()
    await expectNoSideScroll(admin.page)
  } finally {
    recordsDb.clean(year, [lender])
  }
})
