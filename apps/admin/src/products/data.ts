import { call } from '@charis/shared/lib/call'
import { unitSchema } from '@charis/shared/lib/status'
import type { UseQueryResult } from '@tanstack/react-query'
import { z } from 'zod'
import { db } from '../auth/client'
import { rows, useRead } from '../data'

// Part P, the Products section (ARCHITECTURE §P5). A size's three base prices, its own prices and its last change.

const when = z.iso.datetime({ offset: true })
const priceSchema = z.object({ price_kobo: z.number(), version: z.number() }).nullable()

export const measures = ['ml', 'litre', 'g', 'kg'] as const
export const containers = ['bottle', 'pouch', 'pack', 'box', 'jar', 'sachet', 'tin', 'bag'] as const
export const kinds = ['wholesale', 'middleman', 'supermarket'] as const
export type Kind = (typeof kinds)[number]
export const kindWords: Readonly<Record<Kind, string>> = { wholesale: 'Wholesale', middleman: 'Middleman', supermarket: 'Supermarket' }

const sizeSchema = z.object({
  id: z.uuid(), label: z.string(), ordering_unit: unitSchema.nullable(), units_per_ordering_unit: z.number().nullable(), available: z.boolean(), min_qty: z.number().nullable(), version: z.number(),
  size_amount: z.number().nullable(), size_measure: z.enum(measures).nullable(), size_container: z.enum(containers).nullable(),
  variant_prices: priceSchema, variant_mm_prices: priceSchema, variant_sm_prices: priceSchema,
  variant_restrictions: z.array(z.object({ zone_id: z.uuid() })),
})
export type Size = z.infer<typeof sizeSchema>

const ownSchema = z.object({
  id: z.uuid(), variant_id: z.uuid(), kind: z.enum(kinds), price_kobo: z.number(), version: z.number(), distributor_id: z.uuid().nullable(), sm_account_id: z.uuid().nullable(), outlet_id: z.uuid().nullable(),
  distributors: z.object({ business_name: z.string() }).nullable(), sm_accounts: z.object({ name: z.string() }).nullable(),
  sm_branches: z.object({ account_id: z.uuid(), outlets: z.object({ name: z.string().nullable(), branch_label: z.string().nullable() }).nullable(), sm_accounts: z.object({ name: z.string() }).nullable() }).nullable(),
})
export type Own = z.infer<typeof ownSchema>

const productSchema = z.object({
  id: z.uuid(), name: z.string(), category: z.string(), description: z.string().nullable(), image_path: z.string().nullable(), active: z.boolean(), version: z.number(),
  product_variants: z.array(sizeSchema),
})
export type Product = z.infer<typeof productSchema>

const sizeColumns = 'id, label, ordering_unit, units_per_ordering_unit, available, min_qty, version, size_amount, size_measure, size_container, variant_prices(price_kobo, version), variant_mm_prices(price_kobo, version), variant_sm_prices(price_kobo, version), variant_restrictions(zone_id)'
const ownColumns = 'id, variant_id, kind, price_kobo, version, distributor_id, sm_account_id, outlet_id, distributors!own_prices_distributor_id_fkey(business_name), sm_accounts!own_prices_sm_account_id_fkey(name), sm_branches!own_prices_outlet_id_fkey(account_id, outlets!sm_branches_outlet_id_fkey(name, branch_label), sm_accounts!sm_branches_account_id_fkey(name))'

export const useCatalogue = (): UseQueryResult<readonly Product[]> =>
  useRead(['products', 'section'], async () => rows(productSchema, await db.from('products').select(`id, name, category, description, image_path, active, version, product_variants(${sizeColumns})`).order('name').throwOnError()))

export const useOwnPrices = (): UseQueryResult<readonly Own[]> =>
  useRead(['own-prices'], async () => rows(ownSchema, await db.from('own_prices').select(ownColumns).limit(5000).throwOnError()))

const changeSchema = z.object({
  id: z.number(), at: when, kind: z.enum(kinds), scope: z.enum(['base', 'own']), old_kobo: z.number().nullable(), new_kobo: z.number().nullable(), reason: z.string().nullable(),
  variant_id: z.uuid(), product_id: z.uuid().nullable(), product_name: z.string(), size_label: z.string(), by_name: z.string(), whose: z.string(),
  distributor_id: z.uuid().nullable(), sm_account_id: z.uuid().nullable(), outlet_id: z.uuid().nullable(),
})
export type Change = z.infer<typeof changeSchema>

