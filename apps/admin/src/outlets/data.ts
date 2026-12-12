import { actedSchema, call, type Act } from '@charis/shared/lib/call'
import type { UseQueryResult } from '@tanstack/react-query'
import { websiteUrl } from '@charis/shared/links'
import { z } from 'zod'
import { db } from '../auth/client'
import { pattern, rows, useRead } from '../data'

const when = z.iso.datetime({ offset: true })
export const outletStatus = z.enum(['draft', 'published', 'hidden'])
export type OutletStatus = z.infer<typeof outletStatus>
export const problemCodes = ['name_missing', 'type_missing', 'town_missing', 'address_missing', 'address_map_code', 'town_inactive', 'type_retired'] as const
const problem = z.enum(problemCodes)
export type Problem = z.infer<typeof problem>

const outletSchema = z.object({
  id: z.uuid(), name: z.string().nullable(), branch_label: z.string().nullable(), type_id: z.uuid().nullable(), type_name: z.string().nullable(), type_retired: z.boolean().nullable(), description: z.string().nullable(),
  town_id: z.uuid().nullable(), town_name: z.string().nullable(), state: z.string().nullable(), town_active: z.boolean().nullable(), town_slug: z.string().nullable(), state_slug: z.string().nullable(),
  area: z.string().nullable(), address: z.string().nullable(), phone_e164: z.string().nullable(), whatsapp_e164: z.string().nullable(), email: z.string().nullable(), web_url: z.string().nullable(),
  status: outletStatus, hidden_reason: z.string().nullable(), distributor_id: z.uuid().nullable(), distributor_name: z.string().nullable(), dealer_ref: z.string().nullable(), linked_account_closed: z.boolean().nullable(),
  internal_note: z.string().nullable(), published_at: when.nullable(), ever_published: z.boolean(), version: z.number(), created_at: when, updated_at: when,
  product_ids: z.array(z.uuid()), problems: z.array(problem), last_changed_at: when.nullable(), last_changed_by: z.string().nullable(),
})
export type Outlet = z.infer<typeof outletSchema>

const eventSchema = z.object({
  id: z.number(), outlet_id: z.uuid(), type: z.enum(['created', 'edited', 'published', 'hidden', 'deleted', 'linked', 'unlinked']), actor_name: z.string().nullable(), at: when,
  changes: z.record(z.string(), z.unknown()), reason: z.string().nullable(), confirmed_not_duplicate: z.boolean(),
})
export type OutletEvent = z.infer<typeof eventSchema>

const townSchema = z.object({ id: z.uuid(), state: z.string(), name: z.string(), slug: z.string(), aliases: z.array(z.string()), active: z.boolean(), version: z.number(), published: z.number(), not_published: z.number(), went_live: z.boolean() })
export type Town = z.infer<typeof townSchema>
const typeSchema = z.object({ id: z.uuid(), name: z.string(), slug: z.string(), sort_order: z.number(), retired: z.boolean(), version: z.number(), published: z.number(), used: z.number() })
export type OutletType = z.infer<typeof typeSchema>
const linkedSchema = z.object({ id: z.uuid(), name: z.string().nullable(), branch_label: z.string().nullable(), area: z.string().nullable(), town: z.string().nullable() })
export type Linked = z.infer<typeof linkedSchema>
const linksSchema = z.object({ published: z.array(linkedSchema), hidden_on_close: z.array(linkedSchema.extend({ version: z.number(), problems: z.array(problem) })) })
export type Links = z.infer<typeof linksSchema>

export type OutletFilter = Readonly<{ status?: OutletStatus; state?: string; town?: string; type?: string; text?: string }>

export const useOutlets = (filter: OutletFilter): UseQueryResult<readonly Outlet[]> =>
  useRead(['outlets', filter], async () => {
    let q = db.from('admin_outlet_list').select('*').order('name').limit(500)
    if (filter.status !== undefined) q = q.eq('status', filter.status)
    if (filter.state !== undefined && filter.state !== '') q = q.eq('state', filter.state)
    if (filter.town !== undefined && filter.town !== '') q = q.eq('town_id', filter.town)
    if (filter.type !== undefined && filter.type !== '') q = q.eq('type_id', filter.type)
    if (filter.text !== undefined && filter.text.trim() !== '') {
      const like = pattern(filter.text)
      const digits = filter.text.replace(/[\s().-]/g, '')
      const phone = /^\+?[0-9]{4,14}$/.test(digits) ? (digits.startsWith('0') ? `+234${digits.slice(1)}` : digits.startsWith('234') ? `+${digits}` : digits) : null
      q = q.or([...['name', 'branch_label', 'address', 'area'].map((column) => `${column}.ilike."${like}"`), `phone_e164.ilike."${pattern(phone ?? filter.text)}"`, `whatsapp_e164.ilike."${pattern(phone ?? filter.text)}"`].join(','))
    }
    return rows(outletSchema, await q.throwOnError())
  })
export const useOutlet = (id: string): UseQueryResult<Outlet | null> =>
  useRead(['outlet', id], async () => rows(outletSchema, await db.from('admin_outlet_list').select('*').eq('id', id).throwOnError())[0] ?? null)
export const useOutletAccount = (id: string): UseQueryResult<string | null> =>
  useRead(['outlet-account', id], async () => rows(z.object({ account_id: z.uuid() }), await db.from('admin_sm_branches').select('account_id').eq('outlet_id', id).limit(1).throwOnError())[0]?.account_id ?? null)
