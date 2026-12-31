import { call } from '@charis/shared/lib/call'
import * as files from '@charis/shared/lib/files'
import { orderStatusSchema, unitSchema, wordingSchema } from '@charis/shared/lib/status'
import { useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryResult } from '@tanstack/react-query'
import { z } from 'zod'
import { useAccount } from '../auth/account'
import { db } from '../auth/client'

const when = z.iso.datetime({ offset: true })
const day = z.iso.date()

const profileSchema = z.object({ dealer_ref: z.string(), contact_name: z.string(), business_name: z.string(), email: z.string(), phone: z.string(), location_id: z.number(), state: z.string(), city_lga: z.string(), delivery_address: z.string(), approval_status: z.string(), created_at: when })
export type Profile = z.infer<typeof profileSchema>
const productSchema = z.object({
  id: z.uuid(), name: z.string(), category: z.string(), description: z.string().nullable(), image_path: z.string().nullable(),
  product_variants: z.array(z.object({ id: z.uuid(), label: z.string(), ordering_unit: unitSchema.nullable(), units_per_ordering_unit: z.number().nullable(), available: z.boolean(), min_qty: z.number().nullable(), qty_increment: z.number().nullable(), variant_prices: z.object({ price_kobo: z.number() }).nullable() })),
})
export type Product = z.infer<typeof productSchema>
export type Variant = Product['product_variants'][number]

const lineSchema = z.object({
  variant_id: z.uuid(), product_name: z.string(), variant_label: z.string(), image_path: z.string().nullable(), ordering_unit: unitSchema.nullable(), units_per_ordering_unit: z.number().nullable(), min_qty: z.number().nullable(), qty_increment: z.number().nullable(),
  qty: z.number(), unit_price_kobo: z.number().nullable(), line_total_kobo: z.number().nullable(), problem: z.enum(['unavailable', 'quantity', 'restricted']).nullable(),
})
export type Line = z.infer<typeof lineSchema>
const quoteSchema = z.object({
  approved: z.boolean(), lines: z.array(lineSchema), blocks: z.array(z.enum(['not_approved', 'empty', 'no_delivery', 'lines', 'paused'])), subtotal_kobo: z.number().nullish(), delivery_charge_kobo: z.number().nullish(), total_kobo: z.number().nullish(),
  lead_time_days: z.number().optional(), quote_hash: z.string().optional(), deliver_to: z.object({ contact_name: z.string(), business_name: z.string(), phone: z.string(), delivery_address: z.string(), city_lga: z.string(), state: z.string() }).optional(),
})
export type Quote = z.infer<typeof quoteSchema>
export const placedSchema = z.discriminatedUnion('result', [
  z.object({ result: z.enum(['placed', 'different']), order_id: z.uuid() }),
  z.object({ result: z.enum(['changed', 'blocked']), quote: quoteSchema }),
])
export type Placed = z.infer<typeof placedSchema>

const orderSchema = z.object({
  id: z.uuid(), order_number: z.string(), invoice_number: z.string(), issued_at: when, status: orderStatusSchema, wording: wordingSchema, attention_message: z.string().nullable(), invoice_total_kobo: z.number(), received_kobo: z.number(), refunded_kobo: z.number(), due_kobo: z.number(),
  earliest_delivery_date: day.nullable(), delivery_date: day.nullable(), delivered_on: day.nullable(), lead_time_days_applied: z.number().nullable(), payment_confirmed_at: when.nullable(), may_report: z.boolean(),
})
export type Order = z.infer<typeof orderSchema>
const detailSchema = z.object({
  subtotal_kobo: z.number(), delivery_charge_kobo: z.number(), total_kobo: z.number(),
  buyer_snapshot: z.object({ dealer_ref: z.string(), contact_name: z.string(), business_name: z.string(), email: z.string(), phone: z.string() }),
  seller_snapshot: z.object({ legal_name: z.string(), rc_number: z.string(), address: z.string(), phone: z.string(), email: z.string() }),
  delivery_address_snapshot: z.object({ delivery_address: z.string(), city_lga: z.string(), state: z.string() }), lead_time_snapshot: z.object({ days: z.number() }),
  order_items: z.array(z.object({ id: z.number(), product_name: z.string(), variant_label: z.string(), ordering_unit: unitSchema, units_per_ordering_unit: z.number(), unit_price_kobo: z.number(), qty: z.number(), line_total_kobo: z.number() })),
  payment_submissions: z.array(z.object({ id: z.uuid(), reported_amount_kobo: z.number(), payment_date: day, payer_name: z.string(), submitted_at: when, submission_files: z.array(z.object({ id: z.uuid(), mime_type: z.string() })) })),
})
const invoiceSchema = z.object({ id: z.uuid(), version_no: z.number(), issued_at: when, total_kobo: z.number(), adjustment_kobo: z.number(), adjustment_reason: z.string().nullable(), received_at_issue_kobo: z.number(), pdf_status: z.enum(['pending', 'ready']), can_download: z.boolean() })
const eventSchema = z.object({ id: z.number(), type: z.string(), actor: z.string(), at: when, data: z.record(z.string(), z.unknown()) })
const closureSchema = z.object({ kind: z.enum(['unpaid', 'refunded']), at: when, customer_message: z.string(), refunded_kobo: z.number().nullable(), receipt_since: z.boolean(), confirmed: z.boolean() })
const deliverySchema = z.object({ customer_note: z.string().nullable() })
export type FullOrder = Order & z.infer<typeof detailSchema> & Readonly<{ invoice: z.infer<typeof invoiceSchema>; events: readonly z.infer<typeof eventSchema>[]; closure: z.infer<typeof closureSchema> | null; delivery_note: string | null }>

