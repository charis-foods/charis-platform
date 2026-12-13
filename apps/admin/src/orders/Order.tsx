import { noConnection } from '@charis/shared/auth/messages'
import { Badge } from '@charis/shared/components/Badge'
import { Confirm } from '@charis/shared/components/Confirm'
import { dateWords, lagosTime, today } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import { submittedBefore, Timeline } from '@charis/shared/components/Timeline'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type ReactElement, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { markRead, useAlerts, useJobs, useNames, useSettings, type Order } from '../data'
import { makePdf } from '../files'
import { kobo, needed, say } from '../ui/check'
import { Emails } from '../ui/Emails'
import { AreaInput, DateInput, MoneyInput, TextInput, Tick } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { Work } from '../ui/Page'
import { useAction } from '../ui/useAction'
import { orderActs } from './acts'
import { CorrectPayment } from './Money'
import { due, net, OrderBadges, OrderFacts, OrderPage, PdfButton, Submissions } from './parts'

const titles: Readonly<Record<string, string>> = {
  order_placed: 'Order placed', invoice_ready: 'Invoice ready', payment_submitted: 'Payment submitted', payment_confirmed: 'Payment confirmed', payment_flagged: 'Flagged as needing attention', balance_pending: 'Balance pending', money_recorded: 'Money recorded', more_money: 'More money recorded',
  went_ahead: 'Went ahead without the balance', payment_corrected: 'Payment corrected', correction_message: 'Distributor told about the correction', confirmation_withdrawn: 'Payment withdrawn', cancelled: 'Cancelled', cancel_reason: 'Reason for cancelling', refund_recorded: 'Refund recorded', refund_reason: 'Reason for the refund',
  cancelled_refunded: 'Cancelled and refunded', reopened: 'Reopened', reopen_reason: 'Reason for reopening', new_invoice: 'New invoice version', invoice_revised: 'Invoice revised', told_can_pay: 'Told they can pay', staff_note: 'Staff note', delivery_scheduled: 'Delivery date set',
  delivery_rescheduled: 'Delivery date changed', reschedule_reason: 'Reason for the new date', delivered: 'Delivered', delivery_note: 'Delivery note', delivery_reopened: 'Delivery record undone', delivery_reopen_reason: 'Reason for undoing delivery',
}

const dataSchema = z.object({ message: z.string(), reason: z.string(), note: z.string(), date: z.iso.date(), amount_kobo: z.number(), received_by: z.string() }).partial()

const Events = ({ order: o }: Readonly<{ order: Order }>): ReactElement => {
  const name = useNames()
  return (
    <ul className="plain-list">
      {[...o.order_events].sort((a, b) => b.id - a.id).map((e) => {
        const data = dataSchema.safeParse(e.data).data ?? {}
        return (
          <li key={e.id} className="event">
            <span className="badges"><strong>{titles[e.type] ?? 'Update'}</strong><Badge words={e.visibility === 'customer' ? 'Customer-visible' : 'Admin only'} look="awaiting" /></span>
            <span className="muted">{e.actor_role === 'admin' ? name(e.actor_id) : e.actor_role === 'distributor' ? o.business_name : 'System'} · {lagosTime(e.at)}</span>
            {data.amount_kobo !== undefined && <span>{money(data.amount_kobo)}</span>}
            {data.date !== undefined && <span>{dateWords(data.date)}</span>}
            {data.message !== undefined && <span>{data.message}</span>}
            {data.reason !== undefined && <span>{data.reason}</span>}
            {data.note !== undefined && <span>{data.note}</span>}
            {data.received_by !== undefined && <span>Received by {data.received_by}</span>}
          </li>
        )
      })}
    </ul>
  )
}

type TwoTexts = Readonly<{ title: string; about: ReactNode; confirm: string; destructive?: boolean; act: (reason: string, message: string) => Parameters<ReturnType<typeof useAction>['run']>[0]; summary: (message: string) => ReactNode }>

const TwoTextAction = ({ title, about, confirm, destructive = false, act, summary }: TwoTexts): ReactElement => {
  const [reason, setReason] = useState('')
  const [message, setMessage] = useState('')
  const [asking, setAsking] = useState(false)
  const action = useAction()
  const locked = action.busy || asking
  const check = (): boolean => {
    const missing = needed({ reason, customer_message: message })
    action.setErrors(missing)
    return Object.keys(missing).length === 0
  }
  return (
    <details className="action">
      <summary>{title}</summary>
      <div className="form">
        {action.notice}
        <div className="muted">{about}</div>
        <AreaInput label="Message to distributor (they will see this)" value={message} change={setMessage} disabled={locked} error={say(action.errors, 'customer_message', 'Write a message for the distributor')} />
        <AreaInput label="Reason (admin only)" value={reason} change={setReason} disabled={locked} error={say(action.errors, 'reason', 'Write the reason')} />
        <Confirm action={title} confirm={confirm} destructive={destructive} busy={action.busy} check={check} onOpen={setAsking} run={() => { action.run(act(reason, message)) }}>{summary(message)}</Confirm>
      </div>
    </details>
  )
}

