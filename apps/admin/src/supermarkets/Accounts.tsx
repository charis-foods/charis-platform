import { Badge } from '@charis/shared/components/Badge'
import { Confirm } from '@charis/shared/components/Confirm'
import { CopyButton } from '@charis/shared/components/CopyButton'
import { Filters, FormRow, RowActions } from '@charis/shared/components/Layout'
import { lagosDay, shortDate, today } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import { useState, type ReactElement } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { CustomerPrices, type Owner } from '../products/CustomerPrices'
import { useOwnPrices, type Own } from '../products/data'
import { saveBlob } from '../files'
import { DateInput, Facts, SelectInput, TextInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { Page, Work } from '../ui/Page'
import { branchName, phoneShown, send, useApprovedDistributors, useSmDistributorOrders, useSmAccount, useSmAccounts, useSmBranches, useSmStatement, useSmUnlinks, type SmAccount, type SmBranch, type SmStatement, type SmUnlink } from './data'
import { OrderList } from './Orders'
import { Actions, Panel, useToggle } from './Panel'
import { fieldError, useRun } from './run'
import { SmNav } from './SmNav'

export const Accounts = (): ReactElement => {
  const [text, setText] = useState('')
  const [shown, setShown] = useState('')
  const list = useSmAccounts(shown)
  return (
    <Page title="Supermarkets that buy from Charis" action={<Link className="button" to="/outlets/new?type=supermarket">+ Add a supermarket</Link>}>
      <SmNav />
      <p className="lead">A supermarket is a shop in Outlets. To bill a shop already there, open it in Outlets and tick Buys from Charis.</p>
      <section className="work-panel" aria-label="Supermarkets">
        <Filters onSubmit={() => { setShown(text) }}>
          <TextInput label="Search name or reference" type="search" value={text} change={setText} />
          <button type="submit" className="button button-secondary">Search</button>
          {shown !== '' && <button type="button" className="button-link" onClick={() => { setText(''); setShown('') }}>Clear</button>}
        </Filters>
        <Load query={list}>
          {(accounts) => accounts.length === 0 ? <p className="muted">No supermarkets buy from Charis yet.</p> : (
            <>
              <div className="table-scroll table-scope">
                <table className="table table-cards table-wide">
                  <caption className="visually-hidden">Supermarkets</caption>
                  <thead><tr><th scope="col">Supermarket</th><th scope="col">Who pays</th><th scope="col">State</th><th scope="col">Last order</th><th scope="col" className="num">Owes</th><th scope="col">Status</th></tr></thead>
                  <tbody>
                    {accounts.map((a) => {
                      const pays = a.billing_mode === 'head_office' ? `Head office pays · ${String(a.branch_count)} branches` : 'Branch pays'
                      return (
                        <tr key={a.id}>
                          <td className="card-name">
                            <Link className="name" to={`/supermarkets/accounts/${a.id}`}>{a.name}</Link>
                            <span className="second-line card-hide">{a.account_ref}</span>
                            <span className="card-line">{a.account_ref} · {pays} · Owes {money(a.owed_kobo)}</span>
                          </td>
                          <td>{pays}</td>
                          <td>{a.state}</td>
                          <td className="nowrap">{a.last_order_at === null ? <span className="muted">None</span> : lagosDay(a.last_order_at)}</td>
                          <td className="num">{money(a.owed_kobo)}</td>
                          <td className="card-status"><Badge words={a.status === 'active' ? 'Active' : 'Closed'} look={a.status === 'active' ? 'confirmed' : 'cancelled'} /></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <div className="table-foot"><span>{accounts.length === 1 ? '1 supermarket' : `${String(accounts.length)} supermarkets`} · Owed {money(accounts.reduce((sum, a) => sum + a.owed_kobo, 0))}</span></div>
            </>
          )}
        </Load>
      </section>
    </Page>
  )
}

export const AccountNew = (): ReactElement => <Navigate to="/outlets/new?type=supermarket" replace />

const forfeitWords = (name: string, count: number, kobo: number): string => `${name}'s ${String(count)} unpaid ${count === 1 ? 'share' : 'shares'} on this branch, ${money(kobo)}, ${count === 1 ? 'is' : 'are'} forfeited to Charis. Shares already paid out are not affected.`

const useForfeit = (b: SmBranch): Readonly<{ ready: boolean; failed: boolean; count: number; kobo: number }> => {
  const orders = useSmDistributorOrders(b.distributor_id)
  const unpaid = (orders.data ?? []).filter((o) => o.outlet_id === b.outlet_id && o.share_kobo > o.paid_out_kobo + o.settled_kobo && o.forfeited_closed_at === null && o.forfeited_unlinked_at === null && o.written_off_at === null && o.status !== 'cancelled')
  return { ready: b.distributor_id === null || orders.isSuccess, failed: orders.isError, count: unpaid.length, kobo: unpaid.reduce((sum, o) => sum + o.share_kobo - o.paid_out_kobo - o.settled_kobo, 0) }
}

const BranchRow = ({ branch: b }: Readonly<{ branch: SmBranch }>): ReactElement => {
  const distributors = useApprovedDistributors()
  const [to, setTo] = useState(b.distributor_id ?? '')
  const [reason, setReason] = useState('')
  const [changeLink, setChangeLink] = useState<Readonly<{ next: string | null; name: string; reason: string; version: number; forfeiture: string | null; kobo: number | null }> | null>(null)
  const link = useRun((reply) => (reply.forfeited ?? 0) > 0 ? `Link changed. ${String(reply.forfeited)} unpaid ${reply.forfeited === 1 ? 'share' : 'shares'} forfeited, ${money(reply.forfeited_kobo ?? 0)}.` : 'Link changed.')
  const shownForfeit = useForfeit(b)
  const shop = branchName(b.name, b.branch_label)
  const change = useToggle('Change', `Change who earns on ${shop}`)
  const earns = b.distributor_id === null ? 'None' : b.distributor_status === 'approved' ? b.distributor_name : `${b.distributor_name ?? ''}: account closed, link another`
  const where = b.outlet_status === 'published' ? 'Published' : b.outlet_status === 'draft' ? 'Draft' : 'Hidden'
  const openLinkChange = (open: boolean): void => {
    if (!open) { setChangeLink(null); return }
    const name = distributors.data?.find((d) => d.id === to)?.business_name ?? b.distributor_name ?? 'the selected distributor'
    const forfeiture = b.distributor_id === null || to === b.distributor_id ? null : shownForfeit.count === 0
      ? 'No unpaid shares on this branch are forfeited.'
      : forfeitWords(b.distributor_name ?? 'The old distributor', shownForfeit.count, shownForfeit.kobo)
    setChangeLink({ next: to === '' ? null : to, name, reason, version: b.version, forfeiture, kobo: b.distributor_id === null ? null : shownForfeit.kobo })
  }
  return (
    <>
      <tr>
        <td className="card-name">
          <Link className="name" to={`/outlets/${b.outlet_id}`}>{shop}</Link>
          <span className="second-line card-hide">{b.town ?? ''}</span>
          <span className="card-line">{b.town ?? ''} · Earns: {earns} · Owes {money(b.owed_kobo)}</span>
          {b.incomplete && <span className="field-error">The shop needs a name, town and street address before it can take orders. Add them in Outlets.</span>}
        </td>
        <td>{where}</td>
        <td className="num">{b.order_count}</td>
        <td className="num">{money(b.owed_kobo)}</td>
        <td>{earns}</td>
        <RowActions>{change.trigger}</RowActions>
      </tr>
      <tr className="row-form" hidden={!change.shown}><td colSpan={6}>{change.body(<>
        <FormRow>
          <SelectInput label="Earns on orders" value={to} change={setTo} options={[['', 'None'], ...(b.distributor_id !== null && b.distributor_status !== 'approved' ? [[b.distributor_id, `${b.distributor_name ?? ''} (account closed)`] as const] : []), ...(distributors.data ?? []).map((d) => [d.id, `${d.business_name} (${d.dealer_ref})`] as const)]} />
          <TextInput label="Reason" value={reason} change={setReason} error={fieldError(link.errors, 'reason')} />
        </FormRow>
        {!shownForfeit.ready && <p role="status">{shownForfeit.failed ? 'The unpaid shares could not be loaded. Reload the page before changing this link.' : 'Checking the unpaid shares on this branch…'}</p>}
        {link.panel}
        <Confirm action="Change link" confirm="Yes, change it" busy={link.busy} disabled={!shownForfeit.ready} check={() => true}
          onOpen={openLinkChange}
          run={() => { if (changeLink !== null) link.go(() => send('set_branch_distributor', { outlet_id: b.outlet_id, distributor_id: changeLink.next, reason: changeLink.reason, expected_version: changeLink.version, shown_forfeit_kobo: changeLink.kobo })) }}>
          {changeLink !== null && <>
            <p>{changeLink.next === null ? 'New orders will earn no distributor share.' : `New orders will earn for ${changeLink.name}.`}</p>
            {changeLink.forfeiture !== null && <p>{changeLink.forfeiture}</p>}
          </>}
        </Confirm>
      </>)}</td></tr>
    </>
  )
}

const UnlinkRow = ({ u }: Readonly<{ u: SmUnlink }>): ReactElement => {
  const [reason, setReason] = useState('')
  const run = useRun('Shares restored.')
  const restore = useToggle('Restore shares', `Restore shares unlinked from ${u.distributor_name} on ${lagosDay(u.at)}`)
  return (
    <>
      <tr>
        <td className="card-name"><strong>{u.distributor_name}</strong><span className="second-line card-hide">Unlinked {lagosDay(u.at)}</span><span className="card-line">Unlinked {lagosDay(u.at)}: {String(u.forfeited_count)} shares, {money(u.forfeited_kobo)}, forfeited.</span></td>
        <td className="nowrap">{lagosDay(u.at)}</td>
        <td className="num">{u.forfeited_count}</td>
        <td className="num">{money(u.forfeited_kobo)}</td>
        <RowActions>{restore.trigger}</RowActions>
      </tr>
      <tr className="row-form" hidden={!restore.shown}><td colSpan={5}>{restore.body(<>
        <TextInput label="Reason for restoring" value={reason} change={setReason} error={fieldError(run.errors, 'reason')} />
        {run.panel}
        <Confirm action="Restore shares" confirm="Yes, restore" busy={run.busy} check={() => true}
          run={() => { run.go(() => send('restore_unlinked_shares', { outlet_id: u.outlet_id, unlink_event_id: u.event_id, reason })) }}>
          <p>{u.distributor_name} will be paid these shares once each supermarket has paid. The branch's current link is not changed.</p>
        </Confirm>
      </>)}</td></tr>
    </>
  )
}

const Unlinks = ({ account }: Readonly<{ account: string }>): ReactElement | null => {
  const unlinks = useSmUnlinks(account)
  const list = (unlinks.data ?? []).filter((u) => u.forfeited_count > 0)
  if (list.length === 0) return null
  return (
    <Work title="Past unlinks">
      <table className="table table-cards">
        <caption className="visually-hidden">Past unlinks</caption>
        <thead><tr><th scope="col">Unlinked from</th><th scope="col">Date</th><th scope="col" className="num">Shares forfeited</th><th scope="col" className="num">Amount</th><th scope="col" className="row-actions"><span className="visually-hidden">Actions</span></th></tr></thead>
        <tbody>{list.map((u) => <UnlinkRow key={u.event_id} u={u} />)}</tbody>
      </table>
    </Work>
  )
}

const balanceWords = (k: number): string => (k < 0 ? `${money(-k)} owed` : k > 0 ? `${money(k)} credit` : money(0))
const chargeWords = (k: number): string => (k === 0 ? '' : k < 0 ? `Credit ${money(-k)}` : money(k))

const csvCell = (value: string): string => `"${value.replace(/"/g, '""')}"`
const branchCell = (value: string): string => /^[=+\-@\t\r]/.test(value) ? `'${value}` : value

const statementCsv = (s: SmStatement): string => [
  ['Date', 'What', 'Invoice', 'Branch', 'Reference', 'Charge', 'Payment', 'Balance'],
  ...(s.opening_kobo === null ? [] : [['', 'Balance brought forward', '', '', '', '', '', balanceWords(s.opening_kobo)]]),
  ...s.rows.map((r) => [lagosDay(r.at), r.what, r.invoice_number, branchCell(r.branch_label ?? r.branch ?? ''), r.reference ?? '', chargeWords(r.charge_kobo), r.payment_kobo === 0 ? '' : money(r.payment_kobo), balanceWords(r.balance_kobo)]),
].map((row) => row.map(csvCell).join(',')).join('\r\n')

const Statement = ({ account: a }: Readonly<{ account: SmAccount }>): ReactElement => {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const statement = useSmStatement(a.id, from, to)
  const period = from === '' && to === '' ? 'All dates' : `${from === '' ? 'The start' : shortDate(from)} to ${to === '' ? shortDate(today()) : shortDate(to)}`
  return (
    <Work title="Statement">
      <div className="no-print"><Filters label="Statement dates"><DateInput label="From" value={from} change={setFrom} /><DateInput label="To" value={to} change={setTo} /></Filters></div>
      <Load query={statement}>
        {(s) => (
          <div className="print-area stack">
            <div className="actions no-print">
              <button type="button" className="button-link" onClick={() => { window.print() }}>Print statement</button>
              <button type="button" className="button-link" onClick={() => { saveBlob(new Blob([`\uFEFF${statementCsv(s)}`], { type: 'text/csv;charset=utf-8' }), `${a.account_ref}-statement.csv`) }}>Download statement (CSV)</button>
            </div>
            <div className="print-only">
              <h2>Statement for {a.name}</h2>
              <p>Account reference {a.account_ref} · {period} · Printed {shortDate(today())}</p>
            </div>
            <div className="table-scroll table-scope" tabIndex={0} role="region" aria-label="Statement table">
              <table className="table table-cards table-wide">
                <caption className="visually-hidden">Account statement</caption>
                <thead><tr><th scope="col">Date</th><th scope="col">What</th><th scope="col">Invoice</th><th scope="col">Branch</th><th scope="col">Reference</th><th scope="col" className="num">Charge</th><th scope="col" className="num">Payment</th><th scope="col" className="num">Balance</th></tr></thead>
                <tbody>
                  {s.opening_kobo !== null && <tr><td className="card-name" colSpan={7}><strong>Balance brought forward</strong><span className="card-line">{balanceWords(s.opening_kobo)}</span></td><td className="num" data-label="Balance">{balanceWords(s.opening_kobo)}</td></tr>}
                  {s.rows.map((r, n) => {
                    const charge = chargeWords(r.charge_kobo)
                    const paid = r.payment_kobo === 0 ? '' : money(r.payment_kobo)
                    return (
                      <tr key={`${r.at}-${String(n)}`}>
                        <td className="nowrap card-hide" data-label="Date">{lagosDay(r.at)}</td>
                        <td className="card-name" data-label="What"><strong>{r.what}</strong><span className="card-line">{lagosDay(r.at)} · {r.invoice_number}{r.reference === null ? '' : ` · ${r.reference}`}{charge === '' ? '' : ` · Charge ${charge}`}{paid === '' ? '' : ` · Paid ${paid}`} · Balance {balanceWords(r.balance_kobo)}</span></td>
                        <td className="nowrap" data-label="Invoice">{r.invoice_number}</td>
                        <td data-label="Branch">{r.branch_label ?? r.branch ?? ''}</td>
                        <td data-label="Reference">{r.reference ?? ''}</td>
                        <td className="num" data-label="Charge">{charge}</td>
                        <td className="num" data-label="Payment">{paid}</td>
                        <td className="num" data-label="Balance">{balanceWords(r.balance_kobo)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            {s.rows.length === 0 && <p className="muted">Nothing in these dates.</p>}
          </div>
        )}
      </Load>
    </Work>
  )
}

const CloseAccount = ({ account: a }: Readonly<{ account: SmAccount }>): ReactElement => {
  const [reason, setReason] = useState('')
  const run = useRun(a.status === 'active' ? 'Account closed.' : 'Account reopened.')
  return (
    <Panel title={a.status === 'active' ? 'Close account' : 'Reopen account'}>
      <TextInput label="Reason" value={reason} change={setReason} error={fieldError(run.errors, 'reason')} />
      {run.panel}
      <Confirm action={a.status === 'active' ? 'Close account' : 'Reopen account'} confirm="Yes" destructive={a.status === 'active'} busy={run.busy} check={() => true}
        run={() => { run.go(() => send(a.status === 'active' ? 'close_sm_account' : 'reopen_sm_account', { id: a.id, expected_version: a.version, reason })) }}>
        <p>{a.status === 'active' ? 'A closed account takes no new orders. Its history stays.' : 'The account can take orders again.'}</p>
      </Confirm>
    </Panel>
  )
}

const linkedOf = (list: readonly SmBranch[]): Readonly<{ id: string; name: string }> | null => {
  const ids = [...new Set(list.map((b) => b.distributor_id))]
  const first = list[0]
  return ids.length === 1 && first !== undefined && first.distributor_id !== null && first.distributor_status === 'approved' ? { id: first.distributor_id, name: first.distributor_name ?? 'The linked distributor' } : null
}

const accountOwner = (a: SmAccount, list: readonly SmBranch[], own: readonly Own[]): Owner => {
  const shopOwn = own.filter((o) => o.outlet_id !== null && list.some((b) => b.outlet_id === o.outlet_id))
  return { type: 'account', id: a.id, name: a.name, headOffice: a.billing_mode === 'head_office', shops: list.length, ownShops: { shops: new Set(shopOwn.map((o) => o.outlet_id)).size, sizes: new Set(shopOwn.map((o) => o.variant_id)).size }, linked: linkedOf(list) }
}

// DESIGN §P3a: a shop billed to a head office can have its own prices (PRD AC-78.3).
const ShopPrices = ({ account, branches, own }: Readonly<{ account: SmAccount; branches: readonly SmBranch[]; own: readonly Own[] }>): ReactElement | null => {
  const [chosen, setChosen] = useState<string | null>(null)
  if (branches.length === 0) return null
  const shop = branches.find((b) => b.outlet_id === chosen)
  return (
    <>
      <Work title="Shop prices">
        <p className="muted">Each shop pays {account.name}&apos;s prices unless you give it its own price for a size.</p>
        <ul className="plain-list shop-prices">
          {branches.map((b) => {
            const sizes = new Set(own.filter((o) => o.outlet_id === b.outlet_id).map((o) => o.variant_id)).size
            const name = branchName(b.name, b.branch_label)
            return (
              <li key={b.outlet_id}>
                <strong>{name}</strong>
                <span className="muted">{sizes === 0 ? 'Head office prices' : `Own price: ${String(sizes)} ${sizes === 1 ? 'size' : 'sizes'}`}</span>
                <button type="button" className="button button-secondary" aria-pressed={chosen === b.outlet_id} onClick={() => { setChosen(chosen === b.outlet_id ? null : b.outlet_id) }}>{chosen === b.outlet_id ? 'Close' : 'Set prices'}<span className="visually-hidden"> for {name}</span></button>
              </li>
            )
          })}
        </ul>
      </Work>
      {shop !== undefined && <CustomerPrices key={shop.outlet_id} owner={{ type: 'shop', id: shop.outlet_id, name: branchName(shop.name, shop.branch_label), account: { id: account.id, name: account.name }, linked: linkedOf([shop]) }} />}
    </>
  )
}

export const AccountPage = (): ReactElement => {
  const { id = '' } = useParams()
  const account = useSmAccount(id)
  const branches = useSmBranches(id)
  const [search, setSearch] = useSearchParams()
  const tabs = ['branches', 'statement', 'orders', 'prices'] as const
  const tab = tabs.find((t) => t === search.get('tab')) ?? 'branches'
  const setTab = (t: (typeof tabs)[number]): void => { setSearch(t === 'branches' ? {} : { tab: t }, { replace: true }) }
  const own = useOwnPrices()
  const back = { to: '/supermarkets/accounts', words: 'All supermarkets' }
  return (
    <Load query={account}>
      {(a) => a === null ? <Page title="Account not found" back={back}><Work><p>Check the address.</p></Work></Page> : (
        <Page title={a.name} back={back}>
          <section className="work-panel">
            <div className="sm-inline"><span>Reference {a.account_ref}</span><CopyButton label="Copy reference" value={a.account_ref} /></div>
            <p>{a.billing_mode === 'head_office' ? 'Head office pays' : 'Branch pays'} · {a.status === 'active' ? 'Active' : 'Closed'}</p>
            <dl className="totals">
              <div><dt>Delivered, unpaid</dt><dd>{money(a.owed_kobo)}</dd></div>
              <div><dt>Charis owes (credit)</dt><dd>{money(a.credit_kobo)}</dd></div>
              <div><dt>Balance</dt><dd>{a.balance_kobo < 0 ? `${money(-a.balance_kobo)} owed` : a.balance_kobo > 0 ? `${money(a.balance_kobo)} credit` : 'Nothing owed'}</dd></div>
            </dl>
            {a.balance_kobo !== 0 && <p className="muted">{a.balance_kobo < 0 ? `${a.name} owes ${money(-a.balance_kobo)}.` : `Charis owes ${money(a.balance_kobo)} (credit).`}</p>}
            <Facts rows={[['Billing contact', a.contact_name ?? 'None'], ['Phone', a.phone_e164 === null ? 'None' : phoneShown(a.phone_e164)], ['Email', a.email ?? 'None'], ['Billing address', `${a.billing_address}, ${a.state}`], ['Internal note (staff only)', a.internal_note ?? 'None']]} />
            <Actions label="Account actions"><CloseAccount account={a} /></Actions>
          </section>
          <div className="tabs" role="group" aria-label="Account sections">
            {tabs.map((t) => <button key={t} type="button" className="chip" aria-pressed={tab === t} onClick={() => { setTab(t) }}>{{ branches: 'Shops', statement: 'Statement', orders: 'Orders', prices: 'Prices' }[t]}</button>)}
          </div>
          {tab === 'branches' && (
            <>
              <Work title="Shops billed here">
                <p className="muted">To add a shop, change billing details or stop a shop buying from Charis, open the shop in Outlets.</p>
                <Load query={branches}>{(list) => list.length === 0 ? <p className="muted">No shops yet.</p> : (
                  <div className="table-scroll table-scope">
                    <table className="table table-cards table-wide">
                      <caption className="visually-hidden">Shops billed here</caption>
                      <thead><tr><th scope="col">Shop</th><th scope="col">On Where To Buy</th><th scope="col" className="num">Orders</th><th scope="col" className="num">Owes</th><th scope="col">Earns on orders</th><th scope="col" className="row-actions"><span className="visually-hidden">Actions</span></th></tr></thead>
                      <tbody>{list.map((b) => <BranchRow key={b.outlet_id} branch={b} />)}</tbody>
                    </table>
                  </div>
                )}</Load>
              </Work>
              {a.billing_mode === 'head_office' && <Load query={branches}>{(list) => <ShopPrices account={a} branches={list} own={own.data ?? []} />}</Load>}
              <Unlinks account={a.id} />
            </>
          )}
          {tab === 'prices' && <Load query={branches}>{(list) => <CustomerPrices owner={accountOwner(a, list, own.data ?? [])} />}</Load>}
          {tab === 'statement' && <Statement account={a} />}
          {tab === 'orders' && <Work title="Orders"><OrderList filter={{ tab: 'all', text: '', state: '', distributor: '', account: a.id }} /></Work>}
        </Page>
      )}
    </Load>
  )
}
