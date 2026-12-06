import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { local, sql } from '../../auth/local'
import { afterTest } from './cleanup'

const quoted = (text: string): string => `'${text.replaceAll("'", "''")}'`

export const outletsDb = {
  forgetTown: (name: string): void => {
    afterTest(() => {
      sql(`begin;
        set local charis.personal_data_removal = 'on';
        delete from public.outlet_events where outlet_id in (select o.id from public.outlets o join public.outlet_towns t on t.id = o.town_id where t.name = ${quoted(name)});
        delete from public.outlets where town_id in (select id from public.outlet_towns where name = ${quoted(name)});
        delete from public.outlet_towns where name = ${quoted(name)};
        commit;`)
    })
  },
  forgetType: (name: string): void => { afterTest(() => { sql(`delete from public.outlet_types where name = ${quoted(name)}`) }) },
  town: (state: string, name: string): string => {
    const id = randomUUID()
    sql(`insert into public.outlet_towns (id, state, name, slug, created_at, updated_at) values ('${id}', ${quoted(state)}, ${quoted(name)}, ${quoted(name.toLowerCase().replace(/[^a-z0-9]+/g, '-'))}, now(), now())`)
    outletsDb.forgetTown(name)
    return id
  },
  outlet: (town: string, name: string, status: 'draft' | 'published' = 'draft', distributor: string | null = null): string => {
    const id = randomUUID()
    sql(`insert into public.outlets (id, name, type_id, town_id, address, distributor_id, status, ever_published, created_at, updated_at)
      values ('${id}', ${quoted(name)}, (select id from public.outlet_types where slug = 'supermarket'), '${town}', '1 Test Road', ${distributor === null ? 'null' : `'${distributor}'`}, '${status}', ${status === 'published' ? 'true' : 'false'}, now(), now())`)
    return id
  },
  status: (name: string): string => sql(`select status || coalesce(': ' || hidden_reason, '') from public.outlets where name = ${quoted(name)} order by created_at desc limit 1`),
  count: (name: string): string => sql(`select count(*) from public.outlets where name = ${quoted(name)}`),
  phone: (name: string): string => sql(`select coalesce(phone_e164, '') from public.outlets where name = ${quoted(name)} order by created_at desc limit 1`),
  address: (name: string): string => sql(`select coalesce(address, '') from public.outlets where name = ${quoted(name)} order by created_at desc limit 1`),
  area: (name: string): string => sql(`select coalesce(area, '') from public.outlets where name = ${quoted(name)} order by created_at desc limit 1`),
  set: (id: string, column: 'phone_e164' | 'area' | 'address' | 'status', value: string | null): void => {
    sql(`update public.outlets set ${column} = ${value === null ? 'null' : quoted(value)}${column === 'status' && value !== 'draft' ? ', ever_published = true' : ''}${column === 'status' && value === 'hidden' ? `, hidden_reason = 'Details being checked'` : ''} where id = '${id}'`)
  },
  kind: (id: string, slug: string): void => { sql(`update public.outlets set type_id = (select id from public.outlet_types where slug = ${quoted(slug)}) where id = '${id}'`) },
  stocks: (id: string, product: string): void => {
    if (sql(`with added as (insert into public.outlet_products (outlet_id, product_id) select '${id}', p.id from public.products p where p.name = ${quoted(product)} returning 1) select count(*) from added`) !== '1') throw new Error(`No product named ${product}`)
  },
  productId: (product: string): string => sql(`select id from public.products where name = ${quoted(product)}`),
  product: (name: string): string => {
    const id = randomUUID()
    sql(`insert into public.products (id, name, category, description, active) values ('${id}', ${quoted(name)}, 'TEST', 'TEST', true)`)
    afterTest(() => { sql(`delete from public.outlet_products where product_id = '${id}'; delete from public.products where id = '${id}'`) })
    return id
  },
  productOff: (id: string): void => { sql(`update public.products set active = false where id = '${id}'`) },
  stateShops: (state: string): string => sql(`select count(*) from public.outlets o join public.outlet_towns t on t.id = o.town_id where t.state = ${quoted(state)} and t.active and o.status = 'published'`),
  online: (id: string, email: string, url: string): void => { sql(`update public.outlets set email = ${quoted(email)}, web_url = ${quoted(url)} where id = '${id}'`) },
  contact: (id: string, phone: string, whatsapp: string): void => { sql(`update public.outlets set phone_e164 = ${quoted(phone)}, whatsapp_e164 = ${quoted(whatsapp)} where id = '${id}'`) },
  typeOrder: (): string => sql(`select string_agg(name, ',' order by sort_order, name) from public.outlet_types`),
  townSlug: (id: string): string => sql(`select slug from public.outlet_towns where id = '${id}'`),
  townActive: (id: string): string => sql(`select active from public.outlet_towns where id = '${id}'`),
  townCount: (state: string, name: string): string => sql(`select count(*) from public.outlet_towns where state = ${quoted(state)} and lower(name) = lower(${quoted(name)})`),
  townAliases: (id: string, alias: string): void => { sql(`update public.outlet_towns set aliases = array[${quoted(alias)}], version = version + 1 where id = '${id}'`) },
  confirmed: (name: string): string => sql(`select coalesce(bool_or(e.confirmed_not_duplicate), false) from public.outlet_events e join public.outlets o on o.id = e.outlet_id where o.name = ${quoted(name)}`),
  townAliasList: (id: string): string => sql(`select aliases from public.outlet_towns where id = '${id}'`),
  events: (name: string): string => sql(`select string_agg(e.type, ',' order by e.id) from public.outlet_events e join public.outlets o on o.id = e.outlet_id where o.name = ${quoted(name)}`),
}

const searchSchema = z.object({ kind: z.string(), total: z.number(), outlets: z.array(z.object({ name: z.string(), address: z.string().optional(), products: z.array(z.string()).optional(), phone: z.string().optional(), whatsapp: z.string().optional(), email: z.string().optional(), web_url: z.string().optional() })) })

export const publicSearch = async (q: string): Promise<z.infer<typeof searchSchema>> => {
  const reply = await fetch(`${local.apiUrl}/rest/v1/rpc/search_outlets?q=${encodeURIComponent(q)}`, { headers: { apikey: local.publishableKey, 'cache-control': 'no-cache' } })
  return searchSchema.parse(await reply.json())
}
