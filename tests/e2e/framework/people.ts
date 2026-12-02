import { z } from 'zod'
import { call, createUser, makeStaff, setStatus, signIn, sql, type TestUser } from '../../auth/local'
import { type Distributor, fillCart, newDistributor, placeOrder } from '../../auth/orders'
import { newAddress, remember } from './cleanup'
import { registeredProfile } from './data'

export type { Distributor, TestUser }

export const people = {
  distributor: (): Promise<Distributor> => newDistributor(remember),
  applicant: async (): Promise<Distributor> => {
    const who = await newDistributor(remember)
    setStatus(who.email, 'pending')
    return who
  },
  registered: async (): Promise<TestUser> => {
    const user = await createUser(newAddress())
    await call(z.object({ status: z.literal('pending') }), { path: '/rest/v1/rpc/register_distributor', token: await signIn(user), body: { profile: registeredProfile, terms_version: '2026-11-30-draft' } })
    return user
  },
  user: (): Promise<TestUser> => createUser(newAddress()),
  staff: async (status: 'enrolling' | 'active' | 'removed' = 'active'): Promise<TestUser> => {
    const user = await createUser(newAddress())
    makeStaff(user, status)
    return user
  },
} as const

export const orderFor = (who: Distributor): Promise<string> => placeOrder(who)

export const cartFor = (who: Distributor): Promise<void> => fillCart(who)

export const setApproval = (who: Readonly<{ email: string }>, status: 'pending' | 'approved' | 'declined' | 'closed', message = ''): void => { setStatus(who.email, status, message) }

export const renameDistributor = (who: Distributor, values: Readonly<{ business: string; contact?: string }>): void => {
  sql(`update public.distributors set business_name = '${values.business.replaceAll("'", "''")}'${values.contact === undefined ? '' : `, contact_name = '${values.contact.replaceAll("'", "''")}'`} where id = '${who.distributorId}'`)
}
