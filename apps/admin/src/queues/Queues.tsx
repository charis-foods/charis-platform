import { reportedWords } from '../orders/parts'
import { noConnection } from '@charis/shared/auth/messages'
import { Badge } from '@charis/shared/components/Badge'
import { age, dateWords, lagosDay, lagosTime } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import { statusBadge } from '@charis/shared/lib/status'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useBankReady, useCounts, useDistributors, useOrders, useTotals, useWaitingPdfs, type ListedOrder, type Queue } from '../data'
import { makePdf } from '../files'
import { Load } from '../ui/Load'
import { Page, Work } from '../ui/Page'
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

const reported = (o: ListedOrder): string => {
  if (o.reported_amount_kobo === null) return ''
  return reportedWords(o.reported_amount_kobo, o.total_kobo - (o.received_kobo - o.refunded_kobo))
}

export const QueueRow = ({ order: o, queue }: Readonly<{ order: ListedOrder; queue: Queue }>): ReactElement => (
  <li className="queue-row">
    <div className="email-words">
      <strong>{o.business_name}</strong>
      <span className="muted">{o.dealer_ref} · {o.order_number} · {o.invoice_number} · {o.state}</span>
      <span className="badges"><Badge {...statusBadge(o.status, o.closure_kind === 'refunded')} />{o.overdue && <Badge words="Overdue" look="overdue" />}{queue === 'attention' && o.unseen_receipt && <Badge words="Cancelled, receipt received" look="attention" />}</span>
    </div>
    <div className="email-words">
      <span>{queue === 'review' ? 'Amount due' : 'Invoice total'} <strong>{money(queue === 'review' ? o.total_kobo - (o.received_kobo - o.refunded_kobo) : o.total_kobo)}</strong></span>
      {queue === 'review' && o.reported_amount_kobo !== null && <span>Reported {money(o.reported_amount_kobo)}</span>}
      {queue === 'review' && <Badge words={reported(o)} look="awaiting" />}
      {o.submitted_at !== null && queue === 'review' && <span className="muted">Received {lagosTime(o.submitted_at)}</span>}
      {queue === 'to_schedule' && o.earliest_delivery_date !== null && <span className="muted">Earliest {dateWords(o.earliest_delivery_date)}</span>}
      {(queue === 'upcoming' || queue === 'overdue') && o.delivery_date !== null && <span className="muted">{dateWords(o.delivery_date)}</span>}
      {queue === 'completed' && o.delivered_on !== null && <span className="muted">Delivered {dateWords(o.delivered_on)}</span>}
    </div>
    <Link className="button" to={target(o, queue)} aria-label={`${verb[queue] ?? 'Open'} ${o.order_number}`}>{verb[queue] ?? 'Open'}</Link>
  </li>
)

const Orders = ({ queue }: Readonly<{ queue: Queue }>): ReactElement => {
  const orders = useOrders({ queue }, true)
  return <Load query={orders}>{(list) => list.length === 0 ? <p className="muted">Nothing here yet.</p> : <ul className="plain-list">{list.map((o) => <QueueRow key={o.id} order={o} queue={queue} />)}</ul>}</Load>
}

const Waiting = (): ReactElement => {
  const list = useDistributors({ status: 'pending' })
  return <Load query={list}>{(all) => all.length === 0 ? <p className="muted">Nothing here yet.</p> : <ul className="plain-list">{all.map((d) => <li key={d.id}><Link className="row-link" to={`/applications?show=pending&id=${d.id}`}><strong>{d.business_name}</strong><span className="muted">{d.dealer_ref} · {d.locations.state}, {d.locations.city_lga} · applied {lagosDay(d.created_at)}</span></Link></li>)}</ul>}</Load>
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
          {all.length === 0 ? <p className="muted">Nothing here yet.</p> : <ul className="plain-list">{all.map((i) => <li key={i.id} className="queue-row"><span>Issued {lagosTime(i.issued_at)}</span><div className="actions"><button type="button" className="button" disabled={retry.isPending} onClick={() => { retry.mutate(i.id) }}>Retry</button><Link className="button button-secondary" to={`/orders/${i.order_id}`}>Open order</Link></div></li>)}</ul>}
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
  return (
    <Page title="Queues">
      <p className="muted">Times shown in Nigerian time (WAT)</p>
      {unsent > 0 && <div className="panel panel-error" role="alert">{unsent} email{unsent === 1 ? ' was' : 's were'} not sent. The orders themselves are saved. <Link className="button button-secondary" to="/notifications#unsent">View and resend</Link></div>}
      {bank.data === false && <div className="panel panel-error" role="alert">Ordering is paused: the bank account does not match the one approved by the lead developer. No distributor can see an account or get an invoice. <Link className="button button-secondary" to="/settings/bank">Bank account</Link></div>}
      <Load query={totals}>
        {(t) => <dl className="totals">{([['Placed this month', t.placed_kobo], ['Cancelled this month', t.cancelled_kobo], ['Refunded this month', t.refunded_kobo], ['Confirmed payments this month', t.confirmed_kobo]] as const).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{money(value)}</dd></div>)}</dl>}
      </Load>
      <p className="muted">Totals follow each order's present state.</p>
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
      <SupermarketHome />
      <ListFull />
      <HelpTile />
      <Work title={tiles.find(([key]) => key === queue)?.[1] ?? ''}>
        {queue === 'applications' ? <Waiting /> : queue === 'pdf' ? <Pdfs /> : <Orders key={queue} queue={queue} />}
      </Work>
    </Page>
  )
}
