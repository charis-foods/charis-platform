import { z } from 'zod'

const orderSchema = z.object({ key: z.uuid(), hash: z.string() })
export type OrderAttempt = z.infer<typeof orderSchema>
const paymentSchema = z.object({
  key: z.uuid(), sent: z.boolean(), amount: z.string(), date: z.string(), payer: z.string(), ref: z.string(), note: z.string(),
  files: z.array(z.object({ path: z.string(), name: z.string(), size: z.number() })),
})
export type PaymentAttempt = z.infer<typeof paymentSchema>

const name = (kind: 'order' | 'payment', userId: string, orderId = ''): string => `charis-attempt:${kind}:${userId}:${orderId}`

const read = <S extends z.ZodType>(schema: S, key: string): z.infer<S> | null => {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? '')
    const parsed = schema.safeParse(value)
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

export const attempts = {
  order: (userId: string): OrderAttempt | null => read(orderSchema, name('order', userId)),
  saveOrder: (userId: string, attempt: OrderAttempt): void => { localStorage.setItem(name('order', userId), JSON.stringify(attempt)) },
  clearOrder: (userId: string): void => { localStorage.removeItem(name('order', userId)) },
  payment: (userId: string, orderId: string): PaymentAttempt | null => read(paymentSchema, name('payment', userId, orderId)),
  savePayment: (userId: string, orderId: string, attempt: PaymentAttempt): void => { localStorage.setItem(name('payment', userId, orderId), JSON.stringify(attempt)) },
  clearPayment: (userId: string, orderId: string): void => { localStorage.removeItem(name('payment', userId, orderId)) },
}