const instructionsSchema = z.object({ code: wordingSchema, amount_kobo: z.number(), received_kobo: z.number(), account: z.object({ bank_name: z.string(), account_name: z.string(), account_number: z.string() }).optional() })
export type Instructions = z.infer<typeof instructionsSchema>

type Reply = Readonly<{ data: unknown }>
const rows = <S extends z.ZodType>(schema: S, reply: Reply): readonly z.infer<S>[] => z.array(schema).parse(reply.data)

const useUser = (): string => {
  const account = useAccount()
  return account.state === 'member' ? account.userId : ''
}
export const useRead = <T>(key: readonly unknown[], read: () => Promise<T>, every?: number): UseQueryResult<T> => {
  const user = useUser()
  return useQuery({ queryKey: ['mine', user, ...key], queryFn: read, ...(every === undefined ? {} : { refetchInterval: every }) })
}

const productColumns = 'id, name, category, description, image_path, product_variants(id, label, ordering_unit, units_per_ordering_unit, available, min_qty, qty_increment)'

export const useProfile = (): UseQueryResult<Profile> => useRead(['profile'], async () => profileSchema.parse((await db.from('my_profile').select('*').single().throwOnError()).data))
const myPriceSchema = z.object({ variant_id: z.uuid(), price_kobo: z.number() })

// Part P, PR 4: each size's price is the one this distributor pays (their own price, or the base price), read from
// my_prices(). It says nothing about which it is (PRD AC-81.1). A pending distributor gets none.
export const useProducts = (): UseQueryResult<readonly Product[]> => useRead(['products'], async () => {
  const [products, mine] = await Promise.all([db.from('products').select(productColumns).order('name').throwOnError(), db.rpc('my_prices').throwOnError()])
  const prices = new Map(rows(myPriceSchema, mine).map((p) => [p.variant_id, p.price_kobo]))
  const list = z.array(productSchema.extend({ product_variants: z.array(productSchema.shape.product_variants.element.omit({ variant_prices: true })) })).parse(products.data)
  return list.map((p) => ({ ...p, product_variants: p.product_variants.map((v) => {
    const kobo = prices.get(v.id)
    return { ...v, variant_prices: kobo === undefined ? null : { price_kobo: kobo } }
  }) }))
})
export const useQuote = (): UseQueryResult<Quote> => useRead(['quote'], () => call(db, quoteSchema, 'quote_cart', {}))
export const useOrders = (enabled = true): UseQueryResult<readonly Order[]> => {
  const user = useUser()
  return useQuery({ queryKey: ['mine', user, 'orders'], queryFn: async () => rows(orderSchema, await db.from('my_orders').select('*').order('issued_at', { ascending: false }).throwOnError()), enabled })
}

const readOrder = async (id: string): Promise<FullOrder | null> => {
  const [order, detail, invoice, events, closure, delivery] = await Promise.all([
    db.from('my_orders').select('*').eq('id', id).throwOnError(),
    db.from('orders').select('subtotal_kobo, delivery_charge_kobo, total_kobo, buyer_snapshot, seller_snapshot, delivery_address_snapshot, lead_time_snapshot, order_items(*), payment_submissions(id, reported_amount_kobo, payment_date, payer_name, submitted_at, submission_files(id, mime_type))').eq('id', id).throwOnError(),
    db.from('my_invoices').select('*').eq('order_id', id).throwOnError(),
    db.from('my_order_events').select('*').eq('order_id', id).order('id', { ascending: false }).throwOnError(),
    db.from('my_closures').select('*').eq('order_id', id).throwOnError(),
    db.from('my_deliveries').select('customer_note').eq('order_id', id).throwOnError(),
  ])
  const [found, more, paper] = [rows(orderSchema, order)[0], rows(detailSchema, detail)[0], rows(invoiceSchema, invoice)[0]]
  if (found === undefined || more === undefined || paper === undefined) return null
  return { ...found, ...more, invoice: paper, events: rows(eventSchema, events), closure: rows(closureSchema, closure)[0] ?? null, delivery_note: rows(deliverySchema, delivery)[0]?.customer_note ?? null }
}

