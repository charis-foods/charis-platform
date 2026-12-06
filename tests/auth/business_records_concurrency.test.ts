import { randomInt, randomUUID } from 'node:crypto'
import { expect, onTestFinished, test } from 'vitest'
import { createUser, makeStaff, newEmail, removeEverythingFor, sql, sqlLater, staffSignIn, type TestUser } from './local'

const staff = async (): Promise<TestUser> => {
  const email = newEmail()
  onTestFinished(() => { removeEverythingFor(email) })
  const user = await createUser(email)
  makeStaff(user)
  await staffSignIn(user)
  onTestFinished(() => { forget(user.id) })
  return user
}
const forget = (id: string): void => {
  sql(`begin;
    set local session_replication_role = replica;
    delete from public.br_files where added_by = '${id}';
    delete from public.br_entry_versions where by = '${id}';
    delete from public.br_change_history where by = '${id}';
    delete from public.br_entries where created_by = '${id}';
    delete from public.br_loans where created_by = '${id}';
    delete from public.br_months where month in (select e.month from public.br_month_events e where e.by = '${id}');
    delete from public.br_month_events where by = '${id}';
    delete from public.br_requests where created_by = '${id}';
    commit;`)
}
const as = (id: string, statement: string): string => {
  const session = sql(`select id from auth.sessions where user_id = '${id}' order by created_at desc limit 1`)
  return `select set_config('request.jwt.claims', '${JSON.stringify({ sub: id, session_id: session, role: 'authenticated', aal: 'aal2' })}', true) is null as skip; ${statement};`
}
const until = async (marker: string, where: string): Promise<boolean> => {
  for (const end = Date.now() + 15_000; Date.now() < end; ) {
    if (sql(`select count(*) from pg_stat_activity where application_name = '${marker}' and ${where}`) === '1') return true
    await new Promise((resolve) => setTimeout(resolve, 40))
  }
  return false
}
const race = async (first: string, second: string): Promise<readonly [string, string]> => {
  const [a, b] = [`a-${randomUUID()}`, `b-${randomUUID()}`]
  const holder = sqlLater(`set application_name = '${a}'; begin; ${first} select pg_sleep(3); commit;`)
  expect(await until(a, `wait_event = 'PgSleep'`)).toBe(true)
  const waiter = sqlLater(`set application_name = '${b}'; begin; ${second} commit;`)
  expect(await until(b, `wait_event_type = 'Lock'`)).toBe(true)
  return [await holder, await waiter]
}
const month = (): string => `${String(randomInt(2000, 2026))}-${String(randomInt(1, 13)).padStart(2, '0')}`
const fuel = (): string => sql(`select c.id from public.br_categories c join public.br_category_groups g on g.id = c.group_id where g.name = 'Delivery and logistics' and c.name = 'Fuel'`)
const spend = (who: TestUser, day: string, amount = 1000, key = randomUUID()): string =>
  as(who.id, `select public.br_record_entry('${key}', 'expense', '${day}', ${String(amount)}, '${fuel()}', null, null, 'cash') ->> 'result'`)
const lock = (who: TestUser, m: string): string => as(who.id, `select public.br_lock_month('${randomUUID()}', '${m}-01', 0) ->> 'result'`)
const entries = (key: string): string => sql(`select count(*) from public.br_entries where request_key = '${key}'`)

test('the same request key sent twice at once records one entry and both calls get the same record', async () => {
  const who = await staff()
  const key = randomUUID()
  const day = `${month()}-10`
  const call = as(who.id, `select public.br_record_entry('${key}', 'expense', '${day}', 1000, '${fuel()}', null, null, 'cash') ->> 'record_id'`)
  const [a, b] = await race(call, call)
  const id = sql(`select id from public.br_entries where request_key = '${key}'`)
  expect(a).toMatch(new RegExp(`^${id}$`, 'm'))
  expect(b).toMatch(new RegExp(`^${id}$`, 'm'))
  expect(entries(key)).toBe('1')
})

test('a lock racing a new entry in that month: the entry commits first, then the lock', async () => {
  const who = await staff()
  const m = month()
  const key = randomUUID()
  const [a, b] = await race(spend(who, `${m}-15`, 1000, key), lock(who, m))
  expect(a).toMatch(/^done$/m)
  expect(b).toMatch(/^done$/m)
  expect(entries(key)).toBe('1')
})

test('a lock racing a new entry in that month: when the lock commits first, the entry is refused', async () => {
  const who = await staff()
  const m = month()
  const key = randomUUID()
  const [a, b] = await race(lock(who, m), spend(who, `${m}-15`, 1000, key))
  expect(a).toMatch(/^done$/m)
  expect(b).toMatch(/^month_locked$/m)
  expect(entries(key)).toBe('0')
})

