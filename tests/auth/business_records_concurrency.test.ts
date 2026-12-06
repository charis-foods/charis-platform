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
const month = (): string => `${String(randomInt(1990, 2020))}-${String(randomInt(1, 13)).padStart(2, '0')}`
const fuel = (): string => sql(`select c.id from public.br_categories c join public.br_category_groups g on g.id = c.group_id where g.name = 'Delivery and logistics' and c.name = 'Fuel'`)
const spend = (who: TestUser, day: string, amount = 1000, key = randomUUID()): string =>
  as(who.id, `select public.br_record_entry('${key}', 'expense', '${day}', ${String(amount)}, '${fuel()}', null, null, 'cash') ->> 'result'`)
const lock = (who: TestUser, m: string): string => as(who.id, `select public.br_lock_month('${randomUUID()}', '${m}-01', 0) ->> 'result'`)
const entries = (key: string): string => sql(`select count(*) from public.br_entries where request_key = '${key}'`)

test('the same request key sent twice at once records one entry and both calls get the same result', async () => {
  const who = await staff()
  const key = randomUUID()
  const day = `${month()}-10`
  const [a, b] = await race(spend(who, day, 1000, key), spend(who, day, 1000, key))
  expect(a).toMatch(/^done$/m)
  expect(b).toMatch(/^done$/m)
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
  const second = `${first.slice(0, 5)}${first.slice(5) === '12' ? '11' : String(Number(first.slice(5)) + 1).padStart(2, '0')}`
  const [lowMonth, highMonth] = [first, second].sort()
  const [k1, k2] = [randomUUID(), randomUUID()]
  sql(`begin; ${spend(who, `${lowMonth ?? first}-05`, 1000, k1)} commit;`)
  sql(`begin; ${spend(who, `${highMonth ?? second}-05`, 2000, k2)} commit;`)
  const id = (k: string): string => sql(`select id from public.br_entries where request_key = '${k}'`)
  const move = (k: string, day: string, amount: number): string =>
    as(who.id, `select public.br_edit_entry('${randomUUID()}', '${id(k)}', 1, '${day}', ${String(amount)}, '${fuel()}', null, null, 'cash', null, null, null, 'Wrong month') ->> 'result'`)
  const results = await Promise.all([sqlLater(`begin; ${move(k1, `${highMonth ?? second}-06`, 1000)} commit;`), sqlLater(`begin; ${move(k2, `${lowMonth ?? first}-06`, 2000)} commit;`)])
  expect(results[0]).toMatch(/^done$/m)
  expect(results[1]).toMatch(/^done$/m)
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
