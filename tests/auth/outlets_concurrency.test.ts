import { randomUUID } from 'node:crypto'
import { expect, onTestFinished, test } from 'vitest'
import { createUser, makeStaff, newEmail, removeEverythingFor, sql, sqlLater, staffSignIn, type TestUser } from './local'
import { newDistributor, type Distributor } from './orders'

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

const forget = (outlets: readonly string[], towns: readonly string[], types: readonly string[]): void => {
  onTestFinished(() => {
    const list = (ids: readonly string[]): string => ids.length === 0 ? `'{}'::uuid[]` : `array[${ids.map((id) => `'${id}'`).join(', ')}]::uuid[]`
    sql(`begin;
      set local charis.personal_data_removal = 'on';
      delete from public.outlet_events where outlet_id = any (${list(outlets)});
      delete from public.outlets where id = any (${list(outlets)});
      delete from public.outlet_towns where id = any (${list(towns)});
      delete from public.outlet_types where id = any (${list(types)});
      commit;`)
  })
}
const supermarket = (): string => sql(`select id from public.outlet_types where slug = 'supermarket'`)
const newTown = (): string => {
  const id = randomUUID()
  sql(`insert into public.outlet_towns (id, state, name, slug, created_at, updated_at) values ('${id}', 'Lagos', 'Town ${id}', 'town-${id}', now(), now())`)
  return id
}
const newOutlet = (town: string, type: string, distributor: string | null = null, status: 'draft' | 'published' = 'draft'): string => {
  const id = randomUUID()
  sql(`insert into public.outlets (id, name, type_id, town_id, address, distributor_id, status, ever_published, created_at, updated_at)
    values ('${id}', 'Shop ${id}', '${type}', '${town}', '1 Test Road', ${distributor === null ? 'null' : `'${distributor}'`}, '${status}', ${status === 'published' ? 'true' : 'false'}, now(), now())`)
  return id
}
const v = (table: string, id: string): string => sql(`select version from public.${table} where id = '${id}'`)
const status = (id: string): string => sql(`select status from public.outlets where id = '${id}'`)
const publish = (by: TestUser, outlet: string): string => as(by.id, `select public.publish_outlet('${outlet}', ${v('outlets', outlet)}) ->> 'result'`)
const deactivate = (by: TestUser, town: string): string =>
  as(by.id, `select public.save_outlet_town('${town}', 'Lagos', (select name from public.outlet_towns where id = '${town}'), '{}', false, ${v('outlet_towns', town)}) ->> 'result'`)

test('publishing into a town while it is made inactive: the town change waits, then is refused', async () => {
  const by = await staff()
  const town = newTown()
  const outlet = newOutlet(town, supermarket())
  forget([outlet], [town], [])
  const [a, b] = await race(publish(by, outlet), deactivate(by, town))
  expect(a).toMatch(/^done$/m)
  expect(b).toContain('in_use')
  expect(status(outlet)).toBe('published')
  expect(sql(`select active from public.outlet_towns where id = '${town}'`)).toBe('t')
})

test('moving a published outlet into a town while it is made inactive: the town change waits, then is refused', async () => {
  const by = await staff()
  const [from, to] = [newTown(), newTown()]
  const outlet = newOutlet(from, supermarket(), null, 'published')
  forget([outlet], [from, to], [])
  const move = as(by.id, `select public.save_outlet('${outlet}', jsonb_build_object('name', 'Moved', 'type_id', '${supermarket()}', 'town_id', '${to}', 'address', '1 Test Road'), '{}', false, ${v('outlets', outlet)}) ->> 'result'`)
  const [a, b] = await race(move, deactivate(by, to))
  expect(a).toMatch(/^done$/m)
  expect(b).toContain('in_use')
})