const Refund = ({ order: o }: Readonly<{ order: Order }>): ReactElement => {
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState('')
  const [note, setNote] = useState('')
  const [close, setClose] = useState(false)
  const [reason, setReason] = useState('')
  const [message, setMessage] = useState('')
  const [draft, setDraft] = useState<Readonly<{ close: boolean; submit: ReturnType<typeof orderActs.refund>; summary: ReactNode }> | null>(null)
  const action = useAction()
  const value = kobo(amount)
  const mayClose = ['payment_confirmed', 'ready_for_delivery', 'payment_needs_attention'].includes(o.status)
  const closeOrder = mayClose && close
  const confirmClose = draft?.close ?? closeOrder
  const locked = action.busy || draft !== null
  const check = (): boolean => {
    const missing = { ...needed({ note, reason, customer_message: message }), ...(value === null || value > net(o) ? { amount_kobo: 'invalid' } : {}), ...(date === '' || date > today() ? { refund_date: 'invalid' } : {}) }
    action.setErrors(missing)
    return Object.keys(missing).length === 0
  }
  return (
    <details className="action">
      <summary>Record a refund</summary>
      <div className="form">
        {action.notice}
        <p className="muted">Send the money back first, then record it. Received and not yet refunded: {money(net(o))}.</p>
        <MoneyInput label="Amount refunded (₦)" value={amount} change={setAmount} disabled={locked} error={say(action.errors, 'amount_kobo', `Enter an amount up to ${money(net(o))}`)} />
        <DateInput label="Refund date" max={today()} value={date} change={setDate} disabled={locked} error={say(action.errors, 'refund_date', 'Enter the date, not in the future')} />
        <TextInput label="How it was sent (admin only)" value={note} change={setNote} disabled={locked} error={say(action.errors, 'note', 'Write how it was sent')} />
        {mayClose && <Tick checked={close} change={setClose} disabled={locked}>Close the order as refunded. This is final.</Tick>}
        <AreaInput label="Message to distributor (they will see this)" value={message} change={setMessage} disabled={locked} error={say(action.errors, 'customer_message', 'Write a message for the distributor')} />
        <AreaInput label="Reason (admin only)" value={reason} change={setReason} disabled={locked} error={say(action.errors, 'reason', 'Write the reason')} />
        <Confirm action="Record refund" confirm={confirmClose ? 'Yes, refund and close' : 'Yes, record refund'} destructive={confirmClose} busy={action.busy} check={check}
          onOpen={(open) => {
            if (!open || value === null) { setDraft(null); return }
            const submit = orderActs.refund(o.id, o.version, value, date, note, closeOrder, reason, message)
            const summary = <p>{o.business_name}, {o.order_number}: refund of <strong>{money(value)}</strong>.{closeOrder ? ' The order is closed as refunded and cannot be reopened.' : ''} They are emailed: “{message}”</p>
            setDraft({ close: closeOrder, submit, summary })
          }}
          run={() => { if (draft !== null) action.run(draft.submit) }}>
          {draft?.summary}
        </Confirm>
      </div>
    </details>
  )
}

const CanPay = ({ order: o }: Readonly<{ order: Order }>): ReactElement => {
  const action = useAction()
  return (
    <div className="stack">
      {action.notice}
      <Confirm action="Tell distributor they can pay" confirm="Yes, send the email" busy={action.busy} check={() => true} run={() => { action.run(orderActs.canPay(o.id, o.version)) }}>
        <p>{o.business_name}, {o.invoice_number}. They get a new “invoice ready” email.</p>
      </Confirm>
    </div>
  )
}

const Note = ({ order: o }: Readonly<{ order: Order }>): ReactElement => {
  const [note, setNote] = useState('')
  const [id, setId] = useState(() => crypto.randomUUID())
  const action = useAction(() => { setNote(''); setId(crypto.randomUUID()) })
  return (
    <div className="form">
      {action.notice}
      <AreaInput label="Add an internal note (admin only)" value={note} change={setNote} disabled={action.busy} error={say(action.errors, 'note', 'Write the note')} />
      <button type="button" className="button button-secondary button-start" disabled={action.busy} onClick={() => { const missing = needed({ note }); action.setErrors(missing); if (Object.keys(missing).length === 0) action.run(orderActs.note(id, o.id, note)) }}>Save note</button>
    </div>
  )
}

