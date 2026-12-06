import { randomUUID } from 'node:crypto'
import { expect, onTestFinished, test } from 'vitest'
import { createUser, makeStaff, newEmail, removeEverythingFor, sql, sqlLater, staffSignIn, type TestUser } from './local'

const remember = (email: string): void => { onTestFinished(() => { removeEverythingFor(email) }) }

const staff = async (): Promise<TestUser> => {
  const email = newEmail()
  remember(email)
  const user = await createUser(email)
  makeStaff(user)
  await staffSignIn(user)
  return user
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

const forget = (ids: readonly string[], restore = ''): void => {
  onTestFinished(() => {
    const list = ids.map((id) => `'${id}'`).join(', ')
    sql(`begin;
      set local charis.personal_data_removal = 'on';
      delete from public.website_answer_events where answer_id in (${list});
      delete from public.website_answers where id in (${list});
      ${restore}
      commit;`)
  })
}
const fields = (question: string, topic: string, order: number | null): string =>
  `jsonb_build_object('question', '${question}', 'answer', 'A test answer.', 'topic', '${topic}', 'suggested_order', ${order === null ? 'null' : String(order)}, 'active', true, 'other_ways', '[]'::jsonb, 'buttons', '[]'::jsonb)`
const save = (by: TestUser, id: string, question: string, topic = 'other', order: number | null = null): string =>
  as(by.id, `select public.save_website_answer('${id}', ${fields(question, topic, order)}, null, null)::text`)

const seed = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

test('two new answers given the same free suggested order: one is saved, the other is told the number is taken', async () => {
  const [one, two] = [await staff(), await staff()]
  const [a, b] = [randomUUID(), randomUUID()]
  sql(`update public.website_answers set suggested_order = null where id in ('${seed(9)}', '${seed(11)}')`)
  forget([a, b], `update public.website_answers set suggested_order = 5 where id = '${seed(9)}'; update public.website_answers set suggested_order = 6 where id = '${seed(11)}';`)
  const [first, second] = await race(save(one, a, `Race order ${a.slice(0, 8)}`, 'other', 6), save(two, b, `Race order ${b.slice(0, 8)}`, 'other', 6))
  expect(first).toContain('"done"')
  expect(second).toContain('order_taken')
})

test('two new answers with the same question: one is saved, the other is a duplicate', async () => {
  const [one, two] = [await staff(), await staff()]
  const [a, b] = [randomUUID(), randomUUID()]
  const question = `Race question ${a.slice(0, 8)}`
  forget([a, b])
  const [first, second] = await race(save(one, a, question), save(two, b, `${question.toUpperCase()}?`))
  expect(first).toContain('"done"')
  expect(second).toContain('duplicate')
})

test('a create sent twice at once: both answer done and one answer exists', async () => {
  const by = await staff()
  const a = randomUUID()
  forget([a])
  const [first, second] = await race(save(by, a, `Race twice ${a.slice(0, 8)}`), save(by, a, `Race twice ${a.slice(0, 8)}`))
  expect(first).toContain('"done"')
  expect(second).toContain('"done"')
  expect(sql(`select count(*) from public.website_answers where id = '${a}'`)).toBe('1')
})

test('with 5 Distributors answers on, two switched on at once: one is saved, the other is refused', async () => {
  const [one, two] = [await staff(), await staff()]
  const [a, b] = [randomUUID(), randomUUID()]
  sql(`update public.website_answers set active = false where id = '${seed(6)}'`)
  forget([a, b], `update public.website_answers set active = true where id = '${seed(6)}';`)
  const [first, second] = await race(save(one, a, `Race distributors ${a.slice(0, 8)}`, 'distributors'), save(two, b, `Race distributors ${b.slice(0, 8)}`, 'distributors'))
  expect(first).toContain('"done"')
  expect(second).toContain('too_many_distributors')
})