test('retiring a type while an outlet is published with it: the retire waits, then is refused', async () => {
  const by = await staff()
  const town = newTown()
  const type = randomUUID()
  sql(`insert into public.outlet_types (id, name, slug, sort_order) values ('${type}', 'Type ${type}', 'type-${type}', 900)`)
  const outlet = newOutlet(town, type)
  forget([outlet], [town], [type])
  const retire = as(by.id, `select public.save_outlet_type('${type}', 'Type ${type}', 900, true, ${v('outlet_types', type)}) ->> 'result'`)
  const [a, b] = await race(publish(by, outlet), retire)
  expect(a).toMatch(/^done$/m)
  expect(b).toContain('in_use')
})

test('two saves of one outlet: the second is stale and changes nothing', async () => {
  const [one, two] = [await staff(), await staff()]
  const town = newTown()
  const outlet = newOutlet(town, supermarket())
  forget([outlet], [town], [])
  const version = v('outlets', outlet)
  const save = (by: TestUser, name: string): string =>
    as(by.id, `select public.save_outlet('${outlet}', jsonb_build_object('name', '${name}', 'town_id', '${town}'), '{}', false, ${version}) ->> 'result'`)
  const [a, b] = await race(save(one, 'First'), save(two, 'Second'))
  expect(a).toMatch(/^done$/m)
  expect(b).toMatch(/^stale$/m)
  expect(sql(`select name from public.outlets where id = '${outlet}'`)).toBe('First')
})

test('linking an outlet while the account is being closed: the link waits, then is refused', async () => {
  const by = await staff()
  const who: Distributor = await newDistributor(remember)
  const town = newTown()
  const outlet = newOutlet(town, supermarket())
  forget([outlet], [town], [])
  const close = as(by.id, `select public.close_distributor('${who.distributorId}', ${v('distributors', who.distributorId)}, 'm', null, false, '{}') ->> 'result'`)
  const link = as(by.id, `select public.save_outlet('${outlet}', jsonb_build_object('name', 'Linked', 'town_id', '${town}', 'distributor_id', '${who.distributorId}'), '{}', false, ${v('outlets', outlet)}) ->> 'result'`)
  const [a, b] = await race(close, link)
  expect(a).toMatch(/^done$/m)
  expect(b).toContain('not_approved')
})

test('closing with the shown list while a linked draft is published: the close sees the change and asks again', async () => {
  const by = await staff()
  const who: Distributor = await newDistributor(remember)
  const town = newTown()
  const outlet = newOutlet(town, supermarket(), who.distributorId)
  forget([outlet], [town], [])
  const close = as(by.id, `select public.close_distributor('${who.distributorId}', ${v('distributors', who.distributorId)}, 'm', null, true, '{}') ->> 'result'`)
  const [a, b] = await race(publish(by, outlet), close)
  expect(a).toMatch(/^done$/m)
  expect(b).toMatch(/^outlets_changed$/m)
  expect(sql(`select approval_status from public.distributors where id = '${who.distributorId}'`)).toBe('approved')
})

test('closing with the shown list while a linked shop is unlinked: the close sees the change and asks again', async () => {
  const by = await staff()
  const who: Distributor = await newDistributor(remember)
  const town = newTown()
  const outlet = newOutlet(town, supermarket(), who.distributorId, 'published')
  forget([outlet], [town], [])
  const unlink = as(by.id, `select public.save_outlet('${outlet}', jsonb_build_object('name', (select name from public.outlets where id = '${outlet}'), 'type_id', '${supermarket()}', 'town_id', '${town}', 'address', '1 Test Road'), '{}', false, ${v('outlets', outlet)}) ->> 'result'`)
  const close = as(by.id, `select public.close_distributor('${who.distributorId}', ${v('distributors', who.distributorId)}, 'm', null, true, array['${outlet}']::uuid[]) ->> 'result'`)
  const [a, b] = await race(unlink, close)
  expect(a).toMatch(/^done$/m)
  expect(b).toMatch(/^outlets_changed$/m)
  expect(status(outlet)).toBe('published')
})