const Seen = ({ order: o }: Readonly<{ order: Order }>): ReactElement | null => {
  const alerts = useAlerts()
  const action = useAction()
  const found = alerts.data?.find((a) => a.order_id === o.id && a.type === 'receipt_after_cancel')
  if (found === undefined) return null
  return (
    <div className="panel panel-waiting" role="status">
      <p>Cancelled, receipt received. The order stays cancelled until you decide.</p>
      <button type="button" className="button button-secondary" disabled={action.busy} onClick={() => { action.run(markRead(found.id)) }}>Mark receipt seen</button>
    </div>
  )
}

const Invoices = ({ order: o }: Readonly<{ order: Order }>): ReactElement => {
  const client = useQueryClient()
  const retry = useMutation({ mutationFn: makePdf, onSettled: () => client.invalidateQueries() })
  return (
    <>
      {retry.isError && <div className="panel panel-error" role="alert">{noConnection}</div>}
      <ul className="plain-list">
        {[...o.invoices].sort((a, b) => b.version_no - a.version_no).map((i) => (
          <li key={i.id} className="event">
            <span className="badges"><strong>Version {i.version_no} · {money(i.total_kobo)}</strong><Badge {...(i.pdf_status === 'ready' ? { words: 'PDF ready', look: 'confirmed' as const } : { words: 'PDF still being made', look: 'review' as const })} />{i.superseded_at !== null && <Badge words="Replaced" look="awaiting" />}</span>
            <span className="muted">{lagosTime(i.issued_at)} · {i.bank_snapshot.bank_name} · {i.bank_snapshot.account_name}</span>
            {i.adjustment_reason !== null && <span>Agreed adjustment: {i.adjustment_reason}</span>}
            {i.reason !== null && <span>Admin only: {i.reason}</span>}
            {i.pdf_status === 'ready' ? <PdfButton id={i.id} number={o.invoice_number} version={i.version_no} /> : <button type="button" className="button button-secondary button-start" disabled={retry.isPending} onClick={() => { retry.mutate(i.id) }}>Retry</button>}
          </li>
        ))}
      </ul>
    </>
  )
}

const Accounts = ({ order: o }: Readonly<{ order: Order }>): ReactElement => {
  const settings = useSettings()
  const current = o.invoices.find((i) => i.superseded_at === null)?.bank_snapshot
  return <p>Version {o.version_no} account: {current?.bank_name} · {current?.account_name} · {current?.account_number}. Saved account: {settings.data?.bank_name} · {settings.data?.bank_account_name} · {settings.data?.bank_account_number}. Items and amounts do not change. The old version is kept and marked replaced.</p>
}