test('two repayments on one loan sized so only one fits: one saves, the other is refused', async () => {
  const who = await staff()
  const m = month()
  const loanKey = randomUUID()
  sql(`begin; ${as(who.id, `select public.br_record_loan('${loanKey}', null, 'Lender ${loanKey}', '${m}-01', 100000, 'transfer')`)} commit;`)
  const loan = sql(`select record_id from public.br_requests where key = '${loanKey}'`)
  const repay = (): string => as(who.id, `select public.br_record_entry('${randomUUID()}', 'loan_repayment', '${m}-20', 80000, null, null, null, 'transfer', null, null, '${loan}', 0) ->> 'result'`)
  const [a, b] = await race(repay(), repay())
  expect(a).toMatch(/^done$/m)
  expect(b).toMatch(/^loan_below_zero$/m)
  expect(sql(`select count(*) from public.br_entries where loan_id = '${loan}' and kind = 'loan_repayment'`)).toBe('1')
  sql(`begin; set local session_replication_role = replica; delete from public.br_payees where name = 'Lender ${loanKey}'; commit;`)
})

test('a loan voided while a repayment on it saves: one wins, never both', async () => {
  const who = await staff()
  const m = month()
  const loanKey = randomUUID()
  sql(`begin; ${as(who.id, `select public.br_record_loan('${loanKey}', null, 'Lender ${loanKey}', '${m}-01', 100000, 'transfer')`)} commit;`)
  const loan = sql(`select record_id from public.br_requests where key = '${loanKey}'`)
  const [a, b] = await race(as(who.id, `select public.br_void_loan('${randomUUID()}', '${loan}', 1, 'Never taken') ->> 'result'`),
    as(who.id, `select public.br_record_entry('${randomUUID()}', 'loan_repayment', '${m}-20', 1000, null, null, null, 'transfer', null, null, '${loan}', 0) ->> 'result'`))
  expect(a).toMatch(/^done$/m)
  expect(b).toMatch(/^loan_voided$/m)
  expect(sql(`select count(*) from public.br_entries where loan_id = '${loan}' and kind = 'loan_repayment'`)).toBe('0')
  sql(`begin; set local session_replication_role = replica; delete from public.br_payees where name = 'Lender ${loanKey}'; commit;`)
})

test('two edits moving entries in opposite directions between two months both finish without a deadlock', async () => {
  const who = await staff()
  const first = month()
  const year = Number(first.slice(0, 4))
  const [low, high] = [`${String(year)}-03`, `${String(year)}-04`]
  const [k1, k2] = [randomUUID(), randomUUID()]
  sql(`begin; ${spend(who, `${low}-05`, 1000, k1)} commit;`)
  sql(`begin; ${spend(who, `${high}-05`, 2000, k2)} commit;`)
  const id = (k: string): string => sql(`select id from public.br_entries where request_key = '${k}'`)
  const move = (k: string, day: string, amount: number): string =>
    as(who.id, `select public.br_edit_entry('${randomUUID()}', '${id(k)}', 1, '${day}', ${String(amount)}, '${fuel()}', null, null, 'cash', null, null, null, 'Wrong month') ->> 'result'`)
  const [a, b] = await race(move(k1, `${high}-06`, 1000), move(k2, `${low}-06`, 2000))
  expect(a).toMatch(/^done$/m)
  expect(b).toMatch(/^done$/m)
})

test('an admin removed while their write runs: the write that started first commits, and no write commits after the removal', async () => {
  const [who, other] = [await staff(), await staff()]
  const m = month()
  const key = randomUUID()
  const [a, b] = await race(spend(who, `${m}-15`, 1000, key), as(other.id, `select public.remove_admin('${who.id}', 'Left the business') ->> 'result'`))
  expect(a).toMatch(/^done$/m)
  expect(b).toMatch(/^done$/m)
  expect(await sqlLater(`begin; ${spend(who, `${m}-16`)} commit;`)).toContain('not_allowed')
  sql(`delete from public.admins where user_id = '${who.id}'`)
})

const staffMember = (who: TestUser, name: string, started: string): string => {
  sql(`begin; ${as(who.id, `select public.br_save_staff('${randomUUID()}', null, '${name}', null, 100000, '${started}', null, null)`)} commit;`)
  onTestFinished(() => { sql(`begin; set local session_replication_role = replica; delete from public.br_staff where payee_id in (select id from public.br_payees where name = '${name}'); delete from public.br_payees where name = '${name}'; commit;`) })
  return sql(`select s.id from public.br_staff s join public.br_payees p on p.id = s.payee_id where p.name = '${name}'`)
}
const salary = (who: TestUser, person: string, m: string, paid: string): string =>
  as(who.id, `select public.br_record_salaries('${randomUUID()}', '${m}-01', '${paid}', 'cash', '[{"staff_id": "${person}", "amount_kobo": 100000}]') ->> 'result'`)

