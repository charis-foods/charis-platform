import { noConnection, tooMany } from '@charis/shared/auth/messages'
import { NotAllowed, Refused, type Act, type Acted } from '@charis/shared/lib/call'
import { lagosTime } from '@charis/shared/lib/dates'
import { orderStatusSchema, statusBadge, type PanelLook } from '@charis/shared/lib/status'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState, type ReactElement } from 'react'
import { db } from '../auth/client'
import { useNotice } from './notice'

type Stale = Extract<Acted, { result: 'stale' }>

const eventWords: Readonly<Record<string, string>> = {
  order_placed: 'Order placed', invoice_ready: 'Invoice ready', payment_submitted: 'Payment submitted', payment_confirmed: 'Already confirmed', payment_flagged: 'Already flagged', balance_pending: 'Already recorded, balance pending',
  money_recorded: 'Money already recorded', more_money: 'Money already recorded', went_ahead: 'Already confirmed', payment_corrected: 'Already corrected', correction_message: 'Already corrected', confirmation_withdrawn: 'Confirmation already withdrawn', cancelled: 'Already cancelled', cancel_reason: 'Already cancelled',
  refund_recorded: 'Refund already recorded', refund_reason: 'Refund already recorded', cancelled_refunded: 'Already cancelled and refunded', reopened: 'Already reopened', reopen_reason: 'Already reopened', new_invoice: 'New invoice already issued', invoice_revised: 'Invoice already revised',
  told_can_pay: 'Already told', delivery_scheduled: 'Already scheduled', delivery_rescheduled: 'Already rescheduled', reschedule_reason: 'Already rescheduled', delivered: 'Already delivered', delivery_note: 'Already delivered', delivery_reopened: 'Delivery record already undone', delivery_reopen_reason: 'Delivery record already undone',
}

export const staleWords = (stale: Stale): string => {
  if (stale.last !== undefined && stale.last !== null) return `${eventWords[stale.last.type] ?? 'Changed'}${stale.last.by === null ? '' : ` by ${stale.last.by}`} at ${lagosTime(stale.last.at)}. Nothing was changed.`
  if (typeof stale.by === 'string' && typeof stale.at === 'string') return `Already ${stale.status ?? 'changed'} by ${stale.by} at ${lagosTime(stale.at)}. Nothing was changed.`
  return 'This changed since you opened it. Nothing was changed. Check the details and try again.'
}

const doneWords = (status: string | undefined): string => {
  const order = orderStatusSchema.safeParse(status)
  return order.success ? `Saved. ${statusBadge(order.data).words}.` : 'Saved.'
}

export const doneLook = (status: string | undefined, category: string | null | undefined): PanelLook => {
  const order = orderStatusSchema.safeParse(status)
  if (!order.success) return 'success'
  switch (order.data) {
    case 'awaiting_payment': return 'neutral'
    case 'payment_under_review': return 'waiting'
    case 'payment_needs_attention': return category === 'wrong_receipt' || category === 'other' ? 'error' : 'waiting'
    case 'payment_confirmed': return 'success'
    case 'ready_for_delivery': return 'brown'
    case 'delivered': return 'green'
    case 'cancelled': return 'cancelled'
  }
}

export type Action = Readonly<{
  run: (act: Act) => void
  busy: boolean
  errors: Readonly<Record<string, string>>
  result: Acted | null
  setErrors: (errors: Readonly<Record<string, string>>) => void
  notice: ReactElement | null
  reset: () => void
}>

export const useAction = (onDone?: (acted: Extract<Acted, { result: 'done' }>) => void): Action => {
  const client = useQueryClient()
  const { show } = useNotice()
  const [errors, setErrors] = useState<Readonly<Record<string, string>>>({})
  const box = useRef<HTMLDivElement>(null)
  const action = useMutation({
    mutationFn: (act: Act) => act(db),
    onMutate: () => {
      setErrors({})
      show(null)
    },
    onSuccess: async (acted) => {
      if (acted.result === 'done') show({ look: doneLook(acted.status, acted.category), words: doneWords(acted.status) })
      if (acted.result === 'stale') show({ look: 'waiting', words: staleWords(acted) })
      if (acted.result === 'done' || acted.result === 'stale') await client.invalidateQueries()
      if (acted.result === 'done') onDone?.(acted)
    },
    onError: (error) => {
      if (error instanceof Refused) setErrors(error.fields)
      if (error instanceof NotAllowed) void client.invalidateQueries()
    },
  })
  const acted = action.data ?? null
  const error = action.error
  useEffect(() => { if (acted !== null || error !== null) box.current?.scrollIntoView({ block: 'nearest' }) }, [acted, error])

  const words = (): ReactElement | null => {
    if (error instanceof Refused) return <div className="panel panel-error" role="alert">Check the marked fields. Nothing was saved.</div>
    if (error instanceof NotAllowed) return <div className="panel panel-error" role="alert">You are not signed in as staff any more. Nothing was saved.</div>
    if (error !== null) return <div className="panel panel-error" role="alert">{error instanceof Error && error.message.includes('rate') ? tooMany : `${noConnection} Nothing is shown as saved until it is.`}</div>
    if (acted === null) return null
    switch (acted.result) {
      case 'done':
      case 'stale': return null
      case 'bank_not_ready': return <div className="panel panel-error" role="alert">The bank account is not ready, so no invoice can be issued. Nothing was saved.</div>
      case 'no_match': return <div className="panel panel-error" role="alert">This does not match the account approved by the lead developer. Nothing was changed.</div>
      case 'last_admin': return <div className="panel panel-error" role="alert">This is the last admin, so their access cannot be removed. Nothing was changed.</div>
      case 'decide':
      case 'reference_used':
      case 'over_credit':
      case 'similar':
      case 'reference_twice':
      case 'similar_here': return null
    }
  }
  const shown = words()
  return { run: (act) => { action.mutate(act) }, busy: action.isPending, errors, result: acted, setErrors, notice: shown === null ? null : <div ref={box}>{shown}</div>, reset: () => { action.reset(); setErrors({}) } }
}