const Actions = ({ order: o }: Readonly<{ order: Order }>): ReactElement => {
  const unpaid = o.received_kobo === 0
  const list: ReactNode[] = []
  if (o.status === 'payment_under_review') list.push(<Link key="review" className="button button-start" data-bottom-cta to={`/orders/${o.id}/review`}>Review payment</Link>)
  if (o.status === 'payment_needs_attention') list.push(<Link key="record" className="button button-start" to={`/orders/${o.id}/review`}>Record money found</Link>)
  if (['payment_confirmed', 'ready_for_delivery', 'delivered'].includes(o.status)) list.push(<Link key="more" className="button button-secondary button-start" to={`/orders/${o.id}/review`}>Record more money</Link>)
  if (o.status === 'payment_confirmed') list.push(<Link key="schedule" className="button button-start" to={`/orders/${o.id}/schedule`}>Schedule delivery</Link>)
  if (o.status === 'ready_for_delivery') list.push(<Link key="complete" className="button button-start" to={`/orders/${o.id}/complete`}>Record delivery or reschedule</Link>)
  if (o.payable && o.account_allowed && o.pdf_status === 'ready') list.push(<CanPay key="pay" order={o} />)
  if (o.payable && !o.account_allowed) list.push(
    <TwoTextAction key="revise" title="Issue revised invoice" confirm="Yes, issue it" about={<Accounts order={o} />} act={(reason, message) => orderActs.revise(o.id, o.version, reason, message)}
      summary={(message) => <p>Version {o.version_no + 1} for {o.business_name}, {o.invoice_number}, {money(o.total_kobo)}, with the saved account. They are emailed when its PDF is ready, and see: “{message}”</p>} />)
  if (o.status === 'payment_needs_attention' && o.attention_category === 'short_payment') list.push(
    <TwoTextAction key="ahead" title="Go ahead without the balance" confirm="Yes, go ahead" about={`The customer still owes ${money(due(o))}. The delivery lead time starts now.`} act={(reason, message) => orderActs.goAhead(o.id, o.version, reason, message)}
      summary={(message) => <p>Confirm {o.business_name}, {o.invoice_number}, although {money(due(o))} is still owed. They are emailed that payment is confirmed, and see: “{message}”</p>} />)
  if (!unpaid && net(o) > 0 && o.status !== 'cancelled' && o.status !== 'awaiting_payment') list.push(<Refund key="refund" order={o} />)
  if ((o.status === 'awaiting_payment' || o.status === 'payment_needs_attention') && unpaid) list.push(
    <TwoTextAction key="cancel" title="Cancel order" confirm="Yes, cancel order" destructive about="The order is kept. It can be reopened." act={(reason, message) => orderActs.cancel(o.id, o.version, reason, message)}
      summary={(message) => <p>Cancel {o.order_number}, {o.business_name}, {money(o.total_kobo)}. They are emailed: “{message}”</p>} />)
  if (o.status === 'cancelled' && o.closure_kind === 'unpaid') list.push(
    <TwoTextAction key="reopen" title="Reopen order" confirm="Yes, reopen order" about={o.payment_submissions.length > 0 ? 'It has a receipt, so it goes to review.' : 'It has no receipt, so it goes to awaiting payment.'} act={(reason, message) => orderActs.reopen(o.id, o.version, reason, message)}
      summary={(message) => <p>Reopen {o.order_number}, {o.business_name}, {money(o.total_kobo)}. They are emailed: “{message}”</p>} />)
  if (o.status === 'delivered') list.push(
    <TwoTextAction key="undo" title="Undo delivery record" confirm="Yes, undo it" destructive about="For a delivery recorded by mistake. The delivery date is kept." act={(reason, message) => orderActs.undo(o.id, o.version, message, reason)}
      summary={(message) => <p>{o.order_number}, {o.business_name} goes back to ready for delivery. They are emailed: “{message}”</p>} />)
  return <Work title="Actions"><p className="muted">Only what this order allows is shown.</p>{list.length === 0 ? <p>Nothing to do.</p> : list}</Work>
}

const closedAt = (o: Order): string | null => o.status === 'cancelled' ? o.order_events.filter((e) => e.type === 'cancelled' || e.type === 'cancelled_refunded').map((e) => e.at).sort((a, b) => Date.parse(b) - Date.parse(a))[0] ?? null : null

export const OrderDetail = (): ReactElement => (
  <OrderPage title={(o) => `${o.order_number} · ${o.business_name}`}>
    {(o) => (
      <>
        <Link to="/orders">← Orders</Link>
        <OrderBadges order={o} />
        <Seen order={o} />
        {o.attention_message !== null && <div className="panel panel-waiting" role="status">The distributor is told: “{o.attention_message}”</div>}
        {o.delivery_date !== null && <p>Delivery date <strong>{dateWords(o.delivery_date)}</strong></p>}
        <Timeline status={o.status} submitted={submittedBefore(o.payment_submissions.map((x) => x.submitted_at), closedAt(o))} confirmed={o.payment_confirmations.some((c) => c.voided_at === null)} />
        <div className="columns">
          <div className="stack">
            <Work title="Order"><OrderFacts order={o} /></Work>
            <Work title="Invoice versions"><Invoices order={o} /></Work>
            <Work title="Receipts"><Submissions order={o} /></Work>
            <Work title="Emails"><OrderEmails id={o.id} /></Work>
          </div>
          <div className="stack">
            <Actions key={o.version} order={o} />
            <CorrectPayment key={`c${String(o.version)}`} order={o} />
            {o.refunds.length > 0 && <Work title="Refunds"><ul className="plain-list">{o.refunds.map((r) => <li key={r.id} className="event"><strong>{money(r.amount_kobo)}</strong><span className="muted">{r.refund_date} · {r.note}</span></li>)}</ul></Work>}
            <Work title="Timeline and notes"><Note order={o} /><Events order={o} /></Work>
          </div>
        </div>
      </>
    )}
  </OrderPage>
)

const OrderEmails = ({ id }: Readonly<{ id: string }>): ReactElement => {
  const jobs = useJobs({ orderId: id })
  return <Load query={jobs}>{(list) => <Emails jobs={list} />}</Load>
}
