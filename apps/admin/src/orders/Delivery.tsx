import { Confirm } from '@charis/shared/components/Confirm'
import { addDays, dateWords, lagosDate, lagosTime, laterOf, today } from '@charis/shared/lib/dates'
import { useState, type ReactElement } from 'react'
import { Link } from 'react-router-dom'
import { useNames, type Order } from '../data'
import { needed, say } from '../ui/check'
import { AreaInput, DateInput, Facts, TextInput } from '../ui/Inputs'
import { Work } from '../ui/Page'
import { useAction, type Action } from '../ui/useAction'
import { orderActs } from './acts'
import { OrderFacts, OrderPage } from './parts'

const earliest = (o: Order): string => laterOf(o.earliest_delivery_date ?? today(), today())

type CalendarProps = Readonly<{ first: string; value: string; choose: (date: string) => void; disabled: boolean }>

const Calendar = ({ first, value, choose, disabled }: CalendarProps): ReactElement => {
  const [month, setMonth] = useState((value === '' ? first : value).slice(0, 7))
  const start = `${month}-01`
  const lead = (new Date(`${start}T11:00:00Z`).getUTCDay() + 6) % 7
  const days = Array.from({ length: 31 }, (_, n) => addDays(start, n)).filter((date) => date.startsWith(month))
  const move = (by: number): void => { setMonth(addDays(start, by > 0 ? 32 : -1).slice(0, 7)) }
  const title = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${start}T11:00:00Z`))
  return (
    <div className="calendar" role="group" aria-label="Choose a delivery date" data-bottom-cta>
      <div className="calendar-top">
        <button type="button" className="button-link" disabled={disabled || month <= first.slice(0, 7)} onClick={() => { move(-1) }}>Earlier month</button>
        <strong aria-live="polite">{title}</strong>
        <button type="button" className="button-link" disabled={disabled} onClick={() => { move(1) }}>Later month</button>
      </div>
      <div className="calendar-days">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((name) => <span key={name} className="muted" aria-hidden>{name}</span>)}
        {Array.from({ length: lead }, (_, n) => <span key={`blank-${String(n)}`} />)}
        {days.map((date) => <button key={date} type="button" aria-label={dateWords(date)} aria-pressed={date === value} disabled={disabled || date < first} onClick={() => { choose(date) }}>{Number(date.slice(8))}</button>)}
      </div>
    </div>
  )
}

const DateChoice = ({ order: o, date, setDate, disabled, error }: Readonly<{ order: Order; date: string; setDate: (date: string) => void; disabled: boolean; error: string | undefined }>): ReactElement => (
  <>
    <p>Earliest allowed delivery date <strong>{dateWords(earliest(o))}</strong></p>
    <Calendar first={earliest(o)} value={date} choose={setDate} disabled={disabled} />
    <DateInput label="Delivery date" value={date} min={earliest(o)} change={setDate} disabled={disabled} error={error} help={`From ${dateWords(earliest(o))}`} />
  </>
)

const ScheduleForm = ({ order: o, action }: Readonly<{ order: Order; action: Action }>): ReactElement => {
  const [date, setDate] = useState('')
  const [note, setNote] = useState('')
  const [asking, setAsking] = useState(false)
  const ready = (): boolean => {
    const bad = date === '' || date < earliest(o) ? { date: 'invalid' } : {}
    action.setErrors(bad)
    return Object.keys(bad).length === 0
  }
  return (
    <Work title="Assign delivery date">
      <DateChoice order={o} date={date} setDate={setDate} disabled={action.busy || asking} error={say(action.errors, 'date', `Choose a date from ${dateWords(earliest(o))}`)} />
      <AreaInput bottomCta label="Note to distributor (optional, they will see this)" value={note} change={setNote} disabled={action.busy || asking} />
      <Confirm bottomCta action="Approve for delivery" confirm="Yes, approve" busy={action.busy} check={ready} onOpen={setAsking} run={() => { action.run(orderActs.schedule(o.id, o.version, date, note)) }}>
        <p>{o.business_name}, {o.order_number}: delivery on <strong>{date === '' ? '' : dateWords(date)}</strong>. They are emailed the date{note.trim() === '' ? '' : ` and: “${note}”`}.</p>
      </Confirm>
      <p className="muted">Sets “Ready for delivery” and emails the distributor. Changing the date later needs a message for the distributor and a reason; both dates are kept.</p>
    </Work>
  )
}

const RescheduleForm = ({ order: o, action }: Readonly<{ order: Order; action: Action }>): ReactElement => {
  const [date, setDate] = useState('')
  const [message, setMessage] = useState('')
  const [reason, setReason] = useState('')
  const [asking, setAsking] = useState(false)
  const ready = (): boolean => {
    const bad = { ...needed({ customer_note: message, reason }), ...(date === '' || date < earliest(o) ? { date: 'invalid' } : {}) }
    action.setErrors(bad)
    return Object.keys(bad).length === 0
  }
  return (
    <Work title="Reschedule">
      <DateChoice order={o} date={date} setDate={setDate} disabled={action.busy || asking} error={say(action.errors, 'date', `Choose a date from ${dateWords(earliest(o))}`)} />
      <AreaInput bottomCta label="Message to distributor (they will see this)" value={message} change={setMessage} disabled={action.busy || asking} error={say(action.errors, 'customer_note', 'Write a message for the distributor')} />
      <AreaInput bottomCta label="Reason (admin only)" value={reason} change={setReason} disabled={action.busy || asking} error={say(action.errors, 'reason', 'Write the reason')} />
      <Confirm bottomCta action="Save new date" confirm="Yes, change the date" busy={action.busy} check={ready} onOpen={setAsking} run={() => { action.run(orderActs.reschedule(o.id, o.version, date, message, reason)) }}>
        <p>{o.business_name}, {o.order_number}: from {o.delivery_date === null ? '' : dateWords(o.delivery_date)} to <strong>{date === '' ? '' : dateWords(date)}</strong>. They are emailed: “{message}”</p>
      </Confirm>
    </Work>
  )
}

const CompleteForm = ({ order: o, action }: Readonly<{ order: Order; action: Action }>): ReactElement => {
  const [date, setDate] = useState('')
  const [receivedBy, setReceivedBy] = useState('')
  const [note, setNote] = useState('')
  const [asking, setAsking] = useState(false)
  const placed = lagosDate(o.issued_at)
  const ready = (): boolean => {
    const bad = date === '' || date < placed || date > today() ? { delivered_on: 'invalid' } : {}
    action.setErrors(bad)
    return Object.keys(bad).length === 0
  }
  return (
    <Work title="Record delivery">
      <DateInput label="Actual delivery date" value={date} min={placed} max={today()} change={setDate} disabled={action.busy || asking} error={say(action.errors, 'delivered_on', 'Choose a date from the day the order was placed to today')} help="Not in the future, and not before the order was placed. It may be before the earliest delivery date." />
      <TextInput label="Received by (optional, admin only)" value={receivedBy} change={setReceivedBy} disabled={action.busy || asking} />
      <AreaInput bottomCta label="Internal note (admin only)" value={note} change={setNote} disabled={action.busy || asking} />
      <Confirm bottomCta action="Mark delivered / done" confirm="Yes, mark delivered" busy={action.busy} check={ready} onOpen={setAsking} run={() => { action.run(orderActs.complete(o.id, o.version, date, receivedBy, note)) }}>
        <p>{o.business_name}, {o.order_number}: delivered on <strong>{date === '' ? '' : dateWords(date)}</strong>. They are emailed.</p>
      </Confirm>
      <p className="muted">Moves the order out of active queues. Invoice, receipts and timeline stay searchable.</p>
    </Work>
  )
}

const Clock = ({ order: o }: Readonly<{ order: Order }>): ReactElement => {
  const name = useNames()
  const c = o.payment_confirmations.find((x) => x.voided_at === null)
  return (
    <Work title="Payment confirmation">
      {c === undefined ? <p className="muted">Not confirmed.</p> : <Facts rows={[['Confirmed at', `${lagosTime(c.confirmed_at)} WAT`], ['Confirmed by', name(c.confirmed_by)], ['Lead time for this order', `${String(c.lead_time_days)} calendar days (fixed at confirmation)`], ['Earliest delivery date', o.earliest_delivery_date === null ? '' : dateWords(o.earliest_delivery_date)]]} />}
      <h3>Staff notes</h3>
      {o.staff_notes.length === 0 ? <p className="muted">None</p> : <ul>{o.staff_notes.map((n) => <li key={n.id}>{n.note}</li>)}</ul>}
    </Work>
  )
}

export const Schedule = (): ReactElement => {
  const action = useAction()
  return (
    <OrderPage title={(o) => `Schedule delivery · ${o.order_number}`} back={() => ({ to: '/?queue=to_schedule', words: 'Confirmed, to schedule' })} action={(o) => <Link className="button-link" to={`/orders/${o.id}`}>Order {o.order_number}</Link>}>
      {(o) => (
        <>
          {action.notice}
          <div className="layout-halves">
            <div className="stack"><Clock order={o} /><Work title="Order"><OrderFacts order={o} /></Work></div>
            {o.status === 'payment_confirmed' ? <ScheduleForm order={o} action={action} /> : o.status === 'ready_for_delivery' ? <RescheduleForm order={o} action={action} /> : <Work><p>A delivery date can be set only once payment is confirmed.</p></Work>}
          </div>
        </>
      )}
    </OrderPage>
  )
}

export const Complete = (): ReactElement => {
  const action = useAction()
  return (
    <OrderPage title={(o) => `Delivery · ${o.order_number}`} back={() => ({ to: '/?queue=upcoming', words: 'Upcoming deliveries' })} action={(o) => <Link className="button-link" to={`/orders/${o.id}`}>Order {o.order_number}</Link>}>
      {(o) => (
        <>
          {o.delivery_date !== null && <p>Delivery date <strong>{dateWords(o.delivery_date)}</strong></p>}
          {action.notice}
          {o.status === 'ready_for_delivery' ? <div className="layout-halves"><CompleteForm order={o} action={action} /><RescheduleForm order={o} action={action} /></div> : <Work><p>{o.status === 'delivered' ? 'Delivered. Recorded by mistake? Use “Undo delivery record” on the order.' : 'This order is not ready for delivery.'}</p></Work>}
        </>
      )}
    </OrderPage>
  )
}