export type HistoryFilter = Readonly<{ product: string; customer: string; kind: string; from: string; to: string }>

const lagosStart = (day: string): string => `${day}T00:00:00+01:00`
const nextDay = (day: string): string => {
  const d = new Date(`${day}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + 1)
  return lagosStart(d.toISOString().slice(0, 10))
}

export const usePriceHistory = (filter: HistoryFilter): UseQueryResult<readonly Change[]> =>
  useRead(['price-history', filter], async () => {
    let q = db.from('admin_price_history').select('*').order('at', { ascending: false }).order('id', { ascending: false }).limit(1000)
    if (filter.product !== '') q = q.eq('product_id', filter.product)
    if (filter.kind !== '') q = q.eq('kind', filter.kind)
    if (filter.from !== '') q = q.gte('at', lagosStart(filter.from))
    if (filter.to !== '') q = q.lt('at', nextDay(filter.to))
    if (filter.customer.trim() !== '') q = q.ilike('whose', `%${filter.customer.trim().replace(/[\\%_]/g, (c) => `\\${c}`)}%`)
    return rows(changeSchema, await q.throwOnError())
  })

/** The newest change of each size of a product, for "Last changed {date} by {name}" (AC-75.8). */
export const useLastChanges = (productId: string | null): UseQueryResult<readonly Change[]> =>
  useRead(['price-history', 'product', productId], async () => productId === null ? [] : rows(changeSchema, await db.from('admin_price_history').select('*').eq('product_id', productId).order('at', { ascending: false }).limit(300).throwOnError()))

const savedSchema = z.discriminatedUnion('result', [
  z.object({ result: z.literal('done'), id: z.uuid(), version: z.number(), sizes: z.array(z.object({ index: z.number(), id: z.uuid(), version: z.number() })), off_sale: z.array(z.object({ index: z.number(), missing: z.array(z.string()) })) }),
  z.object({ result: z.literal('stale'), what: z.string() }),
])
export type Saved = z.infer<typeof savedSchema>

export type SizeInput = Readonly<{
  id?: string; expected_version?: number; amount: number | null; measure: string | null; container: string | null; pack: string | null; units: number | null; min_qty: number | null; on_sale: boolean
  prices: Partial<Record<Kind, Readonly<{ price_kobo: number; expected_version: number | null }>>>
}>

export const saveProduct = (product: Readonly<{ id: string | null; version: number | null }>, fields: Readonly<Record<string, string>>, sizes: readonly SizeInput[], reason: string): Promise<Saved> =>
  call(db, savedSchema, 'save_product', { product_id: product.id, fields, expected_version: product.version, sizes: [...sizes], reason })

/** "1 litre bottle", written the way the database writes it (private.size_words). */
export const sizeWords = (amount: number | null, measure: string, container: string): string =>
  amount === null || measure === '' || container === '' ? '' : `${String(amount)} ${measure} ${container}`

const plural = (word: string, n: number): string => (n === 1 ? word : word === 'box' ? 'boxes' : word === 'pouch' ? 'pouches' : `${word}s`)

/** "Carton of 12 bottles", written from the size's container (AC-75.4). */
export const packWords = (pack: string, inside: number | null, container: string): string => {
  if (pack === '') return ''
  if (pack === 'unit') return container === '' ? 'Sold one at a time' : `One ${container}`
  if (inside === null) return ''
  return `${pack.charAt(0).toUpperCase()}${pack.slice(1)} of ${String(inside)} ${container === '' ? plural('unit', inside) : plural(container, inside)}`
}

export const ownerName = (own: Own): string => {
  if (own.distributors !== null) return own.distributors.business_name
  if (own.sm_accounts !== null) return own.sm_accounts.name
  const shop = own.sm_branches?.outlets
  return [shop?.name, shop?.branch_label].filter((x) => x !== null && x !== undefined && x !== '').join(', ') || 'A shop'
}

export const ownerPill = (own: Own): string =>
  own.distributor_id !== null ? 'Distributor' : own.sm_account_id !== null ? 'Supermarket' : `Shop of ${own.sm_branches?.sm_accounts?.name ?? 'a head office'}`

export const ownerLink = (own: Own): string =>
  own.distributor_id !== null ? `/distributors/${own.distributor_id}?tab=prices` : own.sm_account_id !== null ? `/supermarkets/accounts/${own.sm_account_id}?tab=prices` : `/supermarkets/accounts/${own.sm_branches?.account_id ?? ''}`