test('two presses of Save draft on a new outlet: one waits, both say saved, and there is one draft', async () => {
  const by = await staff()
  const town = newTown()
  const outlet = randomUUID()
  forget([outlet], [town], [])
  const create = as(by.id, `select public.save_outlet('${outlet}', jsonb_build_object('name', 'Pressed Twice', 'town_id', '${town}'), '{}', false, null) ->> 'result'`)
  const [a, b] = await race(create, create)
  expect(a).toMatch(/^done$/m)
  expect(b).toMatch(/^done$/m)
  expect(sql(`select count(*) || ' ' || max(version) from public.outlets where id = '${outlet}'`)).toBe('1 1')
})

test('two staff creating the same shop in one town at once: the second waits and is told it is a duplicate', async () => {
  const [one, two] = [await staff(), await staff()]
  const town = newTown()
  const [a, b] = [randomUUID(), randomUUID()]
  forget([a, b], [town], [])
  const create = (by: TestUser, outlet: string): string =>
    as(by.id, `select public.save_outlet('${outlet}', jsonb_build_object('name', 'Same Shop', 'town_id', '${town}'), '{}', false, null) ->> 'result'`)
  const [first, second] = await race(create(one, a), create(two, b))
  expect(first).toMatch(/^done$/m)
  expect(second).toContain('duplicate')
  expect(sql(`select count(*) from public.outlets where town_id = '${town}'`)).toBe('1')
})

test('two staff adding the same new town at once: one is added, the other is told the name is taken', async () => {
  const by = await staff()
  const [first, second] = [randomUUID(), randomUUID()]
  const name = `Race ${randomUUID().slice(0, 8)}`
  forget([], [first, second], [])
  const add = (id: string): string => as(by.id, `select public.save_outlet_town('${id}', 'Lagos', '${name}', '{}', true, null) ->> 'result'`)
  const [a, b] = await race(add(first), add(second))
  expect(a).toMatch(/^done$/m)
  expect(b).toContain('taken')
  expect(b).not.toContain('duplicate key')
  expect(sql(`select count(*) from public.outlet_towns where name = '${name}'`)).toBe('1')
})

test('two staff adding the same new outlet type at once: one is added, the other is told the name is taken', async () => {
  const by = await staff()
  const [first, second] = [randomUUID(), randomUUID()]
  const name = `Race ${randomUUID().slice(0, 8)}`
  forget([], [], [first, second])
  const add = (id: string): string => as(by.id, `select public.save_outlet_type('${id}', '${name}', 900, false, null) ->> 'result'`)
  const [a, b] = await race(add(first), add(second))
  expect(a).toMatch(/^done$/m)
  expect(b).toContain('taken')
  expect(b).not.toContain('duplicate key')
  expect(sql(`select count(*) from public.outlet_types where name = '${name}'`)).toBe('1')
})

test('two staff publishing the first two shops in a town at once: both go live, with no deadlock', async () => {
  const by = await staff()
  const town = newTown()
  const [one, two] = [newOutlet(town, supermarket()), newOutlet(town, supermarket())]
  forget([one, two], [town], [])
  const [a, b] = await race(publish(by, one), publish(by, two))
  expect(a).toMatch(/^done$/m)
  expect(b).toMatch(/^done$/m)
  expect(b).not.toContain('deadlock')
  expect(sql(`select count(*) from public.outlet_town_live where town_id = '${town}'`)).toBe('1')
})

test('changing a town\'s state while its first shop is published: the state change waits, then is refused', async () => {
  const by = await staff()
  const town = newTown()
  const outlet = newOutlet(town, supermarket())
  forget([outlet], [town], [])
  const move = as(by.id, `select public.save_outlet_town('${town}', 'Oyo', (select name from public.outlet_towns where id = '${town}'), '{}', true, ${v('outlet_towns', town)}) ->> 'result'`)
  const [a, b] = await race(publish(by, outlet), move)
  expect(a).toMatch(/^done$/m)
  expect(b).toContain('fixed')
  expect(sql(`select state from public.outlet_towns where id = '${town}'`)).toBe('Lagos')
})
