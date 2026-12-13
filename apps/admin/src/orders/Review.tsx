import { Confirm } from '@charis/shared/components/Confirm'
import { Segmented } from '@charis/shared/components/Layout'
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
import { due, OrderFacts, OrderPage, Submissions } from './parts'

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
      <AreaInput bottomCta label="Message to distributor (they will see this)" value={message} change={setMessage} disabled={asking || action.busy} error={action.errors['customer_message'] === undefined ? undefined : 'Write a message for the distributor'} />
      <AreaInput bottomCta label="Internal note (admin only)" value={note} change={setNote} disabled={asking || action.busy} />
      <Confirm bottomCta action="Flag as needing attention" confirm="Yes, flag it" destructive busy={action.busy} check={ready} onOpen={setAsking} run={() => { action.run(orderActs.flag(o.id, o.version, category, message, note)) }}>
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
  return <ul className="plain-list events">{[...o.payment_reviews].sort((a, b) => b.id - a.id).map((r) => <li key={r.id} className="event"><strong>{words[r.outcome] ?? 'Decision'}</strong><span className="muted">{name(r.by)} · {lagosTime(r.at)}</span>{r.customer_message !== null && <span>Distributor sees: {r.customer_message}</span>}{r.reason !== null && <span>Admin only: {r.reason}</span>}</li>)}</ul>
}

const next: Readonly<Record<string, Readonly<{ words: string; link: string; path: string }>>> = {
  payment_confirmed: { words: 'Payment confirmed. Next, schedule the delivery.', link: 'Schedule delivery', path: 'schedule' },
  ready_for_delivery: { words: 'Money recorded. The delivery is already scheduled.', link: 'Record delivery or reschedule', path: 'complete' },
  delivered: { words: 'Money recorded. The order is already delivered.', link: 'Open the order', path: '' },
}

const NextStep = ({ order: o, more }: Readonly<{ order: Order; more: () => void }>): ReactElement | null => {
  const found = next[o.status]
  if (found === undefined) return null
  return (
    <div className="stack">
      <p><strong>{found.words}</strong></p>
      <div className="actions">
        <Link className="button" to={found.path === '' ? `/orders/${o.id}` : `/orders/${o.id}/${found.path}`}>{found.link}</Link>
        <button type="button" className="button-link" onClick={more}>Record more money</button>
      </div>
    </div>
  )
}

export const Review = ({ manual }: Readonly<{ manual: boolean }>): ReactElement => {
  const [finished, setFinished] = useState(false)
  const action = useAction(() => { setFinished(true) })
  const [mode, setMode] = useState<'record' | 'flag'>('record')
  return (
    <OrderPage title={(o) => `${manual ? 'Reconcile by hand' : 'Review payment'} · ${o.invoice_number}`} back={(o) => (manual ? { to: `/orders/${o.id}/review`, words: 'Review payment' } : { to: '/?queue=review', words: 'Payments awaiting review' })}
      action={(o) => <Link className="button-link" to={`/orders/${o.id}`}>Order {o.order_number}</Link>}>
      {(o) => {
        const open = ['payment_under_review', 'payment_needs_attention', 'payment_confirmed', 'ready_for_delivery', 'delivered'].includes(o.status)
        const flagging = !manual && mode === 'flag' && o.status === 'payment_under_review'
        return (
          <>
            {action.notice}
            <div className="layout-review">
              <div className="stack">
                <Work title="Submitted evidence"><Submissions order={o} /></Work>
                <section className="work-panel" aria-labelledby="invoice-title">
                  <h2 id="invoice-title">Invoice</h2>
                  <OrderFacts order={o} />
                  <div className="panel-section">
                    <h3>Other unpaid orders for this dealer</h3>
                    <Others order={o} />
                  </div>
                </section>
                <Work title="History"><History order={o} /></Work>
              </div>
              <section className="work-panel panel-decision" aria-labelledby="decision-title">
                <div className="panel-head">
                  <h2 id="decision-title">Your decision</h2>
                  {open && !manual && !(finished && next[o.status] !== undefined) && o.status === 'payment_under_review' && (
                    <Segmented label="Decision" value={mode} change={setMode} options={[['record', 'Record payment'], ['flag', 'Flag a problem']]} />
                  )}
                </div>
                {finished && next[o.status] !== undefined ? <NextStep order={o} more={() => { setFinished(false); action.reset() }} /> : !open ? <p>Nothing to decide while the order is in this status.</p> : (
                  <>
                    {manual && <div className="panel panel-waiting" role="status">A bank reference is required to accept a payment. Use this only when the bank gives none for at least one credit and you have checked the statement yourself.</div>}
                    {flagging ? <Flag order={o} action={action} /> : (
                      <>
                        <p className="muted">Check Charis's bank account first, then record what you found. Nothing is filled in for you.</p>
                        <RecordPayment key={`${String(o.version)}-${String(manual)}`} order={o} manual={manual} action={action} />
                        {!manual && <Link className="button-link" to={`/orders/${o.id}/reconcile`}>No bank reference? Reconcile by hand</Link>}
                      </>
                    )}
                  </>
                )}
              </section>
            </div>
          </>
        )
      }}
    </OrderPage>
  )
}