test('two salary saves for one person and month: one saves, the other must ask "Record another?"', async () => {
  const who = await staff()
  const m = month()
  const person = staffMember(who, `Person ${randomUUID()}`, `${m.slice(0, 4)}-01-01`)
  const [a, b] = await race(salary(who, person, m, `${m}-25`), salary(who, person, m, `${m}-26`))
  expect(a).toMatch(/^done$/m)
  expect(b).toMatch(/^already_paid$/m)
  expect(sql(`select count(*) from public.br_entries where staff_id = '${person}' and salary_month = '${m}-01'`)).toBe('1')
})

test('a lock racing a salary for that month: the salary commits first, or it is refused, never after the lock', async () => {
  const who = await staff()
  const m = month()
  const person = staffMember(who, `Person ${randomUUID()}`, `${m.slice(0, 4)}-01-01`)
  const [a, b] = await race(lock(who, m), salary(who, person, m, `${m}-25`))
  expect(a).toMatch(/^done$/m)
  expect(b).toMatch(/^month_locked$/m)
  expect(sql(`select count(*) from public.br_entries where staff_id = '${person}'`)).toBe('0')
})

test('a lock racing an edit that moves an entry into the month: the edit is refused once the lock commits', async () => {
  const who = await staff()
  const m = month()
  const year = m.slice(0, 4)
  const target = `${year}-${m.slice(5) === '01' ? '02' : '01'}`
  const key = randomUUID()
  sql(`begin; ${spend(who, `${m}-05`, 1000, key)} commit;`)
  const entry = sql(`select id from public.br_entries where request_key = '${key}'`)
  const [a, b] = await race(lock(who, target),
    as(who.id, `select public.br_edit_entry('${randomUUID()}', '${entry}', 1, '${target}-05', 1000, '${fuel()}', null, null, 'cash', null, null, null, 'Wrong month') ->> 'result'`))
  expect(a).toMatch(/^done$/m)
  expect(b).toMatch(/^month_locked$/m)
  expect(sql(`select to_char(paid_on, 'YYYY-MM') from public.br_entries where id = '${entry}'`)).toBe(m)
})

test('a lock racing a reopen of the same month: one wins, the other is stale', async () => {
  const who = await staff()
  const m = month()
  sql(`begin; ${lock(who, m)} commit;`)
  const [a, b] = await race(as(who.id, `select public.br_reopen_month('${randomUUID()}', '${m}-01', 1, 'Late receipt') ->> 'result'`), as(who.id, `select public.br_lock_month('${randomUUID()}', '${m}-01', 1) ->> 'result'`))
  expect(a).toMatch(/^done$/m)
  expect(b).toMatch(/^stale$/m)
})

test('two edits of one entry: the second is stale', async () => {
  const who = await staff()
  const m = month()
  const key = randomUUID()
  sql(`begin; ${spend(who, `${m}-05`, 1000, key)} commit;`)
  const entry = sql(`select id from public.br_entries where request_key = '${key}'`)
  const edit = (amount: number): string => as(who.id, `select public.br_edit_entry('${randomUUID()}', '${entry}', 1, '${m}-05', ${String(amount)}, '${fuel()}', null, null, 'cash', null, null, null, 'Typed wrong') ->> 'result'`)
  const [a, b] = await race(edit(1100), edit(1200))
  expect(a).toMatch(/^done$/m)
  expect(b).toMatch(/^stale$/m)
  expect(sql(`select amount_kobo from public.br_entries where id = '${entry}'`)).toBe('1100')
})

test('narrowing a person\'s dates racing a salary for the month being dropped: one wins, never both', async () => {
  const who = await staff()
  const m = `${month().slice(0, 4)}-${String(randomInt(2, 13)).padStart(2, '0')}`
  const name = `Person ${randomUUID()}`
  const person = staffMember(who, name, `${m.slice(0, 4)}-01-01`)
  const [a, b] = await race(salary(who, person, m, `${m}-25`),
    as(who.id, `select public.br_save_staff('${randomUUID()}', '${person}', '${name}', null, 100000, '${m.slice(0, 4)}-01-01', '${m.slice(0, 4)}-01-01', 1) ->> 'result'`))
  expect(a).toMatch(/^done$/m)
  expect(b).toMatch(/^invalid$/m)
})

