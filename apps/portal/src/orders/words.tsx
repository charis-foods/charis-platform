import { Badge } from '@charis/shared/components/Badge'
import { dateWords } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import { overdueBadge, statusBadge } from '@charis/shared/lib/status'
import type { ReactElement } from 'react'
import type { Order } from '../data/data'

const date = (value: string | null): string => (value === null ? '' : dateWords(value))

export const words = (o: Order, full: boolean): string => {
  switch (o.wording) {
    case 'refunded': return `Cancelled and refunded. Do not pay. Amount refunded: ${money(o.refunded_kobo)}.`
    case 'cancelled': return 'Cancelled. Do not pay.'
    case 'cancelled_receipt': return 'Cancelled. Do not pay. Charis is checking your receipt.'
    case 'delivered': return `Delivered on ${date(o.delivered_on)}`
    case 'overdue': return `Payment confirmed. Your delivery date, ${date(o.delivery_date)}, has passed. Contact Charis.`
    case 'ready': return `Payment confirmed. Delivery date: ${date(o.delivery_date)}`
    case 'confirmed': return `Payment confirmed. Delivery is at least ${String(o.lead_time_days_applied ?? 7)} days after Charis confirms payment, from ${date(o.earliest_delivery_date)}. Charis will set your date.`
    case 'under_review': return 'Receipt received, under review. Charis is checking its bank account. Do not pay again. Paid twice? Contact Charis.'
    case 'wrong_receipt': return 'Charis needs another receipt. Do not pay again.'
    case 'other': return 'Charis needs to speak to you about this payment. Do not pay again.'
    case 'preparing': return 'Preparing your invoice'
    case 'bank_changing': return 'Charis is updating its bank details. Do not pay until you receive a new invoice.'
    case 'short_payment': {
      const amounts = `Received ${money(o.received_kobo - o.refunded_kobo)}. Pending ${money(o.due_kobo)}.`
      return full ? `${amounts} Pay only ${money(o.due_kobo)} to this exact account by bank transfer outside this site, then tell us.` : amounts
    }
    case 'no_payment_found': return full
      ? `We can't find your payment. If you have paid, do not pay again: send another receipt. If you have not paid, pay ${money(o.due_kobo)} to this exact account by bank transfer outside this site, then tell us.`
      : "We can't find your payment."
    case 'awaiting_payment': return full ? 'Pay this exact account by bank transfer outside this site, then tell us.' : 'Awaiting payment.'
  }
}

export type Next = Readonly<{ label: string; to: string }>
export const next = (o: Order, full: boolean): Next | null => {
  const pay = `/orders/${o.id}/pay`
  const invoice = `/orders/${o.id}/invoice`
  switch (o.wording) {
    case 'refunded':
    case 'cancelled':
    case 'bank_changing':
    case 'preparing': return o.may_report ? { label: 'I have already paid', to: pay } : null
    case 'wrong_receipt': return { label: 'Send corrected receipt', to: pay }
    case 'other': return { label: 'Send another receipt', to: pay }
    case 'short_payment': return full ? { label: 'I have paid', to: pay } : { label: 'View invoice and pay', to: invoice }
    case 'no_payment_found': return full ? { label: 'Send another receipt', to: pay } : { label: 'View invoice', to: invoice }
    case 'awaiting_payment': return full ? { label: 'I have paid', to: pay } : { label: 'View invoice and pay', to: invoice }
    case 'cancelled_receipt':
    case 'delivered':
    case 'overdue':
    case 'ready':
    case 'confirmed':
    case 'under_review': return null
  }
}

export const OrderBadges = ({ order: o }: Readonly<{ order: Order }>): ReactElement => (
  <span className="badges"><Badge {...statusBadge(o.status, o.wording === 'refunded')} />{o.wording === 'overdue' && <Badge {...overdueBadge} />}</span>
)

export const orderDue = (o: Order): number => o.status === 'cancelled' ? Math.min(0, o.refunded_kobo - o.received_kobo) : o.due_kobo

export const balance = (o: Order): string | null => {
  if (o.payment_confirmed_at === null && o.status !== 'cancelled') return null
  const due = orderDue(o)
  if (due > 0) return `You still owe ${money(due)}. Contact Charis.`
  return due < 0 ? `Charis owes you ${money(-due)}.` : null
}