const isId = (id: string): boolean => z.uuid().safeParse(id).success

export const useOrder = (id: string): UseQueryResult<FullOrder | null> => {
  const user = useUser()
  return useQuery({ queryKey: ['mine', user, 'order', id], queryFn: () => isId(id) ? readOrder(id) : Promise.resolve(null), refetchInterval: (query) => (query.state.data?.invoice.pdf_status === 'pending' || query.state.data?.wording === 'preparing' ? 2_000 : false) })
}
export const useInstructions = (id: string, version: string): UseQueryResult<Instructions> => useRead(['pay', id, version], () => call(db, instructionsSchema, 'my_payment_instructions', { order_id: id }))

const cartSchema = z.object({ id: z.uuid() })
const ensureCart = async (): Promise<string> => {
  const read = async (): Promise<string | undefined> => rows(cartSchema, await db.from('carts').select('id').throwOnError())[0]?.id
  const found = await read()
  if (found !== undefined) return found
  const mine = z.uuid().parse((await db.rpc('current_distributor_id').throwOnError()).data)
  const { error } = await db.from('carts').insert({ distributor_id: mine })
  if (error !== null && error.code !== '23505') throw error
  return z.uuid().parse(await read())
}

type Change = Readonly<{ variantId: string; qty: number; add?: boolean }>
const itemSchema = z.object({ id: z.uuid(), qty: z.number() })
export const setCartQty = async ({ variantId, qty, add = false }: Change): Promise<void> => {
  const cart = await ensureCart()
  const now = rows(itemSchema, await db.from('cart_items').select('id, qty').eq('cart_id', cart).eq('variant_id', variantId).throwOnError())[0]
  if (qty === 0) {
    if (now !== undefined) await db.from('cart_items').delete().eq('id', now.id).throwOnError()
  } else if (now === undefined) await db.from('cart_items').insert({ cart_id: cart, variant_id: variantId, qty }).throwOnError()
  else await db.from('cart_items').update({ qty: add ? now.qty + qty : qty }).eq('id', now.id).throwOnError()
}

export const useCartChange = (): UseMutationResult<void, Error, Change> => {
  const client = useQueryClient()
  const user = useUser()
  return useMutation({
    mutationFn: setCartQty,
    onSettled: () => client.invalidateQueries({ queryKey: ['mine', user, 'quote'] }),
  })
}

export const placeOrder = (key: string, hash: string): Promise<Placed> => call(db, placedSchema, 'place_order', { idem_key: key, quote_hash: hash })
const attemptSchema = z.object({ found: z.boolean(), order_id: z.uuid().nullable() })
export const myAttempt = (kind: 'order' | 'payment', orderId: string | null, key: string): Promise<z.infer<typeof attemptSchema>> => call(db, attemptSchema, 'my_attempt', { kind, order_id: orderId, key })

export const submittedSchema = z.object({ result: z.enum(['submitted', 'different', 'not_now']), status: orderStatusSchema, reported_amount_kobo: z.number().optional(), payment_date: z.iso.date().optional() })
type Payment = Readonly<{ orderId: string; key: string; amount: number; date: string; payer: string; ref: string; note: string; paths: string[] }>
export const submitPayment = ({ orderId, key, amount, date, payer, ref, note, paths }: Payment): Promise<z.infer<typeof submittedSchema>> =>
  call(db, submittedSchema, 'submit_payment', { order_id: orderId, idem_key: key, amount_kobo: amount, payment_date: date, payer, bank_ref: ref, note, file_paths: paths })

export const openFile = (name: 'get-receipt' | 'invoice-pdf', body: Readonly<Record<string, string>>): Promise<Blob> => files.openFile(db, import.meta.env, name, body)
export const makePdf = (id: string): Promise<void> => files.makePdf(db, import.meta.env, id)
export const imageUrl = (path: string): string => `${String(import.meta.env['VITE_SUPABASE_URL'])}/storage/v1/object/public/product-images/${path}`
