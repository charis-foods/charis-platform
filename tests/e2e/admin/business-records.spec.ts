import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import type { Locator, Page } from '@playwright/test'
import { staffTwo } from '../framework/data'
import { expect, test } from '../framework/fixtures'
import { expectNoSideScroll, isPhone } from '../framework/layout'
import { people } from '../framework/people'
import { pastYear, recordsDb } from '../framework/records'
import { step } from '../framework/step'

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
const unique = (words: string): string => `${words} ${randomUUID().slice(0, 8)}`
const monthName = (month: string): string => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(new Date(`${month}-01T00:00:00Z`))

const pill = async (page: Page, group: string, name: string): Promise<void> => { await page.getByRole('group', { name: group }).getByRole('button', { name, exact: true }).click() }
const openFilters = async (page: Page): Promise<void> => { if (isPhone(page)) await page.getByRole('button', { name: 'Filters', exact: true }).click() }
const monthBlock = (page: Page, month: string): Locator => page.locator('tbody.month-rows', { has: page.getByText(monthName(month), { exact: true }) })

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
      if (isPhone(admin.page)) await expect(admin.page.getByRole('combobox', { name: 'Business records', exact: true })).toBeVisible()
      else {
        await expect(admin.page.getByRole('navigation', { name: 'Admin', exact: true }).getByRole('link', { name: 'Business records' })).toBeVisible()
        await expect(admin.page.getByRole('navigation', { name: 'Business records' }).getByRole('link')).toHaveCount(7)
      }
      await admin.page.getByRole('button', { name: 'Save entry' }).click()
      await expect(admin.page.getByText('Pick what it is.')).toBeVisible()
      await expect(admin.page.getByLabel(/^Receipts/)).toHaveAttribute('accept', 'image/jpeg,image/png,application/pdf')
      await expect(admin.page.getByLabel(/^Receipts/)).not.toHaveAttribute('capture')
      await admin.page.getByRole('button', { name: 'Save entry' }).click()
      await expect(admin.page.getByText('Pick a date.')).toBeVisible()
      await recordExpense(admin.page, { date: `${year}-03-05`, amount: '15000', payee, note, file: true })
      await expectNoSideScroll(admin.page)
      await admin.page.getByRole('button', { name: 'Save entry' }).click()
      await expect(admin.page.getByRole('heading', { level: 1, name: note })).toBeVisible()
      await expect(admin.page.getByText(`Saved: ₦15,000.00, ${note}`, { exact: false })).toBeVisible()
      const download = admin.page.waitForEvent('download', { timeout: 3000 }).then(() => true, () => false)
      await admin.page.getByRole('button', { name: /^Receipt 1 \(PNG/ }).click()
      await expect(admin.page.getByRole('img', { name: /^Receipt 1 \(PNG/ })).toBeVisible()
      expect(await download).toBe(false)
      expect(recordsDb.entryAmount(note)).toBe('1500000 false')
    })
    await step('A receipt whose file has gone shows File missing and can be removed with a reason', async () => {
      recordsDb.dropFileObject(note)
      await admin.page.reload()
      await expect(admin.page.getByText('File missing', { exact: true })).toBeVisible()
      await admin.page.getByLabel('Why remove it? (needed)').fill('The photo was lost')
      await admin.confirm('Remove', 'Yes, remove it')
      await expect(admin.page.getByText('No receipts.')).toBeVisible()
      await expect(admin.page.getByText('Receipt removed', { exact: false })).toBeVisible()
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
      await openFilters(admin.page)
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
      await expect(admin.page.getByText('Amount: ₦15,000.00 to ₦16,000.00')).toBeVisible()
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
      const card = monthBlock(admin.page, month)
      await card.getByRole('button', { name: `Lock ${monthName(month)}`, exact: true }).click()
      await expect(card.getByRole('group', { name: 'Confirm: Lock' })).toBeFocused()
      expect(recordsDb.monthLocked(month)).toBe('none')
      await card.getByRole('button', { name: `Yes, lock ${monthName(month)}` }).click()
      await expect(card.getByText(`Saved. ${monthName(month)} is locked. Download the Months CSV and keep it with your records.`)).toBeVisible()
      await expect(card.getByText(/^Last locked by Test Staff, /)).toBeVisible()
      await expectNoSideScroll(admin.page)
      expect(recordsDb.monthLocked(month)).toBe('true')
      const monthsCsv = admin.page.waitForEvent('download')
      await admin.page.getByRole('button', { name: 'Download CSV' }).first().click()
      const monthRows = readFileSync(await (await monthsCsv).path(), 'utf8').split('\r\n')
      expect(monthRows.some((row) => row.startsWith(`"${month}","Locked","Test Staff"`))).toBe(true)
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
      const card = monthBlock(admin.page, month)
      await card.getByRole('button', { name: `Reopen ${monthName(month)}`, exact: true }).click()
      await card.getByRole('button', { name: 'Reopen', exact: true }).click()
      await expect(card.getByText('Say why. A reason is needed.')).toBeVisible()
      await card.getByLabel('Why reopen it? (needed)').fill('A late receipt')
      await card.getByRole('button', { name: 'Reopen', exact: true }).click()
      await card.getByRole('button', { name: `Yes, reopen ${monthName(month)}` }).click()
      await expect(card.getByText(`Saved. ${monthName(month)} is reopened.`, { exact: false })).toBeVisible()
      await expect(card.getByRole('button', { name: `Lock again ${monthName(month)}` })).toBeVisible()
      await card.getByRole('button', { name: `History for ${monthName(month)}` }).click()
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
      await expect(admin.page.locator('main').getByText(name, { exact: true }).first()).toBeVisible()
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
      await expect(admin.page.getByText('Already paid ₦50,000.00', { exact: false }).filter({ visible: true }).first()).toBeVisible()
      await box.click()
      await expect(admin.page.getByText(`${name} already has a salary for ${monthName(month)}`, { exact: false })).toBeVisible()
      await admin.page.getByRole('button', { name: 'No, untick' }).click()
      await expect(box).not.toBeChecked()
      await box.click()
      await admin.page.getByRole('button', { name: 'Yes, record another' }).click()
      await expect(box).toBeChecked()
      await admin.page.getByLabel(`Amount paid to ${name} (₦)`).fill('5000')
      await admin.page.getByLabel('Date paid').fill(`${month}-26`)
      await pill(admin.page, 'How was it paid?', 'Cash')
      await admin.page.getByRole('button', { name: 'Save 1 salary entry' }).click()
      await expect(admin.page.getByText('Saved: 1 salary, total ₦5,000.00.')).toBeVisible()
    })
    await step('The salary link filters Entries by salary month, and its chip can be removed', async () => {
      await admin.page.getByRole('link', { name: 'See them in Entries' }).click()
      await expect(admin.page.getByText('₦5,000.00').first()).toBeVisible()
      await admin.page.getByRole('button', { name: new RegExp(`^Salary month ${monthName(month)}`) }).click()
      await expect(admin.page).not.toHaveURL(/salary_month/)
      await expect(admin.page).not.toHaveURL(/kind=/)
      await openFilters(admin.page)
      await expect(admin.page.getByLabel('Month', { exact: true })).toBeVisible()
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
    await expectNoSideScroll(admin.page)
    const download = admin.page.waitForEvent('download')
    await admin.page.getByRole('button', { name: 'Download CSV' }).click()
    const file = await download
    expect(file.suggestedFilename()).toBe(`report-${month}.csv`)
    const csv = readFileSync(await file.path(), 'utf8').replace(/^\uFEFF/, '').split('\r\n')
    expect(csv[0]).toBe('"View","Line","Amount","Result"')
    expect(csv).toContain('"Profit","Delivery and logistics › Fuel",2500.00,""')
    expect(csv).toContain('"Profit","Result",-2500.00,"Loss"')
    await admin.page.getByRole('link', { name: 'Fuel', exact: true }).click()
    await expect(admin.page.getByRole('button', { name: new RegExp(`Expenses, ${monthName(month)}`) })).toBeVisible()
    await expect(admin.page.locator('.totals > div', { has: admin.page.getByText('Counted', { exact: true }) }).getByText('₦2,500.00')).toBeVisible()
    await expect(admin.page.getByText('Show voided')).toHaveCount(0)
    await expectNoSideScroll(admin.page)
    const entriesCsv = admin.page.waitForEvent('download')
    await admin.page.getByRole('button', { name: 'Download CSV' }).click()
    const rows = readFileSync(await (await entriesCsv).path(), 'utf8').replace(/^\uFEFF/, '').split('\r\n')
    expect(rows).toHaveLength(2)
    expect(rows[1]).toContain(',2500.00,')
    await admin.goto(`/records?month=${month}`)
    await admin.page.getByRole('radio', { name: 'Cash in and out' }).check()
    await expect(admin.page.getByText('More out than in: ₦2,500.00').first()).toBeVisible()
    await admin.goto('/records/reports')
    await admin.page.getByLabel('Year', { exact: true }).selectOption(year)
    const glance = admin.page.locator('section.work-panel', { has: admin.page.getByRole('heading', { name: 'Year at a glance' }) })
    await expect(glance.getByRole('link', { name: monthName(month) })).toBeVisible()
    const yearCsv = admin.page.waitForEvent('download')
    await glance.getByRole('button', { name: 'Download CSV' }).click()
    expect(readFileSync(await (await yearCsv).path(), 'utf8').split('\r\n')).toContain(`"${month}",0.00,2500.00,-2500.00,"Loss",-2500.00,"Open"`)
    await admin.page.getByLabel('From').fill(`${month}-01`)
    await admin.page.getByLabel('To').fill(`${month}-30`)
    await expect(admin.page.getByText('Delivery and logistics › Fuel')).toBeVisible()
    const categoryCsv = admin.page.waitForEvent('download')
    await admin.page.locator('section.work-panel', { has: admin.page.getByRole('heading', { name: 'Spending by category' }) }).getByRole('button', { name: 'Download CSV' }).click()
    expect(readFileSync(await (await categoryCsv).path(), 'utf8').split('\r\n')).toContain('"Delivery and logistics","Fuel",2500.00,"100.0"')
    for (const [path, header] of [[`/records/sales?kind=distributor&month=${month}`, '"Date","Kind","Order","From","Counted"'], [`/records/payouts?month=${month}`, '"Date","Distributor","Line","Counted"']] as const) {
      await admin.goto(path)
      const linesCsv = admin.page.waitForEvent('download')
      await admin.page.getByRole('button', { name: 'Download CSV' }).click()
      expect(readFileSync(await (await linesCsv).path(), 'utf8').replace(/^\uFEFF/, '').split('\r\n')).toEqual([header])
      await expectNoSideScroll(admin.page)
    }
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
    await admin.page.getByRole('button', { name: 'Save loan' }).dblclick()
    await expect(admin.page.getByRole('heading', { level: 1, name: `Loan from ${lender}` })).toBeVisible()
    expect(recordsDb.loans(lender)).toBe('1')
    await admin.page.getByLabel(/^Add files/).setInputFiles({ name: 'agreement.png', mimeType: 'image/png', buffer: png })
    await expect(admin.page.getByText('Uploaded', { exact: true })).toBeVisible()
    await admin.page.getByRole('button', { name: 'Add to this loan' }).click()
    await expect(admin.page.getByRole('button', { name: /^Receipt 1 \(PNG/ })).toBeVisible()
    await admin.page.getByLabel('Why remove it? (needed)').fill('Wrong page of the agreement')
    await admin.confirm('Remove', 'Yes, remove it')
    await expect(admin.page.getByText('No receipts.')).toBeVisible()
    await expect(admin.page.locator('.tile', { hasText: 'Still owed' }).getByText('₦100,000.00')).toBeVisible()
    await admin.page.getByRole('button', { name: 'Edit loan' }).click()
    await admin.page.getByLabel('Interest and terms').fill('3% a month')
    await admin.page.getByLabel('Why are you changing it? (needed)').fill('The terms came later')
    await admin.page.getByRole('button', { name: 'Save changes' }).click()
    await expect(admin.page.getByText('3% a month')).toBeVisible()
    await admin.page.getByLabel(/^Add files/).setInputFiles({ name: 'signed.png', mimeType: 'image/png', buffer: png })
    await expect(admin.page.getByText('Uploaded', { exact: true })).toBeVisible()
    await admin.page.getByRole('button', { name: 'Add to this loan' }).click()
    await expect(admin.page.getByRole('button', { name: /^Receipt 1 \(PNG/ })).toBeVisible()
    await expect(admin.page.getByText(/Reload to see it\.$/)).toHaveCount(0)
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
    await admin.goto('/records/loans')
    await expect(admin.page.getByRole('link', { name: lender })).toBeVisible()
    await expectNoSideScroll(admin.page)
    const loansCsv = admin.page.waitForEvent('download')
    await admin.page.getByRole('button', { name: 'Download CSV' }).click()
    const loanRows = readFileSync(await (await loansCsv).path(), 'utf8').split('\r\n')
    expect(loanRows).toContain(`"${lender}","${year}-07-01",100000.00,10000.00,1000.00,90000.00,"Being repaid"`)
  } finally {
    recordsDb.clean(year, [lender])
  }
})

test('categories and payees: add, rename, switch off and on, change kind, with system categories always on', async ({ admin }) => {
  const category = unique('E2E Gas')
  const renamed = `${category} cylinders`
  const payee = unique('E2E Gas Seller')
  try {
    await admin.as()
    await admin.goto('/records/settings')
    const group = admin.page.getByRole('rowgroup', { name: 'Premises', exact: true })
    const rowOf = (name: string): Locator => group.getByRole('row').filter({ has: admin.page.getByText(name, { exact: true }) })
    await expect(rowOf('Other').getByText('Always on')).toBeVisible()
    await expect(group.getByRole('button', { name: 'Switch off Other' })).toHaveCount(0)
    const add = async (name: string): Promise<void> => {
      await admin.page.getByLabel('Group', { exact: true }).selectOption({ label: 'Premises' })
      await admin.page.getByLabel('Category name').fill(name)
      await admin.page.getByRole('button', { name: 'Add category', exact: true }).click()
    }
    await add(category)
    await expect(rowOf(category)).toBeVisible()
    await add(category)
    await expect(admin.page.getByText(`"${category}" is already there.`)).toBeVisible()
    await group.getByRole('button', { name: `Rename ${category}` }).click()
    await group.getByLabel(`New name for ${category}`).fill(renamed)
    await group.getByRole('button', { name: 'Save name' }).click()
    await group.getByRole('button', { name: `Switch off ${renamed}` }).click()
    await expect(rowOf(renamed).getByText('Switched off')).toBeVisible()
    await group.getByRole('button', { name: `Switch on ${renamed}` }).click()
    await expect(rowOf(renamed).getByText('On', { exact: true })).toBeVisible()
    await group.getByRole('button', { name: `History for ${renamed}` }).click()
    await expect(group.getByText(`Name: ${category} to ${renamed}`)).toBeVisible()
    let dropped = false
    await admin.page.route('**/rest/v1/rpc/br_save_category', async (route) => {
      if (dropped) { await route.continue(); return }
      dropped = true
      await route.abort()
    })
    await add(renamed)
    await admin.page.getByRole('button', { name: 'Send it again' }).click()
    await expect(admin.page.getByText(`"${renamed}" is already there.`)).toBeVisible()
    await expect(admin.page.getByLabel('Category name')).toHaveValue(renamed)
    await admin.page.unroute('**/rest/v1/rpc/br_save_category')
    await expectNoSideScroll(admin.page)
    await admin.page.getByRole('radio', { name: 'Payees', exact: true }).check()
    await admin.page.getByLabel('Payee name').fill(payee)
    await admin.page.getByRole('button', { name: 'Add payee', exact: true }).click()
    await expect(admin.page.getByText(payee, { exact: true })).toBeVisible()
    await admin.page.getByRole('button', { name: `Edit ${payee}` }).click()
    await admin.page.getByLabel(`Kind of ${payee}`).selectOption('lender')
    await admin.page.getByRole('button', { name: 'Save payee', exact: true }).click()
    await expect(admin.page.getByRole('row').filter({ has: admin.page.getByText(payee, { exact: true }) })).toContainText('Lender')
    await expectNoSideScroll(admin.page)
  } finally {
    recordsDb.clean('1900', [category, renamed, payee])
  }
})

test('a reply lost after the save shows Send it again, which records once, and the next entry gets a new key', async ({ admin }) => {
  const year = pastYear()
  const note = unique('E2E lost reply')
  const next = unique('E2E after the lost reply')
  try {
    await admin.as()
    await admin.goto('/records/entries/new')
    await pill(admin.page, 'What is it?', 'Owner money in')
    await admin.page.getByLabel('Date paid').fill(`${year}-09-01`)
    await admin.page.getByLabel('Amount (₦)').fill('700')
    await pill(admin.page, 'How was it paid?', 'Cash')
    await admin.page.getByLabel('Note', { exact: true }).fill(note)
    let dropped = false
    await admin.page.route('**/rest/v1/rpc/br_record_entry', async (route) => {
      if (dropped) { await route.continue(); return }
      dropped = true
      await route.fetch()
      await route.abort()
    })
    await admin.page.getByRole('button', { name: 'Save entry' }).click()
    await expect(admin.page.getByText('We didn\'t hear back about this one. Send it again to check.')).toBeVisible()
    expect(recordsDb.entries(note)).toBe('1')
    await admin.page.reload()
    await expect(admin.page.getByText('We didn\'t hear back about this one. Send it again to check.')).toBeVisible()
    await admin.page.getByRole('button', { name: 'Send it again' }).click()
    await expect(admin.page.getByRole('heading', { level: 1, name: note })).toBeVisible()
    expect(recordsDb.entries(note)).toBe('1')
    await admin.goto('/records/entries/new')
    await pill(admin.page, 'What is it?', 'Owner money in')
    await admin.page.getByLabel('Date paid').fill(`${year}-09-02`)
    await admin.page.getByLabel('Amount (₦)').fill('800')
    await pill(admin.page, 'How was it paid?', 'Cash')
    await admin.page.getByLabel('Note', { exact: true }).fill(next)
    await admin.page.getByRole('button', { name: 'Save entry' }).dblclick()
    await expect(admin.page.getByRole('heading', { level: 1, name: next })).toBeVisible()
    expect(recordsDb.entries(next)).toBe('1')
  } finally {
    recordsDb.clean(year)
  }
})

test('a signed-out visitor and a distributor cannot open Business records', async ({ page }) => {
  const sections = ['/records', '/records/entries', '/records/entries/new', '/records/salaries', '/records/loans', '/records/loans/new', '/records/reports', '/records/months', '/records/settings', '/records/sales?kind=distributor', '/records/payouts']
  for (const path of sections) {
    await page.goto(path)
    await expect(page.getByLabel('Email')).toBeVisible()
    await expect(page.getByText('Monthly report')).toHaveCount(0)
  }
  const who = await people.distributor()
  await page.getByLabel('Email').fill(who.email)
  await page.getByLabel('Password').fill(who.password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
  for (const path of sections) {
    await page.goto(path)
    await expect(page.getByLabel('Email')).toBeVisible()
    await expect(page.getByText('Monthly report')).toHaveCount(0)
  }
})

test('Reports and Months fit a phone', async ({ admin }) => {
  await admin.as()
  for (const path of ['/records/reports', '/records/months', '/records/entries']) {
    await admin.goto(path)
    await expect(admin.page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(admin.page.getByRole('status').filter({ hasText: 'Loading' })).toHaveCount(0)
    await expectNoSideScroll(admin.page)
  }
})

test('Entries lists 25 rows, then Show more, and its CSV holds every matching row', async ({ admin }) => {
  const year = pastYear()
  const month = `${year}-11`
  const note = unique('E2E seeded top-up')
  try {
    recordsDb.seedOwnerMoney(month, 26, note)
    await admin.as()
    await admin.goto(`/records/entries?month=${month}`)
    await expect(admin.page.locator('.totals > div', { has: admin.page.getByText('In', { exact: true }) }).getByText('₦26.00')).toBeVisible()
    await expect(admin.page.getByRole('link', { name: new RegExp(`^${note}`) })).toHaveCount(25)
    await admin.page.getByRole('button', { name: 'Show more' }).click()
    await expect(admin.page.getByRole('link', { name: new RegExp(`^${note}`) })).toHaveCount(26)
    const csv = admin.page.waitForEvent('download')
    await admin.page.getByRole('button', { name: 'Download CSV' }).click()
    const rows = readFileSync(await (await csv).path(), 'utf8').split('\r\n')
    expect(rows).toHaveLength(27)
    expect(rows.filter((r) => r.includes(',1.00,'))).toHaveLength(26)
    await expectNoSideScroll(admin.page)
  } finally {
    recordsDb.clean(year)
  }
})

test('a loan received in a locked month: Edit and Void are off, a repayment in an open month saves, one in the locked month is stopped', async ({ admin }) => {
  const year = pastYear()
  const lender = unique('E2E Locked Lender')
  try {
    await admin.as()
    await admin.goto('/records/loans/new')
    await admin.page.getByLabel('Lender').fill(lender)
    await admin.page.getByLabel('Date received').fill(`${year}-02-01`)
    await admin.page.getByLabel('Amount borrowed (₦)').fill('5000')
    await pill(admin.page, 'How was it received?', 'Cash')
    await admin.page.getByRole('button', { name: 'Save loan' }).click()
    await expect(admin.page.getByRole('heading', { level: 1, name: `Loan from ${lender}` })).toBeVisible()
    const loanUrl = admin.page.url()
    await admin.goto('/records/months')
    const card = monthBlock(admin.page, `${year}-02`)
    await card.getByRole('button', { name: `Lock ${monthName(`${year}-02`)}`, exact: true }).click()
    await card.getByRole('button', { name: `Yes, lock ${monthName(`${year}-02`)}` }).click()
    await expect(card.getByText('is locked.', { exact: false }).first()).toBeVisible()
    await admin.page.goto(loanUrl)
    await expect(admin.page.getByText(`${monthName(`${year}-02`)} is locked. Reopen it on Months to change this loan or its receipts.`)).toBeVisible()
    await expect(admin.page.getByRole('button', { name: 'Edit loan' })).toBeDisabled()
    await expect(admin.page.getByText('Repayments dated in an open month can still be recorded.')).toBeVisible()
    await admin.page.getByRole('link', { name: '+ Record a repayment' }).click()
    await admin.page.getByLabel('Date paid').fill(`${year}-02-20`)
    await expect(admin.page.getByText(`${monthName(`${year}-02`)} is locked. Reopen it on Months to record anything dated in it.`)).toBeVisible()
    await expect(admin.page.getByRole('button', { name: 'Save entry' })).toBeDisabled()
    await admin.page.getByLabel('Date paid').fill(`${year}-03-02`)
    await admin.page.getByLabel('Amount (₦)').fill('1000')
    await admin.page.getByLabel('Interest part (₦, needed)').fill('0')
    await pill(admin.page, 'How was it paid?', 'Cash')
    await admin.page.getByRole('button', { name: 'Save entry' }).click()
    await expect(admin.page.getByText('Saved: ₦1,000.00', { exact: false })).toBeVisible()
  } finally {
    recordsDb.clean(year, [lender])
  }
})

test('a salary whose salary month is locked says so, and Save salaries clicked twice records once', async ({ admin }) => {
  const year = pastYear()
  const name = unique('E2E Driver')
  const month = `${year}-03`
  try {
    await admin.as()
    await admin.goto('/records/salaries')
    await admin.page.getByRole('button', { name: '+ Add a person' }).click()
    await admin.page.getByLabel('Name').fill(name)
    await admin.page.getByLabel('Usual monthly pay (₦)').fill('30000')
    await admin.page.getByLabel('Started (month)').selectOption(`${year}-01`)
    await admin.page.getByRole('button', { name: 'Add to the pay list' }).click()
    await expect(admin.page.locator('main').getByText(name, { exact: true }).first()).toBeVisible()
    await admin.page.getByLabel('Salary month').selectOption(month)
    await admin.page.getByRole('checkbox', { name: new RegExp(name) }).check()
    await admin.page.getByLabel('Date paid').fill(`${year}-04-02`)
    await pill(admin.page, 'How was it paid?', 'Transfer')
    await admin.page.getByRole('button', { name: 'Save 1 salary entry' }).dblclick()
    await expect(admin.page.getByText('Saved: 1 salary, total ₦30,000.00.')).toBeVisible()
    expect(recordsDb.staffEntries(name)).toBe('1')
    await admin.goto('/records/months')
    const card = monthBlock(admin.page, month)
    await card.getByRole('button', { name: `Lock ${monthName(month)}`, exact: true }).click()
    await card.getByRole('button', { name: `Yes, lock ${monthName(month)}` }).click()
    await expect(card.getByText('is locked.', { exact: false }).first()).toBeVisible()
    await admin.goto(`/records/entries?kind=salary&salary_month=${month}`)
    await admin.page.getByRole('link', { name: `Salary, ${monthName(month)}` }).click()
    await expect(admin.page.getByText(`${monthName(month)} is locked. Reopen it on Months to change this entry or its receipts.`)).toBeVisible()
    await expect(admin.page.getByRole('button', { name: 'Edit' })).toBeDisabled()
  } finally {
    recordsDb.clean(year, [name])
  }
})

test.describe('in a browser far from Lagos', () => {
  test.use({ timezoneId: 'Pacific/Kiritimati' })
  test('the date fields stop at today in Lagos', async ({ admin }) => {
    await admin.as()
    await admin.goto('/records/entries/new')
    const lagos = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
    await expect(admin.page.getByLabel('Date paid')).toHaveAttribute('max', lagos)
  })
})