test('a loan edited down to the principal repaid while a repayment saves: one wins, the loan never owes below zero', async () => {
  const who = await staff()
  const m = month()
  const loanKey = randomUUID()
  sql(`begin; ${as(who.id, `select public.br_record_loan('${loanKey}', null, 'Lender ${loanKey}', '${m}-01', 100000, 'transfer')`)} commit;`)
  onTestFinished(() => { sql(`begin; set local session_replication_role = replica; delete from public.br_payees where name = 'Lender ${loanKey}'; commit;`) })
  const loan = sql(`select record_id from public.br_requests where key = '${loanKey}'`)
  sql(`begin; ${as(who.id, `select public.br_record_entry('${randomUUID()}', 'loan_repayment', '${m}-10', 40000, null, null, null, 'transfer', null, null, '${loan}', 0)`)} commit;`)
  const [a, b] = await race(as(who.id, `select public.br_record_entry('${randomUUID()}', 'loan_repayment', '${m}-20', 30000, null, null, null, 'transfer', null, null, '${loan}', 0) ->> 'result'`),
    as(who.id, `select public.br_edit_loan('${randomUUID()}', '${loan}', 1, null, 'Lender ${loanKey}', '${m}-01', 40000, 'transfer', null, 'Smaller loan') ->> 'result'`))
  expect(a).toMatch(/^done$/m)
  expect(b).toMatch(/^below_repaid$/m)
  expect(Number(sql(`select private.br_owed('${loan}')`))).toBeGreaterThanOrEqual(0)
})

test('a lock racing a void of an entry in that month: the void is refused once the lock commits', async () => {
  const who = await staff()
  const m = month()
  const key = randomUUID()
  sql(`begin; ${spend(who, `${m}-05`, 1000, key)} commit;`)
  const entry = sql(`select id from public.br_entries where request_key = '${key}'`)
  const [a, b] = await race(lock(who, m), as(who.id, `select public.br_void_entry('${randomUUID()}', '${entry}', 1, 'Wrong') ->> 'result'`))
  expect(a).toMatch(/^done$/m)
  expect(b).toMatch(/^month_locked$/m)
  expect(sql(`select voided_at is null from public.br_entries where id = '${entry}'`)).toBe('t')
})

test('a lock racing a receipt added to an entry in that month: the receipt is refused once the lock commits', async () => {
  const who = await staff()
  const m = month()
  const key = randomUUID()
  sql(`begin; ${spend(who, `${m}-05`, 1000, key)} commit;`)
  const entry = sql(`select id from public.br_entries where request_key = '${key}'`)
  const fileKey = randomUUID()
  const name = `${who.id}/${fileKey}/${randomUUID()}`
  sql(`insert into storage.objects (bucket_id, name, metadata) values ('records', '${name}', '{"size": 1000, "mimetype": "image/png"}')`)
  onTestFinished(() => { sql(`begin; set local storage.allow_delete_query = 'true'; delete from storage.objects where bucket_id = 'records' and name = '${name}'; commit;`) })
  const [a, b] = await race(lock(who, m), as(who.id, `select public.br_add_files('${fileKey}', '${entry}', null, 1, array['${name}']) ->> 'result'`))
  expect(a).toMatch(/^done$/m)
  expect(b).toMatch(/^month_locked$/m)
  expect(sql(`select count(*) from public.br_files where entry_id = '${entry}'`)).toBe('0')
})

const nextMonth = (m: string): string => {
  const [y, n] = [Number(m.slice(0, 4)), Number(m.slice(5))]
  return n === 12 ? `${String(y + 1)}-01` : `${String(y)}-${String(n + 1).padStart(2, '0')}`
}

for (const locked of ['salary month', 'paid month'] as const) {
  test(`a lock on the ${locked} racing a salary paid the month after its salary month: refused, never after the lock`, async () => {
    const who = await staff()
    const m = month()
    const paidIn = nextMonth(m)
    const person = staffMember(who, `Person ${randomUUID()}`, `${m.slice(0, 4)}-01-01`)
    const [a, b] = await race(lock(who, locked === 'salary month' ? m : paidIn), salary(who, person, m, `${paidIn}-05`))
    expect(a).toMatch(/^done$/m)
    expect(b).toMatch(/^month_locked$/m)
    expect(sql(`select count(*) from public.br_entries where staff_id = '${person}'`)).toBe('0')
  })
}

test('an admin removed before their write: the write waits for the removal and is then refused, and nothing is saved', async () => {
  const [who, other] = [await staff(), await staff()]
  const m = month()
  const key = randomUUID()
  const [a, b] = await race(as(other.id, `select public.remove_admin('${who.id}', 'Left the business') ->> 'result'`), spend(who, `${m}-15`, 1000, key))
  expect(a).toMatch(/^done$/m)
  expect(b).toContain('not_allowed')
  expect(entries(key)).toBe('0')
  sql(`delete from public.admins where user_id = '${who.id}'`)
})
