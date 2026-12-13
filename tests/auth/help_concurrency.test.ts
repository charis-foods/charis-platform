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
  onTestFinished(() => { sql(`delete from public.help_questions where asker_id = '${user.id}'`) })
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

const forgetAnswers = (ids: readonly string[], restore = ''): void => {
  onTestFinished(() => {
    const list = ids.map((id) => `'${id}'`).join(', ')
    sql(`begin;
      set local charis.personal_data_removal = 'on';
      delete from public.help_answer_events where answer_id in (${list});
      delete from public.help_answers where id in (${list});
      ${restore}
      commit;`)
  })
}
const seed = (n: number): string => `00000000-0000-4000-8000-${String(700 + n).padStart(12, '0')}`
const fields = (question: string, order: number | null): string =>
  `jsonb_build_object('question', '${question}', 'answer', 'A test answer.', 'audience', 'staff', 'suggested_order', ${order === null ? 'null' : String(order)}, 'active', true, 'other_ways', '[]'::jsonb, 'link', null)`
const save = (by: TestUser, id: string, question: string, order: number | null): string =>
  as(by.id, `select public.save_help_answer('${id}', ${fields(question, order)}, null, null)::text`)
const ask = (by: TestUser, id: string, text: string): string => as(by.id, `select public.ask_help('${id}', '${text}')::text`)
const reply = (by: TestUser, id: string, text: string, version: number): string => as(by.id, `select public.reply_help_question('${id}', '${text}', ${String(version)})::text`)

test('two questions sent at once with four waiting: exactly one is kept', async () => {
  const asker = await staff()
  sql(`insert into public.help_questions (id, asker_kind, asker_id, text, text_key, status, created_at)
    select gen_random_uuid(), 'admin', '${asker.id}', 'Waiting question ' || n, private.answer_key('Waiting question ' || n), 'waiting', now() from generate_series(1, 4) n`)
  const [first, second] = await race(ask(asker, randomUUID(), 'How do I race one?'), ask(asker, randomUUID(), 'How do I race two?'))
  expect(first).toContain('"done"')
  expect(second).toContain('too_many_waiting')
  expect(sql(`select count(*) from public.help_questions where asker_id = '${asker.id}' and status = 'waiting'`)).toBe('5')
})

test('two answers saved at once for the same free suggested place: one is saved, the other is told the place is taken', async () => {
  const [one, two] = [await staff(), await staff()]
  const [a, b] = [randomUUID(), randomUUID()]
  sql(`update public.help_answers set suggested_order = null where id = '${seed(11)}'`)
  forgetAnswers([a, b], `update public.help_answers set suggested_order = 6 where id = '${seed(11)}';`)
  const [first, second] = await race(save(one, a, `Race place ${a.slice(0, 8)}`, 6), save(two, b, `Race place ${b.slice(0, 8)}`, 6))
  expect(first).toContain('"done"')
  expect(second).toContain('order_taken')
})

test('two replies sent at once with the same version: one is saved, the other is stale', async () => {
  const [asker, one, two] = [await staff(), await staff(), await staff()]
  const id = randomUUID()
  expect(sql(`begin; ${ask(asker, id, 'How do I race a reply?')} commit;`)).toContain('"done"')
  const [first, second] = await race(reply(one, id, 'First reply.', 1), reply(two, id, 'Second reply.', 1))
  expect(first).toContain('"done"')
  expect(second).toContain('"stale"')
  expect(sql(`select status || ' ' || version || ' ' || reply from public.help_questions where id = '${id}'`)).toBe('answered 2 First reply.')
  expect(sql(`select count(*) from public.help_question_events where question_id = '${id}'`)).toBe('1')
})
