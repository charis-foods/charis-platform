import { reportedWords } from '../orders/parts'
import { noConnection } from '@charis/shared/auth/messages'
import { Badge } from '@charis/shared/components/Badge'
import { RowActions } from '@charis/shared/components/Layout'
import { age, lagosDay, lagosTime, shortDate } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import { statusBadge } from '@charis/shared/lib/status'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { ReactElement, ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useBankReady, useCounts, useDistributors, useOrders, useTotals, useWaitingPdfs, type ListedOrder, type Queue } from '../data'
import { makePdf } from '../files'
import { Load } from '../ui/Load'
import { Page } from '../ui/Page'
import { SupermarketHome } from '../supermarkets/Home'
import { ListFull } from '../websiteAnswers/ListFull'
import { HelpTile } from '../helpAnswers/HelpTile'

const tiles: readonly (readonly [Exclude<Queue, 'unsent'>, string])[] = [
  ['applications', 'Distributor applications'], ['review', 'Payments awaiting review'], ['attention', 'Needs attention'], ['new_version', 'Invoices needing a new version'], ['pdf', 'Invoice PDFs not ready'],
  ['to_schedule', 'Confirmed, to schedule'], ['upcoming', 'Upcoming deliveries'], ['overdue', 'Overdue deliveries'], ['completed', 'Completed (30 days)'],
]

const target = (order: ListedOrder, queue: Queue): string => {
  if (queue === 'review') return `/orders/${order.id}/review`
  if (queue === 'to_schedule') return `/orders/${order.id}/schedule`
  if (queue === 'upcoming' || queue === 'overdue') return `/orders/${order.id}/complete`
  return `/orders/${order.id}`
}
const verb: Readonly<Partial<Record<Queue, string>>> = { review: 'Review', to_schedule: 'Schedule', upcoming: 'Record delivery', overdue: 'Record delivery' }

const owed = (o: ListedOrder): number => o.total_kobo - (o.received_kobo - o.refunded_kobo)

const when: Readonly<Partial<Record<Queue, readonly [string, (o: ListedOrder) => ReactNode]>>> = {
  review: ['Received', (o) => o.submitted_at === null ? null : lagosTime(o.submitted_at)],
  to_schedule: ['Earliest delivery', (o) => o.earliest_delivery_date === null ? null : shortDate(o.earliest_delivery_date)],
  upcoming: ['Delivery date', (o) => o.delivery_date === null ? null : shortDate(o.delivery_date)],
  overdue: ['Delivery date', (o) => o.delivery_date === null ? null : shortDate(o.delivery_date)],
  completed: ['Delivered', (o) => o.delivered_on === null ? null : shortDate(o.delivered_on)],
}

const OrderStatus = ({ order: o, queue }: Readonly<{ order: ListedOrder; queue: Queue }>): ReactElement => (
  <span className="badges"><Badge {...statusBadge(o.status, o.closure_kind === 'refunded')} />{o.overdue && <Badge words="Overdue" look="overdue" />}{queue === 'attention' && o.unseen_receipt && <Badge words="Cancelled, receipt received" look="attention" />}</span>
)

export const OrderTable = ({ orders, queue, label }: Readonly<{ orders: readonly ListedOrder[]; queue: Queue; label: string }>): ReactElement => {
  const review = queue === 'review'
  const extra = when[queue]
  const act = verb[queue]
  return (
    <div className="table-scope"><table className="table table-compact table-wide" aria-label={label}>
      <thead>
        <tr>
          <th scope="col">Order</th>
          <th scope="col">Distributor</th>
          <th scope="col" className="num">{review ? 'Amount due' : 'Invoice total'}</th>
          {review && <th scope="col" className="num">Reported</th>}
          {extra !== undefined && <th scope="col">{extra[0]}</th>}
          <th scope="col">Status</th>
          {act !== undefined && <th scope="col" className="row-actions"><span className="visually-hidden">Actions</span></th>}
        </tr>
      </thead>
      <tbody>
        {orders.map((o) => (
          <tr key={o.id} className="order-row">
            <td><Link className="name nowrap" to={`/orders/${o.id}`}>{o.order_number}</Link><span className="second-line">{o.invoice_number}</span></td>
            <td className="cell-sum">{o.business_name}<span className="second-line cell-desktop">{o.dealer_ref} · {o.state}</span></td>
            <td className="num cell-sum">{money(review ? owed(o) : o.total_kobo)}</td>
            {review && <td className="num cell-sum">{o.reported_amount_kobo === null ? <span className="muted">None</span> : <><span className="cell-desktop">{money(o.reported_amount_kobo)}</span><span className="second-line">{reportedWords(o.reported_amount_kobo, owed(o))}</span></>}</td>}
            {extra !== undefined && <td className="nowrap cell-sum">{extra[1](o) ?? <span className="muted">Not yet</span>}</td>}
            <td className="cell-end"><OrderStatus order={o} queue={queue} /></td>
            {act !== undefined && <RowActions><Link className="button-link" to={target(o, queue)} aria-label={`${act} ${o.order_number}`}>{act}</Link></RowActions>}
          </tr>
        ))}
      </tbody>
    </table></div>
  )
}

