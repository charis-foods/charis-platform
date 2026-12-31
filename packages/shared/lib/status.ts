import { z } from 'zod'

export const orderStatusSchema = z.enum(['awaiting_payment', 'payment_under_review', 'payment_needs_attention', 'payment_confirmed', 'ready_for_delivery', 'delivered', 'cancelled'])
export type OrderStatus = z.infer<typeof orderStatusSchema>
export const wordingSchema = z.enum(['refunded', 'cancelled', 'cancelled_receipt', 'delivered', 'overdue', 'ready', 'confirmed', 'under_review', 'wrong_receipt', 'other', 'preparing', 'bank_changing', 'short_payment', 'no_payment_found', 'awaiting_payment'])
export type Wording = z.infer<typeof wordingSchema>

export type Look = 'awaiting' | 'review' | 'attention' | 'confirmed' | 'ready' | 'delivered' | 'overdue' | 'cancelled'
export type Badge = Readonly<{ words: string; look: Look }>

export const statusBadge = (status: OrderStatus, refunded = false): Badge => {
  switch (status) {
    case 'awaiting_payment': return { words: 'Awaiting payment', look: 'awaiting' }
    case 'payment_under_review': return { words: 'Payment under review', look: 'review' }
    case 'payment_needs_attention': return { words: 'Payment needs attention', look: 'attention' }
    case 'payment_confirmed': return { words: 'Payment confirmed', look: 'confirmed' }
    case 'ready_for_delivery': return { words: 'Ready for delivery', look: 'ready' }
    case 'delivered': return { words: 'Delivered / Done', look: 'delivered' }
    case 'cancelled': return { words: refunded ? 'Cancelled and refunded' : 'Cancelled', look: 'cancelled' }
  }
}
export const overdueBadge: Badge = { words: 'Overdue', look: 'overdue' }

export type PanelLook = 'neutral' | 'waiting' | 'error' | 'success' | 'brown' | 'green' | 'cancelled'
export const wordingPanel: Readonly<Record<Wording, PanelLook>> = {
  refunded: 'cancelled', cancelled: 'cancelled', cancelled_receipt: 'cancelled', delivered: 'green', overdue: 'waiting', ready: 'brown', confirmed: 'success', under_review: 'waiting',
  wrong_receipt: 'error', other: 'error', preparing: 'waiting', bank_changing: 'waiting', short_payment: 'waiting', no_payment_found: 'waiting', awaiting_payment: 'neutral',
}

const attention = ['short_payment', 'no_payment_found', 'wrong_receipt', 'other'] as const
const statusWording = (status: OrderStatus, category: string | null): Wording => {
  switch (status) {
    case 'awaiting_payment': return 'awaiting_payment'
    case 'payment_under_review': return 'under_review'
    case 'payment_needs_attention': return attention.find((c) => c === category) ?? 'other'
    case 'payment_confirmed': return 'confirmed'
    case 'ready_for_delivery': return 'ready'
    case 'delivered': return 'delivered'
    case 'cancelled': return 'cancelled'
  }
}
export const savedLook = (status: OrderStatus, category: string | null): PanelLook => wordingPanel[statusWording(status, category)]

export const invoiceWords = (wording: Wording): Badge => {
  switch (wording) {
    case 'refunded': return { words: 'Cancelled and refunded', look: 'cancelled' }
    case 'cancelled':
    case 'cancelled_receipt': return { words: 'Cancelled', look: 'cancelled' }
    case 'delivered':
    case 'overdue':
    case 'ready':
    case 'confirmed': return { words: 'Payment confirmed', look: 'confirmed' }
    case 'under_review': return { words: 'Receipt received, under review', look: 'review' }
    case 'wrong_receipt':
    case 'other':
    case 'short_payment':
    case 'no_payment_found': return { words: 'Payment needs attention', look: 'attention' }
    case 'preparing':
    case 'bank_changing':
    case 'awaiting_payment': return { words: 'Unpaid', look: 'awaiting' }
  }
}

export const unitSchema = z.enum(['unit', 'pack', 'carton', 'box', 'bag', 'crate'])
export type Unit = z.infer<typeof unitSchema>
export const unitName: Readonly<Record<Unit, string>> = { unit: 'Unit', pack: 'Pack', carton: 'Carton', box: 'Box', bag: 'Bag', crate: 'Crate' }
export const unitWords = (unit: Unit, units: number): string => (units > 1 ? `${unitName[unit]} of ${String(units)}` : unitName[unit])
export const unitsOf = (unit: Unit, qty: number): string => `${String(qty)} ${unit}${qty === 1 ? '' : unit === 'box' ? 'es' : 's'}`
