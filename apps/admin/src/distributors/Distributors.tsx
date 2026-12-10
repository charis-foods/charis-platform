import { Badge } from '@charis/shared/components/Badge'
import { Confirm } from '@charis/shared/components/Confirm'
import { lagosTime } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import { statusBadge } from '@charis/shared/lib/status'
import { useEffect, useState, type ReactElement, type ReactNode, type SubmitEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { accountBadge, DistributorFacts, Matches } from '../applications/Applications'
import { acts, useDistributor, useDistributors, useJobs, useNames, useOrders, useReviews, type Distributor, type ListedOrder } from '../data'
import { outletActs, problemWords, useLinks, type Links } from '../outlets/data'
import { needed, say } from '../ui/check'
import { Emails } from '../ui/Emails'
import { AreaInput, Facts, TextInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { useForfeitPreview } from '../supermarkets/data'
import { DistributorSupermarkets } from '../supermarkets/Payouts'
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

const HiddenShops = ({ links }: Readonly<{ links: Links }>): ReactElement | null => {
  const action = useAction()
  if (links.hidden_on_close.length === 0) return null
  return (
    <div className="stack">
      {action.notice}
      <p>Shops hidden when this account closed:</p>
      <ul className="plain-list">{links.hidden_on_close.map((o) => (
        <li key={o.id} className="queue-row">
          <span className="email-words"><Link to={`/outlets/${o.id}`}>{o.name ?? 'No name'}{o.branch_label === null ? '' : `, ${o.branch_label}`}</Link><span className="muted">{[o.area, o.town].filter((part) => part !== null).join(', ')}</span>
            {o.problems.map((p) => <span key={p} className="field-error">{problemWords[p]} Open the outlet to fix it.</span>)}</span>
          <button type="button" className="button button-secondary" disabled={action.busy} onClick={() => { action.run(outletActs.publish(o.id, o.version)) }}>Publish {o.name} on website</button>
        </li>
      ))}</ul>
    </div>
  )
}

const Account = ({ distributor: d, open }: Readonly<{ distributor: Distributor; open: readonly ListedOrder[] | null }>): ReactElement | null => {
  const [message, setMessage] = useState('')
  const [note, setNote] = useState('')
  const [draft, setDraft] = useState<Readonly<{ closing: boolean; submit: Parameters<ReturnType<typeof useAction>['run']>[0]; summary: ReactNode }> | null>(null)
  const [shops, setShops] = useState<'hide' | 'leave' | ''>('')
  const links = useLinks(d.id)
  const forfeit = useForfeitPreview(d.id)
  const action = useAction(() => { setMessage(''); setNote(''); setShops('') })
  const changed = action.result?.result === 'outlets_changed'
  useEffect(() => { if (changed) setShops('') }, [changed])
  if (d.approval_status === 'pending') return <Work title="Account">{action.notice}<Link className="button button-start" to={`/applications?show=pending&id=${d.id}`}>Open application</Link></Work>
  if (d.approval_status === 'declined') return <Work title="Account">{action.notice}<Link className="button button-start" to={`/applications?show=declined&id=${d.id}`}>Open application</Link></Work>
  const closing = d.approval_status === 'approved'
  const ready = !closing || (links.isSuccess && forfeit.isSuccess)
  const linked = links.data?.published ?? []
  const asking = draft !== null
  const confirmClose = draft?.closing ?? closing
  const check = (): boolean => {
    const missing = { ...(closing ? needed({ customer_message: message, internal_note: note }) : {}), ...(closing && linked.length > 0 && shops === '' ? { shops: 'required' } : {}) }
    action.setErrors(missing)
    return Object.keys(missing).length === 0 && ready
  }
  return (
    <Work title={confirmClose ? 'Close account' : 'Reopen account'}>
      {action.notice}
      <p className="muted">{confirmClose ? 'Closing stops sign-in at once. Orders and history are kept.' : 'They cannot sign in, see prices or open invoices. Reopening clears every old way in; they use “Forgot password”.'}</p>
      <AreaInput label="Message to distributor (they will see this)" value={message} change={setMessage} disabled={action.busy || asking} error={say(action.errors, 'customer_message', 'Write a message for the distributor')} />
      <AreaInput label="Reason (admin only)" value={note} change={setNote} disabled={action.busy || asking} error={say(action.errors, 'internal_note', 'Write the reason')} />
      {closing && linked.length > 0 && (
        <fieldset className="field">
          <legend>Shops on Where To Buy linked to this account: {linked.map((o) => [o.name, o.area].filter((part) => part !== null).join(' (') + (o.area === null ? '' : ')')).join(', ')}</legend>
          <label className="check"><input type="radio" name="linked-shops" checked={shops === 'hide'} disabled={action.busy || asking} onChange={() => { setShops('hide') }} /><span>Hide these shops from the website</span></label>
          <label className="check"><input type="radio" name="linked-shops" checked={shops === 'leave'} disabled={action.busy || asking} onChange={() => { setShops('leave') }} /><span>Leave them on the website</span></label>
          {say(action.errors, 'shops', 'x') !== undefined && <span className="field-error">Choose what happens to these shops</span>}
        </fieldset>
      )}
      {closing && links.isPending && <p className="muted">Checking for shops on Where To Buy linked to this account…</p>}
      {closing && forfeit.isPending && <p className="muted" role="status">Checking the supermarket shares that closing would forfeit…</p>}
      {closing && links.isError && <p className="panel panel-error" role="alert">The shops linked to this account could not be loaded, so the account cannot be closed yet. <button type="button" className="button button-secondary" onClick={() => { void links.refetch() }}>Try again</button></p>}
      {closing && forfeit.isError && <p className="panel panel-error" role="alert">The supermarket shares that closing would forfeit could not be loaded, so the account cannot be closed yet. <button type="button" className="button button-secondary" onClick={() => { void forfeit.refetch() }}>Try again</button></p>}
      {!closing && links.data !== undefined && <HiddenShops links={links.data} />}
      <Confirm action={confirmClose ? 'Close account' : 'Reopen account'} confirm={confirmClose ? 'Yes, close account' : 'Yes, reopen account'} destructive={confirmClose} busy={action.busy} disabled={!ready} check={check}
        onOpen={(show) => {
          if (!show) { setDraft(null); return }
          const submit = closing
            ? acts.close(d.id, d.version, message, note, shops === 'hide', linked.map((o) => o.id), forfeit.data?.total_kobo ?? null)
            : acts.decide('reopen_distributor', d.id, d.version, message, note)
          const summary = closing
            ? <><p>Close <strong>{d.business_name}</strong>, {d.dealer_ref}. They are signed out at once and emailed: “{message}”</p>{forfeit.data !== undefined && forfeit.data.count > 0 && <p>Closing forfeits {forfeit.data.count} unpaid supermarket {forfeit.data.count === 1 ? 'share' : 'shares'}, {money(forfeit.data.total_kobo)}. They stay Charis's unless restored.</p>}{linked.length > 0 && <p>Their {linked.length === 1 ? 'shop' : `${String(linked.length)} shops`} on Where To Buy will be {shops === 'hide' ? 'hidden from the website' : 'left on the website'}.</p>}{open === null
              ? <p>The orders have not loaded, so open orders are not listed here. Check the Orders list before you close the account.</p>
              : open.length > 0 && <p>{open.length === 1 ? 'This open order stays' : 'These open orders stay'} in your queues: {open.map((o) => o.order_number).join(', ')}. If they paid but sent no receipt, reopen the account briefly so they can send it.</p>}</>
            : <p>Reopen <strong>{d.business_name}</strong>, {d.dealer_ref}. They are emailed{message.trim() === '' ? '' : `: “${message}”`}.</p>
          setDraft({ closing, submit, summary })
        }}
        run={() => { if (draft !== null) action.run(draft.submit) }}>
        {draft?.summary}
      </Confirm>
    </Work>
  )
}

const reviewWords: Readonly<Record<'approved' | 'declined' | 'closed' | 'reopened', string>> = { approved: 'Approved', declined: 'Declined', closed: 'Account closed', reopened: 'Account reopened' }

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
          <div key={d.id} className="columns">
            <div className="stack">
              <Work title="Details"><Badge {...accountBadge[d.approval_status]} /><DistributorFacts distributor={d} /><Facts rows={[['Trusted number for payouts', d.trusted_phone === null ? 'None yet' : `${d.trusted_phone}, set ${lagosTime(d.trusted_phone_set_at ?? d.updated_at)} WAT (${d.trusted_phone_reason ?? 'no reason saved'})`]]} />{d.trusted_phone !== null && d.trusted_phone !== d.phone && <p>Their phone on file is now {d.phone}. Charis still calls {d.trusted_phone} before paying them.</p>}{d.status_message !== null && <p>They are told: “{d.status_message}”</p>}<Matches id={d.id} /></Work>
              <Work title="Orders"><Load query={orders}>{(list) => <OrderRows orders={list} />}</Load></Work>
              <Work title="Emails"><Load query={jobs}>{(list) => <Emails jobs={list} />}</Load></Work>
              <DistributorSupermarkets distributor={d.id} open={d.approval_status === 'approved'} />
            </div>
            <div className="stack">
              <Account distributor={d} open={orders.isSuccess ? orders.data.filter(isOpen) : null} />
              <Work title="Decisions">
                <Load query={reviews}>
                  {(list) => list.length === 0 ? <p className="muted">Nothing here yet.</p> : <ul className="plain-list">{list.map((r) => <li key={r.id} className="event"><strong>{reviewWords[r.outcome]}</strong><span className="muted">{name(r.by)} · {lagosTime(r.at)}</span>{r.customer_message !== null && <span>Distributor sees: {r.customer_message}</span>}{r.internal_note !== null && <span>Admin only: {r.internal_note}</span>}</li>)}</ul>}
                </Load>
              </Work>
            </div>
          </div>
        )}
      </Load>
    </Page>
  )
}