const count = (n: number, one: string, many: string): string => `${String(n)} ${n === 1 ? one : many}`

const Orders = ({ queue, label }: Readonly<{ queue: Queue; label: string }>): ReactElement => {
  const orders = useOrders({ queue }, true)
  return (
    <Load query={orders}>
      {(list) => list.length === 0 ? <p className="muted">Nothing here yet.</p> : (
        <>
          <OrderTable orders={list} queue={queue} label={label} />
          <div className="table-foot"><span>{count(list.length, 'order', 'orders')}</span></div>
        </>
      )}
    </Load>
  )
}

const Waiting = (): ReactElement => {
  const list = useDistributors({ status: 'pending' })
  return (
    <Load query={list}>
      {(all) => all.length === 0 ? <p className="muted">Nothing here yet.</p> : (
        <table className="table table-compact" aria-label="Distributor applications">
          <thead><tr><th scope="col">Business</th><th scope="col">Dealer reference</th><th scope="col">State · city</th><th scope="col">Applied</th></tr></thead>
          <tbody>
            {all.map((d) => (
              <tr key={d.id}>
                <td><Link className="name" to={`/applications?show=pending&id=${d.id}`}>{d.business_name}</Link><span className="second-line">{d.contact_name}</span></td>
                <td className="nowrap cell-sum">{d.dealer_ref}</td>
                <td className="cell-sum">{d.locations.state} · {d.locations.city_lga}</td>
                <td className="nowrap cell-sum">{lagosDay(d.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Load>
  )
}

const Pdfs = (): ReactElement => {
  const client = useQueryClient()
  const list = useWaitingPdfs()
  const retry = useMutation({ mutationFn: makePdf, onSettled: () => client.invalidateQueries() })
  return (
    <Load query={list}>
      {(all) => (
        <>
          {retry.isError && <div className="panel panel-error" role="alert">{noConnection}</div>}
          {all.length === 0 ? <p className="muted">Nothing here yet.</p> : (
            <table className="table table-compact" aria-label="Invoice PDFs not ready">
              <thead><tr><th scope="col">Invoice issued</th><th scope="col" className="row-actions"><span className="visually-hidden">Actions</span></th></tr></thead>
              <tbody>
                {all.map((i) => (
                  <tr key={i.id}>
                    <td><Link className="name" to={`/orders/${i.order_id}`}>Issued {lagosTime(i.issued_at)}</Link></td>
                    <RowActions><button type="button" className="button-link" disabled={retry.isPending} onClick={() => { retry.mutate(i.id) }}>Retry</button></RowActions>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </Load>
  )
}

export const Queues = (): ReactElement => {
  const [search] = useSearchParams()
  const counts = useCounts()
  const totals = useTotals()
  const bank = useBankReady()
  const queue = tiles.find(([key]) => key === search.get('queue'))?.[0] ?? 'review'
  const unsent = counts.data?.find((c) => c.queue === 'unsent')?.count ?? 0
  const title = tiles.find(([key]) => key === queue)?.[1] ?? ''
  return (
    <Page title="Queues">
      <p className="lead">Times shown in Nigerian time (WAT)</p>
      {unsent > 0 && <div className="panel panel-error" role="alert">{unsent} email{unsent === 1 ? ' was' : 's were'} not sent. The orders themselves are saved. <Link to="/notifications#unsent">View and resend</Link></div>}
      {bank.data === false && <div className="panel panel-error" role="alert">Ordering is paused: the bank account does not match the one approved by the lead developer. No distributor can see an account or get an invoice. <Link to="/settings/bank">Bank account</Link></div>}
      <section className="work-panel" aria-label="This month">
        <Load query={totals}>
          {(t) => <dl className="totals">{([['Placed this month', t.placed_kobo], ['Cancelled this month', t.cancelled_kobo], ['Refunded this month', t.refunded_kobo], ['Confirmed payments this month', t.confirmed_kobo]] as const).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{money(value)}</dd></div>)}</dl>}
        </Load>
        <p className="muted">Totals follow each order's present state.</p>
      </section>
      <div className="queue-tiles">
        <Load query={counts}>
          {(all) => (
            <nav className="tiles" aria-label="Queues">
              {tiles.map(([key, label]) => {
                const found = all.find((c) => c.queue === key)
                const old = found?.oldest === undefined || found.oldest === null ? null : age(found.oldest)
                return <Link key={key} className="tile" to={`/?queue=${key}`} aria-current={key === queue ? 'true' : undefined}><span className="tile-label">{label}</span><span className="tile-count">{found?.count ?? 0}</span>{old !== null && <span className={old.late ? 'tile-age tile-late' : 'tile-age'}>Oldest {old.words}{old.late ? ', over 24 hours' : ''}</span>}</Link>
              })}
            </nav>
          )}
        </Load>
        <ListFull />
        <HelpTile />
      </div>
      <section className="work-panel" aria-labelledby="queue-title">
        <div className="panel-head"><h2 id="queue-title">{title}</h2></div>
        {queue === 'applications' ? <Waiting /> : queue === 'pdf' ? <Pdfs /> : <Orders key={queue} queue={queue} label={title} />}
      </section>
      <div className="home-supermarkets"><SupermarketHome /></div>
    </Page>
  )
}
