import { noConnection, tooMany } from '@charis/shared/auth/messages'
import { Answered, NotAllowed, Refused, type Act, type Acted } from '@charis/shared/lib/call'
import { lagosTime } from '@charis/shared/lib/dates'
import { orderStatusSchema, savedLook, statusBadge, type PanelLook } from '@charis/shared/lib/status'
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
  if (typeof stale.by === 'string' && typeof stale.at === 'string' && (stale.status === undefined || ['draft', 'published', 'hidden'].includes(stale.status))) return `Changed by ${stale.by} at ${lagosTime(stale.at)}. Nothing was changed. Reload to see their changes.`
  if (typeof stale.by === 'string' && typeof stale.at === 'string') return `Already ${stale.status ?? 'changed'} by ${stale.by} at ${lagosTime(stale.at)}. Nothing was changed.`
  return 'This changed since you opened it. Nothing was changed. Check the details and try again.'
}

const outletDone: Readonly<Record<string, string>> = {
  published: 'Published.',
  hidden: 'Hidden from the website.',
}

const doneWords = (status: string | undefined): string => {
  const outlet = status === undefined ? undefined : outletDone[status]
  if (outlet !== undefined) return outlet
  const order = orderStatusSchema.safeParse(status)
  return order.success ? `Saved. ${statusBadge(order.data).words}.` : 'Saved.'
}

const doneLook = (status: string | undefined, category: string | null | undefined): PanelLook => {
  const order = orderStatusSchema.safeParse(status)
  return order.success ? savedLook(order.data, category ?? null) : 'success'
}

const answeredWords: Readonly<Record<Answered['code'], string>> = {
  duplicate: 'Another outlet in this town has the same name. Add a branch label, or confirm it is a different business. Nothing was saved.',
  publish_blocked: 'It can\'t go on the website yet. See what is needed.',
  in_use: 'Published outlets still use this. Move or hide them first. Nothing was changed.',
  wrong_status: 'This has changed since you opened it. Reload to see it. Nothing was changed.',
  not_found: 'This no longer exists. Someone may have deleted it. Nothing was saved.',
}

export type Action = Readonly<{
  run: (act: Act) => void
  /** Like run, and says whether it was done, for a page Save that saves several parts in turn. */
  runAsync: (act: Act) => Promise<boolean>
  busy: boolean
  failure: Answered | null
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
      if (acted.result === 'done' || acted.result === 'stale' || acted.result === 'outlets_changed' || acted.result === 'forfeit_changed') await client.invalidateQueries()
      if (acted.result === 'done') onDone?.(acted)
    },
    onError: (error) => {
      if (error instanceof Refused) setErrors(error.fields)
      if (error instanceof NotAllowed || error instanceof Answered) void client.invalidateQueries()
    },
  })
  const acted = action.data ?? null
  const error = action.error
  const invalid = error instanceof Refused || Object.keys(errors).length > 0
  useEffect(() => {
    if (invalid) box.current?.focus({ preventScroll: true })
    if (invalid || acted !== null || error !== null) box.current?.scrollIntoView({ block: 'nearest' })
  }, [acted, error, errors, invalid])

  const words = (): ReactElement | null => {
    if (invalid) return <div className="panel panel-error" role="alert">Check the marked fields. Nothing was saved.</div>
    if (error instanceof NotAllowed) return <div className="panel panel-error" role="alert">You are not signed in as staff any more. Nothing was saved.</div>
    if (error instanceof Answered) return <div className="panel panel-error" role="alert">{answeredWords[error.code]}</div>
    if (error !== null) return <div className="panel panel-error" role="alert">{error instanceof Error && error.message.includes('rate') ? tooMany : `${noConnection} Nothing is shown as saved until it is.`}</div>
    if (acted === null) return null
    switch (acted.result) {
      case 'done':
      case 'stale': return null
      case 'bank_not_ready': return <div className="panel panel-error" role="alert">The bank account is not ready, so no invoice can be issued. Nothing was saved.</div>
      case 'no_match': return <div className="panel panel-error" role="alert">This does not match the account approved by the lead developer. Nothing was changed.</div>
      case 'last_admin': return <div className="panel panel-error" role="alert">This is the last admin, so their access cannot be removed. Nothing was changed.</div>
      case 'forfeit_changed': return <div className="panel panel-error" role="alert">The supermarket shares that would be forfeited changed while you were deciding. Check the new figure and close again. Nothing was changed.</div>
      case 'outlets_changed': return <div className="panel panel-error" role="alert">The shops linked to this account changed while you were deciding. Check the new list and choose again. Nothing was changed.</div>
      case 'decide':
      case 'reference_used':
      case 'over_credit':
      case 'similar':
      case 'reference_twice':
      case 'similar_here': return null
    }
  }
  const shown = words()
  return { run: (act) => { action.mutate(act) }, runAsync: async (act) => { try { return (await action.mutateAsync(act)).result === 'done' } catch { return false } }, busy: action.isPending, failure: error instanceof Answered ? error : null, errors, result: acted, setErrors, notice: shown === null ? null : <div ref={box} tabIndex={invalid ? -1 : undefined}>{shown}</div>, reset: () => { action.reset(); setErrors({}) } }
}
