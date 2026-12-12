import { Confirm } from '@charis/shared/components/Confirm'
import { CopyButton } from '@charis/shared/components/CopyButton'
import { lagosDay, shortDate, today } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import { useState, type ReactElement, type SubmitEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { saveBlob } from '../files'
import { AreaInput, DateInput, Facts, SelectInput, TextInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { Page, Work } from '../ui/Page'
import { useOutlet, useOutletAccount, useUnlinkedSupermarkets, type Outlet } from '../outlets/data'
import { branchName, phoneShown, send, useApprovedDistributors, useSmDistributorOrders, useOutletChoices, useSmAccount, useSmAccounts, useSmBranches, useSmStatement, useSmUnlinks, useStates, type SmAccount, type SmBranch, type SmStatement } from './data'
import { OrderList } from './Orders'
import { fieldError, useRun } from './run'
import { SmNav } from './SmNav'

export const Accounts = (): ReactElement => {
  const [text, setText] = useState('')
  const [shown, setShown] = useState('')
  const list = useSmAccounts(shown)
  return (
    <Page title="Supermarket accounts">
      <SmNav />
      <div className="actions"><Link className="button button-start" to="/supermarkets/accounts/new">+ New account</Link></div>
      <Work>
        <form className="search" role="search" onSubmit={(event: SubmitEvent) => { event.preventDefault(); setShown(text) }}>
          <TextInput label="Search name or reference" type="search" value={text} change={setText} />
          <button type="submit" className="button button-secondary">Search</button>
        </form>
        <Load query={list}>
          {(accounts) => accounts.length === 0 ? <p className="muted">No accounts yet.</p> : (
            <ul className="plain-list">
              {accounts.map((a) => (
                <li key={a.id}>
                  <Link className="row-link" to={`/supermarkets/accounts/${a.id}`}>
                    <strong>{a.name}</strong>
                    <span className="muted">{a.account_ref} · {a.billing_mode === 'head_office' ? `Head office pays · ${String(a.branch_count)} branches` : 'Branch pays'} · {a.state}</span>
                    <span>Owes {money(a.owed_kobo)}{a.last_order_at === null ? '' : ` · Last order ${lagosDay(a.last_order_at)}`} · {a.status === 'active' ? 'Active' : 'Closed'}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Load>
      </Work>
      <UnlinkedShops />
    </Page>
  )
}

const UnlinkedShops = (): ReactElement => {
  const shops = useUnlinkedSupermarkets()
  return (
    <Load query={shops}>
      {(found) => found.length === 0 ? <></> : (
        <Work>
          <section aria-labelledby="unlinked-shops">
            <h2 id="unlinked-shops">Supermarket shops not on an account yet</h2>
            <p className="muted">These shops are in Outlets as supermarkets, but Charis has no account for them. Create one only for a shop that buys from Charis.</p>
            <ul className="plain-list">
              {found.map((s) => (
                <li key={s.id} className="setting-row">
                  <span><strong>{branchName(s.name ?? 'Unnamed shop', s.branch_label)}</strong> <span className="muted">{s.town_name ?? 'no town'}{s.state === null ? '' : `, ${s.state}`} · {s.status === 'published' ? 'On Where To Buy' : s.status === 'draft' ? 'Draft' : 'Hidden'}</span></span>
                  <Link className="button button-secondary" to={`/supermarkets/accounts/new?outlet=${s.id}`}>Create account</Link>
                </li>
              ))}
            </ul>
          </section>
        </Work>
      )}
    </Load>
  )
}

type Fields = Readonly<{ name: string; billing_mode: string; contact_name: string; phone: string; email: string; billing_address: string; state: string; internal_note: string }>
const blank: Fields = { name: '', billing_mode: 'branch', contact_name: '', phone: '', email: '', billing_address: '', state: '', internal_note: '' }
const fieldsOf = (a: SmAccount): Fields => ({ name: a.name, billing_mode: a.billing_mode, contact_name: a.contact_name, phone: phoneShown(a.phone_e164), email: a.email ?? '', billing_address: a.billing_address, state: a.state, internal_note: a.internal_note ?? '' })

const fromShop = (o: Outlet): Fields => ({ ...blank, name: o.name ?? '', phone: phoneShown(o.phone_e164), billing_address: o.address ?? '', state: o.state ?? '' })

const AccountForm = ({ account, shop = null }: Readonly<{ account: SmAccount | null; shop?: Outlet | null }>): ReactElement => {
  const navigate = useNavigate()
  const states = useStates()
  const [f, setF] = useState<Fields>(account !== null ? fieldsOf(account) : shop !== null ? fromShop(shop) : blank)
  const run = useRun('Account saved.')
  const set = (key: keyof Fields) => (value: string): void => { setF({ ...f, [key]: value }) }
  const duplicate = run.reply?.result === 'duplicate'
  const save = (confirm: boolean): void => {
    run.go(() => send('save_sm_account', { id: account?.id ?? null, fields: f, expected_version: account?.version ?? null, confirm_duplicate: confirm }), (reply) => {
      if (typeof reply.id === 'string') void navigate(`/supermarkets/accounts/${reply.id}${shop === null ? '' : `?add=${shop.id}`}`)
    })
  }
  return (
    <form className="form" onSubmit={(event: SubmitEvent) => { event.preventDefault(); save(false) }}>
      {shop !== null && <p className="panel panel-neutral">Filled in from the shop {shop.name ?? 'in Outlets'}. Add the billing contact and check the other details, then save: the shop is ready to add as this account's first branch.</p>}
      <TextInput label="Business name" value={f.name} change={set('name')} error={fieldError(run.errors, 'name')} />
      <fieldset className="field">
        <legend>Who is billed</legend>
        <label className="check"><input type="radio" name="billing" checked={f.billing_mode === 'branch'} onChange={() => { set('billing_mode')('branch') }} /><span>Each branch pays for itself</span></label>
        <label className="check"><input type="radio" name="billing" checked={f.billing_mode === 'head_office'} onChange={() => { set('billing_mode')('head_office') }} /><span>Head office pays for all its branches</span></label>
        {fieldError(run.errors, 'billing_mode') !== undefined && <span className="field-error">{fieldError(run.errors, 'billing_mode')}</span>}
      </fieldset>
      <TextInput label="Billing contact" value={f.contact_name} change={set('contact_name')} error={fieldError(run.errors, 'contact_name')} />
      <TextInput label="Phone" type="tel" value={f.phone} change={set('phone')} error={fieldError(run.errors, 'phone')} />
      <TextInput label="Email (optional)" type="email" value={f.email} change={set('email')} error={fieldError(run.errors, 'email')} />
      <AreaInput label="Billing address" value={f.billing_address} change={set('billing_address')} error={fieldError(run.errors, 'billing_address')} />
      <SelectInput label="State" value={f.state} change={set('state')} options={[['', 'Choose a state'], ...(states.data ?? []).map((s) => [s, s] as const)]} error={fieldError(run.errors, 'state')} />
      <AreaInput label="Internal note (staff only)" value={f.internal_note} change={set('internal_note')} error={fieldError(run.errors, 'internal_note')} />
      {run.panel}
      <div className="actions">
        {duplicate ? <button type="button" className="button button-start" disabled={run.busy} onClick={() => { save(true) }}>It is a different business: save</button>
          : <button type="submit" className="button button-start" disabled={run.busy}>{account === null ? 'Save and add branches' : 'Save'}</button>}
        <Link className="button button-secondary" to={account === null ? '/supermarkets/accounts' : `/supermarkets/accounts/${account.id}`}>Cancel</Link>
      </div>
    </form>
  )
}

const FromShop = ({ id }: Readonly<{ id: string }>): ReactElement => {
  const shop = useOutlet(id)
  const account = useOutletAccount(id)
  return (
    <Load query={account}>
      {(found) => found !== null
        ? <><p className="panel panel-neutral">This shop is already a branch of a supermarket account. <Link to={`/supermarkets/accounts/${found}`}>Open the account</Link></p><AccountForm account={null} /></>
        : <Load query={shop}>{(o) => <AccountForm key={o?.id ?? 'none'} account={null} shop={o} />}</Load>}
    </Load>
  )
}

export const AccountNew = (): ReactElement => {
  const [search] = useSearchParams()
  const outlet = search.get('outlet') ?? ''
  return (
    <Page title="New supermarket account"><SmNav /><Work>{z.uuid().safeParse(outlet).success ? <FromShop id={outlet} /> : <AccountForm account={null} />}</Work></Page>
  )
}

const AddBranch = ({ account, pick }: Readonly<{ account: SmAccount; pick: string }>): ReactElement => {
  const [text, setText] = useState('')
  const [outlet, setOutlet] = useState(pick)
  const [distributor, setDistributor] = useState('')
  const [open, setOpen] = useState(pick !== '')
  const choices = useOutletChoices(text, pick)
  const distributors = useApprovedDistributors()
  const run = useRun('Branch added.')
  const add = (confirm: boolean): void => { run.go(() => send('add_sm_branch', { account_id: account.id, outlet_id: outlet, distributor_id: distributor === '' ? null : distributor, expected_version: account.version, confirm_duplicate: confirm }), () => { setOutlet(''); setText(''); setDistributor(''); setOpen(false) }) }
  return (
    <details className="action" open={open} onToggle={(event) => { setOpen(event.currentTarget.open) }}>
      <summary>+ Add branch</summary>
      <div className="form">
        <TextInput label="Pick a shop already in Outlets" type="search" value={text} change={setText} />
        <Load query={choices}>
          {(found) => (
            <SelectInput label="Shop" value={outlet} change={setOutlet} error={fieldError(run.errors, 'outlet_id')}
              options={[['', found.length === 0 ? 'No shop matches' : 'Choose a shop'], ...found.map((o) => [o.id, `${branchName(o.name, o.branch_label)} · ${o.town_name ?? 'no town'}${o.phone_e164 === null ? ' · no phone' : ''}`] as const)]} />
          )}
        </Load>
        <p className="muted">Shops that are already a branch of an account are not listed. Not in Outlets yet? <Link to={`/outlets/new?account=${account.id}`}>Create the shop</Link>: save it as a draft or publish it on Where To Buy, then its page has a link back here.</p>
        <SelectInput label="Earns on orders" value={distributor} change={setDistributor} error={fieldError(run.errors, 'distributor_id')}
          options={[['', 'None'], ...(distributors.data ?? []).map((d) => [d.id, `${d.business_name} (${d.dealer_ref})`] as const)]} />
        <p className="muted">This is separate from the outlet's Linked distributor account in Outlets.</p>
        {run.panel}
        {run.reply?.result === 'duplicate'
          ? <button type="button" className="button button-start" disabled={run.busy} onClick={() => { add(true) }}>It is a different business: add</button>
          : <button type="button" className="button button-start" disabled={run.busy || outlet === ''} onClick={() => { add(false) }}>Add branch</button>}
      </div>
    </details>
  )
}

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
  const [removeWhy, setRemoveWhy] = useState('')
  const [changeLink, setChangeLink] = useState<Readonly<{ next: string | null; name: string; reason: string; version: number; forfeiture: string | null; kobo: number | null }> | null>(null)
  const link = useRun((reply) => (reply.forfeited ?? 0) > 0 ? `Link changed. ${String(reply.forfeited)} unpaid ${reply.forfeited === 1 ? 'share' : 'shares'} forfeited, ${money(reply.forfeited_kobo ?? 0)}.` : 'Link changed.')
  const shownForfeit = useForfeit(b)
  const remove = useRun('Branch removed.')
  const earns = b.distributor_id === null ? 'None' : b.distributor_status === 'approved' ? b.distributor_name : `${b.distributor_name ?? ''}: account closed, link another`
  const openLinkChange = (open: boolean): void => {
    if (!open) { setChangeLink(null); return }
    const name = distributors.data?.find((d) => d.id === to)?.business_name ?? b.distributor_name ?? 'the selected distributor'
    const forfeiture = b.distributor_id === null || to === b.distributor_id ? null : shownForfeit.count === 0
      ? 'No unpaid shares on this branch are forfeited.'
      : forfeitWords(b.distributor_name ?? 'The old distributor', shownForfeit.count, shownForfeit.kobo)
    setChangeLink({ next: to === '' ? null : to, name, reason, version: b.version, forfeiture, kobo: b.distributor_id === null ? null : shownForfeit.kobo })
  }
  return (
    <li className="credit">
      <strong><Link to={`/outlets/${b.outlet_id}`}>{branchName(b.name, b.branch_label)}</Link></strong>
      <span className="muted">{b.town ?? ''} · On Where To Buy: {b.outlet_status === 'published' ? 'Published' : b.outlet_status === 'draft' ? 'Draft' : 'Hidden'} · {String(b.order_count)} orders · owes {money(b.owed_kobo)}</span>
      {b.incomplete && <span className="field-error">The shop needs a name, town, street address and phone before it can take orders.</span>}
      <span>Earns on orders: <strong>{earns}</strong></span>
      <details className="action">
        <summary>Change</summary>
        <div className="form">
          <SelectInput label="Earns on orders" value={to} change={setTo} options={[['', 'None'], ...(b.distributor_id !== null && b.distributor_status !== 'approved' ? [[b.distributor_id, `${b.distributor_name ?? ''} (account closed)`] as const] : []), ...(distributors.data ?? []).map((d) => [d.id, `${d.business_name} (${d.dealer_ref})`] as const)]} />
          <TextInput label="Reason" value={reason} change={setReason} error={fieldError(link.errors, 'reason')} />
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
        </div>
      </details>
      {b.open_orders === 0 && b.unpaid_shares === 0 ? (
        <details className="action">
          <summary>Remove branch</summary>
          <div className="form">
            <TextInput label="Reason" value={removeWhy} change={setRemoveWhy} error={fieldError(remove.errors, 'reason')} />
            {remove.panel}
            <Confirm action="Remove branch" confirm="Yes, remove" destructive busy={remove.busy} check={() => true} run={() => { remove.go(() => send('remove_sm_branch', { outlet_id: b.outlet_id, expected_version: b.version, reason: removeWhy })) }}>
              <p>The shop stays in Outlets and on Where To Buy, with its own Linked distributor account unchanged.</p>
            </Confirm>
          </div>
        </details>
      ) : <span className="muted">Remove branch: not while it has {b.open_orders > 0 ? `${String(b.open_orders)} open orders` : `${String(b.unpaid_shares)} shares not yet paid out`}.</span>}
    </li>
  )
}

const Unlinks = ({ account }: Readonly<{ account: string }>): ReactElement | null => {
  const unlinks = useSmUnlinks(account)
  const [reason, setReason] = useState('')
  const run = useRun('Shares restored.')
  const list = (unlinks.data ?? []).filter((u) => u.forfeited_count > 0)
  if (list.length === 0) return null
  return (
    <Work title="Past unlinks">
      <ul className="plain-list">
        {list.map((u) => (
          <li key={u.event_id} className="credit">
            <span>Unlinked from {u.distributor_name} on {lagosDay(u.at)}: {String(u.forfeited_count)} shares, {money(u.forfeited_kobo)}, forfeited.</span>
            <TextInput label="Reason for restoring" value={reason} change={setReason} error={fieldError(run.errors, 'reason')} />
            <Confirm action="Restore shares" confirm="Yes, restore" busy={run.busy} check={() => true}
              run={() => { run.go(() => send('restore_unlinked_shares', { outlet_id: u.outlet_id, unlink_event_id: u.event_id, reason })) }}>
              <p>{u.distributor_name} will be paid these shares once each supermarket has paid. The branch's current link is not changed.</p>
            </Confirm>
          </li>
        ))}
      </ul>
      {run.panel}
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
      <div className="search no-print"><DateInput label="From" value={from} change={setFrom} /><DateInput label="To" value={to} change={setTo} /></div>
      <Load query={statement}>
        {(s) => (
          <div className="print-area">
            <div className="actions no-print">
              <button type="button" className="button button-secondary" onClick={() => { window.print() }}>Print statement</button>
              <button type="button" className="button button-secondary" onClick={() => { saveBlob(new Blob([`\uFEFF${statementCsv(s)}`], { type: 'text/csv;charset=utf-8' }), `${a.account_ref}-statement.csv`) }}>Download statement (CSV)</button>
            </div>
            <div className="print-only">
              <h2>Statement for {a.name}</h2>
              <p>Account reference {a.account_ref} · {period} · Printed {shortDate(today())}</p>
            </div>
            <div className="table-wrap table-box" tabIndex={0} role="region" aria-label="Statement table">
              <table className="table sm-table">
                <caption className="visually-hidden">Account statement</caption>
                <thead><tr><th scope="col">Date</th><th scope="col">What</th><th scope="col">Invoice</th><th scope="col">Branch</th><th scope="col">Reference</th><th scope="col">Charge</th><th scope="col">Payment</th><th scope="col">Balance</th></tr></thead>
                <tbody>
                  {s.opening_kobo !== null && <tr><td colSpan={7}>Balance brought forward</td><td data-label="Balance">{balanceWords(s.opening_kobo)}</td></tr>}
                  {s.rows.map((r, n) => <tr key={`${r.at}-${String(n)}`}><td data-label="Date">{lagosDay(r.at)}</td><td data-label="What">{r.what}</td><td data-label="Invoice">{r.invoice_number}</td><td data-label="Branch">{r.branch_label ?? r.branch ?? ''}</td><td data-label="Reference">{r.reference ?? ''}</td><td data-label="Charge">{chargeWords(r.charge_kobo)}</td><td data-label="Payment">{r.payment_kobo === 0 ? '' : money(r.payment_kobo)}</td><td data-label="Balance">{balanceWords(r.balance_kobo)}</td></tr>)}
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
    <details className="action">
      <summary>{a.status === 'active' ? 'Close account' : 'Reopen account'}</summary>
      <div className="form">
        <TextInput label="Reason" value={reason} change={setReason} error={fieldError(run.errors, 'reason')} />
        {run.panel}
        <Confirm action={a.status === 'active' ? 'Close account' : 'Reopen account'} confirm="Yes" destructive={a.status === 'active'} busy={run.busy} check={() => true}
          run={() => { run.go(() => send(a.status === 'active' ? 'close_sm_account' : 'reopen_sm_account', { id: a.id, expected_version: a.version, reason })) }}>
          <p>{a.status === 'active' ? 'A closed account takes no new orders. Its history stays.' : 'The account can take orders again.'}</p>
        </Confirm>
      </div>
    </details>
  )
}

export const AccountPage = (): ReactElement => {
  const { id = '' } = useParams()
  const [search] = useSearchParams()
  const added = search.get('add') ?? ''
  const pick = z.uuid().safeParse(added).success ? added : ''
  const account = useSmAccount(id)
  const branches = useSmBranches(id)
  const [tab, setTab] = useState<'branches' | 'statement' | 'orders' | 'edit'>('branches')
  return (
    <Load query={account}>
      {(a) => a === null ? <Page title="Account not found"><Work><p>Check the address.</p></Work></Page> : (
        <Page title={a.name}>
          <SmNav />
          <Work>
            <div className="actions"><span>Reference {a.account_ref}</span><CopyButton label="Copy reference" value={a.account_ref} /></div>
            <p>{a.billing_mode === 'head_office' ? 'Head office pays' : 'Branch pays'} · {a.status === 'active' ? 'Active' : 'Closed'}</p>
            <dl className="totals">
              <div><dt>Delivered, unpaid</dt><dd>{money(a.owed_kobo)}</dd></div>
              <div><dt>Charis owes (credit)</dt><dd>{money(a.credit_kobo)}</dd></div>
              <div><dt>Balance</dt><dd>{a.balance_kobo < 0 ? `${a.name} owes ${money(-a.balance_kobo)}` : a.balance_kobo > 0 ? `Charis owes ${money(a.balance_kobo)} (credit)` : 'Nothing owed'}</dd></div>
            </dl>
            <Facts rows={[['Billing contact', a.contact_name], ['Phone', phoneShown(a.phone_e164)], ['Email', a.email ?? 'None'], ['Billing address', `${a.billing_address}, ${a.state}`], ['Internal note (staff only)', a.internal_note ?? 'None']]} />
            <CloseAccount account={a} />
          </Work>
          <div className="tabs" role="group" aria-label="Account sections">
            {(['branches', 'statement', 'orders', 'edit'] as const).map((t) => <button key={t} type="button" className="chip" aria-pressed={tab === t} onClick={() => { setTab(t) }}>{{ branches: 'Branches', statement: 'Statement', orders: 'Orders', edit: 'Edit' }[t]}</button>)}
          </div>
          {tab === 'branches' && (
            <>
              <Work title="Branches">
                <Load query={branches}>{(list) => list.length === 0 ? <p className="muted">No branches yet.</p> : <ul className="plain-list">{list.map((b) => <BranchRow key={b.outlet_id} branch={b} />)}</ul>}</Load>
                {a.status === 'active' && <AddBranch account={a} pick={pick} />}
              </Work>
              <Unlinks account={a.id} />
            </>
          )}
          {tab === 'statement' && <Statement account={a} />}
          {tab === 'orders' && <Work title="Orders"><OrderList filter={{ tab: 'all', text: '', state: '', distributor: '', account: a.id }} /></Work>}
          {tab === 'edit' && <Work title="Edit account"><AccountForm account={a} /></Work>}
        </Page>
      )}
    </Load>
  )
}
