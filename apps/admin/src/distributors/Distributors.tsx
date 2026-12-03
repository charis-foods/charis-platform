import { Badge } from '@charis/shared/components/Badge'
import { Confirm } from '@charis/shared/components/Confirm'
import { lagosTime } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import { statusBadge } from '@charis/shared/lib/status'
import { useState, type ReactElement, type SubmitEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { accountBadge, DistributorFacts, Matches } from '../applications/Applications'
import { acts, useDistributor, useDistributors, useJobs, useNames, useOrders, useReviews, type Distributor, type ListedOrder } from '../data'
import { needed, say } from '../ui/check'
import { Emails } from '../ui/Emails'
import { AreaInput, TextInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { Page, Work } from '../ui/Page'
import { useAction } from '../ui/useAction'

export const Distributors = (): ReactElement => {
  const [search, setSearch] = useSearchParams()
  const [text, setText] = useState(search.get('q') ?? '')
  const list = useDistributors({ text: search.get('q') ?? '' })
  return (
    <Page title="Distributors">
      <Work>
        <form className="search" role="search" onSubmit={(event: SubmitEvent) => { event.preventDefault(); setSearch(text.trim() === '' ? {} : { q: text.trim() }) }}>
          <TextInput label="Search name, phone, email or dealer reference" type="search" value={text} change={setText} />
          <button type="submit" className="button button-secondary">Search</button>
        </form>
        <Load query={list}>
          {(all) => all.length === 0 ? <p className="muted">Nothing here yet.</p> : (
            <ul className="plain-list">{all.map((d) => <li key={d.id}><Link className="row-link" to={`/distributors/${d.id}`}><strong>{d.business_name}</strong><span className="muted">{d.dealer_ref} · {d.contact_name} · {d.locations.state}, {d.locations.city_lga}</span><Badge {...accountBadge[d.approval_status]} /></Link></li>)}</ul>
          )}
        </Load>
      </Work>
    </Page>
  )
}

const Account = ({ distributor: d, open }: Readonly<{ distributor: Distributor; open: readonly ListedOrder[] | null }>): ReactElement | null => {
  const [message, setMessage] = useState('')
  const [note, setNote] = useState('')
  const [asking, setAsking] = useState(false)
  const action = useAction(() => { setMessage(''); setNote('') })
  if (d.approval_status === 'pending') return <Work title="Account">{action.notice}<Link className="button button-start" to={`/applications?show=pending&id=${d.id}`}>Open application</Link></Work>
  if (d.approval_status === 'declined') return <Work title="Account">{action.notice}<Link className="button button-start" to={`/applications?show=declined&id=${d.id}`}>Open application</Link></Work>
  const closing = d.approval_status === 'approved'
  const check = (): boolean => {
    const missing = closing ? needed({ customer_message: message, internal_note: note }) : {}
    action.setErrors(missing)
    return Object.keys(missing).length === 0
  }
  return (
    <Work title={closing ? 'Close account' : 'Reopen account'}>
      {action.notice}
      <p className="muted">{closing ? 'Closing stops sign-in at once. Orders and history are kept.' : 'They cannot sign in, see prices or open invoices. Reopening clears every old way in; they use “Forgot password”.'}</p>
      <AreaInput label="Message to distributor (they will see this)" value={message} change={setMessage} disabled={action.busy || asking} error={say(action.errors, 'customer_message', 'Write a message for the distributor')} />
      <AreaInput label="Reason (admin only)" value={note} change={setNote} disabled={action.busy || asking} error={say(action.errors, 'internal_note', 'Write the reason')} />
      <Confirm action={closing ? 'Close account' : 'Reopen account'} confirm={closing ? 'Yes, close account' : 'Yes, reopen account'} destructive={closing} busy={action.busy} check={check} onOpen={setAsking}
        run={() => { action.run(acts.decide(closing ? 'close_distributor' : 'reopen_distributor', d.id, d.version, message, note)) }}>
        {closing
          ? <><p>Close <strong>{d.business_name}</strong>, {d.dealer_ref}. They are signed out at once and emailed: “{message}”</p>{open === null
            ? <p>The orders have not loaded, so open orders are not listed here. Check the Orders list before you close the account.</p>
            : open.length > 0 && <p>{open.length === 1 ? 'This open order stays' : 'These open orders stay'} in your queues: {open.map((o) => o.order_number).join(', ')}. If they paid but sent no receipt, reopen the account briefly so they can send it.</p>}</>
          : <p>Reopen <strong>{d.business_name}</strong>, {d.dealer_ref}. They are emailed{message.trim() === '' ? '' : `: “${message}”`}.</p>}
      </Confirm>
    </Work>
  )
}

const isOpen = (order: ListedOrder): boolean => order.status !== 'delivered' && order.status !== 'cancelled'

export const OrderRows = ({ orders }: Readonly<{ orders: readonly ListedOrder[] }>): ReactElement => (orders.length === 0 ? <p className="muted">Nothing here yet.</p> : (
  <ul className="plain-list">
    {orders.map((o) => <li key={o.id}><Link className="row-link" to={`/orders/${o.id}`}><strong>{o.order_number} · {o.invoice_number}</strong><span>{money(o.total_kobo)}</span><span className="badges"><Badge {...statusBadge(o.status, o.closure_kind === 'refunded')} />{o.overdue && <Badge words="Overdue" look="overdue" />}</span></Link></li>)}
  </ul>
))

export const DistributorPage = (): ReactElement => {
  const id = useParams()['id'] ?? ''
  const distributor = useDistributor(id)
  const orders = useOrders({ distributorId: id })
  const jobs = useJobs({ distributorId: id })
  const reviews = useReviews(id)
  const name = useNames()
  return (
    <Page title="Distributor" heading={distributor.data?.business_name ?? 'Distributor'}>
      <Link to="/distributors">← Distributors</Link>
      <Load query={distributor}>
        {(d) => d === null ? <Work><p>There is no such distributor.</p></Work> : (
          <div className="columns">
            <div className="stack">
              <Work title="Details"><Badge {...accountBadge[d.approval_status]} /><DistributorFacts distributor={d} />{d.status_message !== null && <p>They are told: “{d.status_message}”</p>}<Matches id={d.id} /></Work>
              <Work title="Orders"><Load query={orders}>{(list) => <OrderRows orders={list} />}</Load></Work>
              <Work title="Emails"><Load query={jobs}>{(list) => <Emails jobs={list} />}</Load></Work>
            </div>
            <div className="stack">
              <Account distributor={d} open={orders.isSuccess ? orders.data.filter(isOpen) : null} />
              <Work title="Decisions">
                <Load query={reviews}>
                  {(list) => list.length === 0 ? <p className="muted">Nothing here yet.</p> : <ul className="plain-list">{list.map((r) => <li key={r.id} className="event"><strong>{r.outcome[0]?.toUpperCase()}{r.outcome.slice(1)}</strong><span className="muted">{name(r.by)} · {lagosTime(r.at)}</span>{r.customer_message !== null && <span>Distributor sees: {r.customer_message}</span>}{r.internal_note !== null && <span>Admin only: {r.internal_note}</span>}</li>)}</ul>}
                </Load>
              </Work>
            </div>
          </div>
        )}
      </Load>
    </Page>
  )
}
