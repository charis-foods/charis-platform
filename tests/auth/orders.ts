import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { call, createUser, newEmail, setStatus, signIn, sql, type TestUser } from './local'

export type Distributor = TestUser & Readonly<{ token: string; distributorId: string }>

const profile = { contact_name: 'Ada Test', business_name: 'Ada Foods', phone: '08031234567', delivery_address: '14 Test Street' }
const syrup = '00000000-0000-4000-8000-00000000b001'

export const newDistributor = async (remember: (email: string) => void): Promise<Distributor> => {
  const email = newEmail()
  remember(email)
  const user = await createUser(email)
  const token = await signIn(user)
  const place = Number(sql(`select id from public.locations where state = 'Lagos' and city_lga = 'Ikeja'`))
  await call(z.object({ status: z.literal('pending') }), { path: '/rest/v1/rpc/register_distributor', token, body: { profile: { ...profile, location_id: place }, terms_version: '2026-11-30-draft' } })
  setStatus(email, 'approved')
  return { ...user, token, distributorId: z.uuid().parse(sql(`select id from public.distributors where email = '${email}'`)) }
}

const cartSchema = z.array(z.object({ id: z.uuid() }))
const quoteSchema = z.object({ quote_hash: z.string(), blocks: z.array(z.string()).length(0) })
const placedSchema = z.object({ result: z.literal('placed'), order_id: z.uuid() })

export const fillCart = async ({ token, distributorId }: Distributor, qty = 10): Promise<void> => {
  const found = await call(cartSchema, { path: '/rest/v1/carts?select=id', method: 'GET', token })
  if (found.data[0] === undefined) await call(z.null(), { path: '/rest/v1/carts', token, body: { distributor_id: distributorId } })
  const cart = (await call(cartSchema, { path: '/rest/v1/carts?select=id', method: 'GET', token })).data[0]
  await call(z.null(), { path: '/rest/v1/cart_items', token, body: { cart_id: z.uuid().parse(cart?.id), variant_id: syrup, qty } })
}

export const quote = async ({ token }: Distributor): Promise<string> => (await call(quoteSchema, { path: '/rest/v1/rpc/quote_cart', token })).data.quote_hash

export const placeOrder = async (distributor: Distributor): Promise<string> => {
  await fillCart(distributor)
  const { data } = await call(placedSchema, { path: '/rest/v1/rpc/place_order', token: distributor.token, body: { idem_key: randomUUID(), quote_hash: await quote(distributor) } })
  return data.order_id
}
