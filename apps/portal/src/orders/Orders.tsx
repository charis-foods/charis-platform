import { lagosDay } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import { useState, type ReactElement } from 'react'
import { Link } from 'react-router-dom'
import { useOrders, type Order } from '../data/data'
import { Load } from '../data/Load'
import { Page } from '../layout/Page'
import { WithContact } from './contact'
import { balance, next, OrderBadges, words } from './words'

const groups = [['all', 'All'], ['action', 'Needs action'], ['progress', 'In progress'], ['done', 'Completed']] as const
type Group = (typeof groups)[number][0]

export const groupOf = (o: Order): Exclude<Group, 'all'> => {
  if (o.status === 'awaiting_payment' || o.status === 'payment_needs_attention') return 'action'
  return o.status === 'delivered' || o.status === 'cancelled' ? 'done' : 'progress'
}

export const OrderCard = ({ order: o }: Readonly<{ order: Order }>): ReactElement => {
  const step = next(o, false)
  const owes = balance(o)
  return (
    <li className="order-card">
      <div className="order-words">
        <strong><Link to={`/orders/${o.id}`}>{o.order_number}</Link></strong>
        <span className="muted">{o.invoice_number} · placed {lagosDay(o.issued_at)} · {money(o.invoice_total_kobo)}</span>
        <OrderBadges order={o} />
      </div>
      <div className="order-words">
        <span><WithContact text={words(o, false)} /></span>
        {o.attention_message !== null && <span>From Charis: {o.attention_message}</span>}
        {owes !== null && <strong><WithContact text={owes} /></strong>}
      </div>
      <div className="actions">
        {step !== null && <Link className="button" to={step.to} aria-label={`${step.label}, ${o.order_number}`}>{step.label}</Link>}
        <Link className="button button-secondary" to={`/orders/${o.id}`} aria-label={`View order ${o.order_number}`}>View order</Link>
      </div>
    </li>
  )
}

export const Orders = (): ReactElement => {
  const orders = useOrders()
  const [group, setGroup] = useState<Group>('all')
  return (
    <Page title="Orders">
      <h1>Orders</h1>
      <p>Every order, invoice and receipt you've submitted.</p>
      <Load query={orders}>
        {(list) => {
          const shown = list.filter((o) => group === 'all' || groupOf(o) === group)
          return (
            <>
              <div className="tabs" role="group" aria-label="Show">
                {groups.map(([key, label]) => <button key={key} type="button" aria-pressed={key === group} onClick={() => { setGroup(key) }}>{label} ({list.filter((o) => key === 'all' || groupOf(o) === key).length})</button>)}
              </div>
              {shown.length === 0 ? <p className="muted">Nothing here yet.</p> : <ul className="order-list" aria-label="Your orders">{shown.map((o) => <OrderCard key={o.id} order={o} />)}</ul>}
            </>
          )
        }}
      </Load>
    </Page>
  )
}