const shopSchema = z.object({ id: z.uuid(), name: z.string().nullable(), branch_label: z.string().nullable(), town_name: z.string().nullable(), state: z.string().nullable(), status: outletStatus })
export type UnlinkedShop = z.infer<typeof shopSchema>
export const useUnlinkedSupermarkets = (): UseQueryResult<readonly UnlinkedShop[]> =>
  useRead(['unlinked-supermarkets'], async () => {
    const type = rows(z.object({ id: z.uuid() }), await db.from('admin_outlet_types').select('id').eq('slug', 'supermarket').throwOnError())[0]
    if (type === undefined) return []
    const shops = rows(shopSchema, await db.from('admin_outlet_list').select('id, name, branch_label, town_name, state, status').eq('type_id', type.id).order('name').throwOnError())
    const linked = new Set(rows(z.object({ outlet_id: z.uuid() }), await db.from('admin_sm_branches').select('outlet_id').throwOnError()).map((b) => b.outlet_id))
    return shops.filter((s) => !linked.has(s.id))
  })
export const useOutletEvents = (id: string): UseQueryResult<readonly OutletEvent[]> =>
  useRead(['outlet-events', id], async () => rows(eventSchema, await db.from('admin_outlet_events').select('*').eq('outlet_id', id).order('id', { ascending: false }).throwOnError()))
export const useTowns = (): UseQueryResult<readonly Town[]> =>
  useRead(['outlet-towns'], async () => rows(townSchema, await db.from('admin_outlet_towns').select('*').order('state').order('name').throwOnError()))
export const useOutletTypes = (): UseQueryResult<readonly OutletType[]> =>
  useRead(['outlet-types'], async () => rows(typeSchema, await db.from('admin_outlet_types').select('*').order('sort_order').order('name').throwOnError()))
export const useLinks = (distributorId: string): UseQueryResult<Links> =>
  useRead(['outlet-links', distributorId], async () => call(db, linksSchema, 'admin_outlets_linked_to', { distributor_id: distributorId }))

export type OutletFields = Readonly<{
  name: string; branch_label: string; type_id: string; description: string; town_id: string; area: string; address: string; phone: string; whatsapp: string; email: string; web_url: string; distributor_id: string; internal_note: string
}>

const marked = (status: 'published' | 'hidden', act: Act): Act => async (client) => {
  const acted = await act(client)
  return acted.result === 'done' ? { ...acted, status } : acted
}

export const outletActs = {
  save: (id: string, fields: OutletFields, productIds: readonly string[], confirm: boolean, version: number | null): Act => (client) =>
    call(client, actedSchema, 'save_outlet', { id, fields, product_ids: [...productIds], confirm_not_duplicate: confirm, expected_version: version }),
  publish: (id: string, version: number): Act => marked('published', (client) => call(client, actedSchema, 'publish_outlet', { id, expected_version: version })),
  hide: (id: string, version: number, reason: string): Act => marked('hidden', (client) => call(client, actedSchema, 'hide_outlet', { id, expected_version: version, reason })),
  remove: (id: string, version: number): Act => (client) => call(client, actedSchema, 'delete_draft_outlet', { id, expected_version: version }),
  town: (id: string, state: string, name: string, aliases: readonly string[], active: boolean, version: number | null): Act => (client) =>
    call(client, actedSchema, 'save_outlet_town', { id, state, name, aliases: [...aliases], active, expected_version: version }),
  move: (id: string, version: number, otherId: string, otherVersion: number): Act => (client) =>
    call(client, actedSchema, 'move_outlet_type', { id, expected_version: version, other_id: otherId, other_version: otherVersion }),
  type: (id: string, name: string, order: number, retired: boolean, version: number | null): Act => (client) =>
    call(client, actedSchema, 'save_outlet_type', { id, name, sort_order: order, retired, expected_version: version }),
}

export const problemWords: Readonly<Record<Problem, string>> = {
  name_missing: 'Add the business name.',
  type_missing: 'Choose an outlet type.',
  town_missing: 'Choose a town.',
  address_missing: 'Add the street address.',
  address_map_code: 'The address has a map code in it. Type the address as you\'d give it to a driver.',
  town_inactive: 'The town is inactive. Choose an active town.',
  type_retired: 'The outlet type is retired. Choose another type.',
}
export const problemShort: Readonly<Record<Problem, string>> = {
  name_missing: 'Missing: name', type_missing: 'Missing: type', town_missing: 'Missing: town', address_missing: 'Missing: address',
  address_map_code: 'Address has map code', town_inactive: 'Town inactive', type_retired: 'Type retired',
}
export const problemField: Readonly<Record<Problem, string>> = {
  name_missing: 'name', type_missing: 'type_id', town_missing: 'town_id', address_missing: 'address', address_map_code: 'address', town_inactive: 'town_id', type_retired: 'type_id',
}
export const parseProblems = (codes: readonly string[] | undefined): readonly Problem[] => (codes ?? []).flatMap((code) => { const p = problem.safeParse(code); return p.success ? [p.data] : [] })

export const websiteWhere = `${websiteUrl}/where`
export const statusWords: Readonly<Record<OutletStatus, Readonly<{ words: string; look: 'confirmed' | 'awaiting' | 'cancelled' }>>> = {
  published: { words: 'Published', look: 'confirmed' }, draft: { words: 'Draft', look: 'awaiting' }, hidden: { words: 'Hidden', look: 'cancelled' },
}
export const phoneShown = (e164: string | null): string | null => (e164 === null ? null : `0${e164.slice(4, 7)} ${e164.slice(7, 10)} ${e164.slice(10)}`)
