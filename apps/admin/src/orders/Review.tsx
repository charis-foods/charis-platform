import { Confirm } from '@charis/shared/components/Confirm'
import { lagosTime } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import { useState, type ReactElement } from 'react'
import { Link } from 'react-router-dom'
import { useNames, useOrders, type Order } from '../data'
import { needed } from '../ui/check'
import { AreaInput, SelectInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { Work } from '../ui/Page'
import { useAction, type Action } from '../ui/useAction'
import { OrderRows } from '../distributors/Distributors'
import { orderActs } from './acts'
import { RecordPayment } from './Money'
import { due, OrderBadges, OrderFacts, OrderPage, Submissions } from './parts'

const categories = [['', 'Choose'], ['no_payment_found', 'No payment found'], ['wrong_receipt', 'Wrong receipt'], ['other', 'Other']] as const
const seen: Readonly<Record<string, string>> = { no_payment_found: '“We can\'t find your payment.”', wrong_receipt: '“Charis needs another receipt. Do not pay again.”', other: '“Charis needs to speak to you about this payment. Do not pay again.”' }

const Flag = ({ order: o, action }: Readonly<{ order: Order; action: Action }>): ReactElement => {
  const [category, setCategory] = useState('')
  const [message, setMessage] = useState('')
  const [note, setNote] = useState('')
  const [asking, setAsking] = useState(false)
  const ready = (): boolean => {
    const missing = needed({ reason_category: category, customer_message: message })
    action.setErrors(missing)
    return Object.keys(missing).length === 0
  }
  return (
    <div className="form">
      <SelectInput label="What is wrong?" options={categories} value={category} change={setCategory} disabled={asking || action.busy} error={action.errors['reason_category'] === undefined ? undefined : 'Choose one'} />
      <AreaInput label="Message to distributor (they will see this)" value={message} change={setMessage} disabled={asking || action.busy} error={action.errors['customer_message'] === undefined ? undefined : 'Write a message for the distributor'} />
      <AreaInput label="Internal note (admin only)" value={note} change={setNote} disabled={asking || action.busy} />
      <Confirm action="Flag as needing attention" confirm="Yes, flag it" destructive busy={action.busy} check={ready} onOpen={setAsking} run={() => { action.run(orderActs.flag(o.id, o.version, category, message, note)) }}>
        <p>{o.business_name}, {o.invoice_number}, {money(due(o))} due. They are told {seen[category] ?? ''} and emailed: “{message}”</p>
      </Confirm>
    </div>
  )
}

const Others = ({ order: o }: Readonly<{ order: Order }>): ReactElement => {
  const orders = useOrders({ distributorId: o.distributor_id })
  return <Load query={orders}>{(list) => <OrderRows orders={list.filter((x) => x.id !== o.id && ['awaiting_payment', 'payment_under_review', 'payment_needs_attention'].includes(x.status))} />}</Load>
}

const History = ({ order: o }: Readonly<{ order: Order }>): ReactElement => {
  const name = useNames()
  if (o.payment_reviews.length === 0) return <p className="muted">No previous decisions on this invoice.</p>
  const words: Readonly<Record<string, string>> = { flagged: 'Flagged', reopened: 'Reopened', recorded: 'Money recorded', corrected: 'Corrected', voided: 'Voided', went_ahead: 'Went ahead without the balance' }
  return <ul className="plain-list">{[...o.payment_reviews].sort((a, b) => b.id - a.id).map((r) => <li key={r.id} className="event"><strong>{words[r.outcome] ?? r.outcome}</strong><span className="muted">{name(r.by)} · {lagosTime(r.at)}</span>{r.customer_message !== null && <span>Distributor sees: {r.customer_message}</span>}{r.reason !== null && <span>Admin only: {r.reason}</span>}</li>)}</ul>
}

export const Review = ({ manual }: Readonly<{ manual: boolean }>): ReactElement => {
  const action = useAction()
  const [mode, setMode] = useState<'record' | 'flag'>('record')
  return (
    <OrderPage title={(o) => `${manual ? 'Reconcile by hand' : 'Review payment'} · ${o.invoice_number}`}>
      {(o) => {
        const open = ['payment_under_review', 'payment_needs_attention', 'payment_confirmed', 'ready_for_delivery', 'delivered'].includes(o.status)
        return (
          <>
            <p><Link to={manual ? `/orders/${o.id}/review` : '/?queue=review'}>{manual ? '← Review payment' : '← Payments awaiting review'}</Link> · <Link to={`/orders/${o.id}`}>Order</Link></p>
            <OrderBadges order={o} />
            {action.notice}
            <div className="columns columns-three">
              <div className="stack">
                <Work title="Invoice"><OrderFacts order={o} /></Work>
                <Work title="Other unpaid orders for this dealer"><Others order={o} /></Work>
                <Work title="History"><History order={o} /></Work>
              </div>
              <Work title="Submitted evidence"><Submissions order={o} /></Work>
              <Work title="Your decision">
                {!open ? <p>Nothing to decide while the order is in this status.</p> : (
                  <>
                    {manual
                      ? <div className="panel panel-waiting" role="status">A bank reference is required to accept a payment. Use this only when the bank gives none for at least one credit and you have checked the statement yourself.</div>
                      : (
                        <div className="tabs" role="group" aria-label="Decision">
                          <button type="button" aria-pressed={mode === 'record'} onClick={() => { setMode('record') }}>Record payment</button>
                          {o.status === 'payment_under_review' && <button type="button" aria-pressed={mode === 'flag'} onClick={() => { setMode('flag') }}>Flag a problem</button>}
                        </div>
                      )}
                    {manual || mode === 'record' || o.status !== 'payment_under_review' ? (
                      <>
                        <p className="muted">Check Charis's bank account first, then record what you found. Nothing is filled in for you.</p>
                        <RecordPayment key={`${String(o.version)}-${String(manual)}`} order={o} manual={manual} action={action} />
                        {!manual && <Link to={`/orders/${o.id}/reconcile`}>No bank reference? Reconcile by hand</Link>}
                      </>
                    ) : <Flag order={o} action={action} />}
                  </>
                )}
              </Work>
            </div>
          </>
        )
      }}
    </OrderPage>
  )
}
