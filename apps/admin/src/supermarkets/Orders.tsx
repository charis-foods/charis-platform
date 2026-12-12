import { Badge } from '@charis/shared/components/Badge'
import { Confirm } from '@charis/shared/components/Confirm'
import { shortDate } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import { useMemo, useState, type ReactElement, type SubmitEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { kobo } from '../ui/check'
import { DateInput, MoneyInput, SelectInput, TextInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { Page, Work } from '../ui/Page'
import { phoneShown, branchName, deliveryWords, forgetKey, keyFor, paymentWords, readBack, send, shareLabel, useApprovedDistributors, useSmAccounts, useSmBranches, useSmOrders, useSmPrices, useSmTabCounts, useStates, type OrderFilter, type SmOrder } from './data'
import { fieldError, useRun } from './run'
import { SmNav } from './SmNav'
import { UnlinkedNotice } from './Unlinked'

const tabs = [['deliver', 'To deliver'], ['unpaid', 'Delivered, not paid'], ['complete', 'Complete'], ['written_off', 'Written off'], ['cancelled', 'Cancelled'], ['all', 'All']] as const
const queueTabs: Readonly<Record<string, string>> = { q_pdf: 'Invoices not ready', q_new_version: 'Invoices needing a new version', q_late: 'Delivery date passed', q_credit: 'Charis holds credit' }

export const OrderRow = ({ order: o }: Readonly<{ order: SmOrder }>): ReactElement => (
  <li>
    <Link className="row-link" to={`/supermarkets/orders/${o.id}`}>
      <span className="badges">
        <Badge {...deliveryWords[o.status]} />
        {o.late === true && <Badge words="Delivery date passed" look="overdue" />}
        {o.status !== 'cancelled' && <Badge {...paymentWords[o.payment_status]} />}
      </span>
      <strong>{o.invoice_number} · {o.account_name}</strong>
      {o.lpo_number !== null && <span>LPO {o.lpo_number}</span>}
      <span>{branchName(o.branch_name, o.branch_label)}{o.distributor_name === null ? '' : ` · ${o.distributor_name}`}</span>
      {o.status !== 'delivered' && o.status !== 'cancelled' && <span className="muted">{o.delivery_date === null ? 'No delivery date yet' : `Deliver ${shortDate(o.delivery_date)}`} · {o.branch_address ?? ''} · {phoneShown(o.branch_phone)}</span>}
      {o.delivered_on !== null && <span className="muted">Delivered {shortDate(o.delivered_on)}{o.days_since_delivery !== null && !o.complete ? ` · ${String(o.days_since_delivery)} ${o.days_since_delivery === 1 ? 'day' : 'days'}` : ''}</span>}
      <span>Invoice {money(o.invoice_total_kobo)}{o.payment_status === 'part_paid' ? ` · ${money(-o.balance_kobo)} to pay` : ''}{o.distributor_id === null ? '' : ` · Share ${money(o.share_kobo)} ${shareLabel(o).words}`}</span>
    </Link>
  </li>
)

export const OrderList = ({ filter }: Readonly<{ filter: OrderFilter }>): ReactElement => {
  const list = useSmOrders(filter)
  return (
    <Load query={list}>
      {(orders) => orders.length === 0 ? <p className="muted">No orders here.</p> : <>{orders.length === 500 && <p className="panel panel-waiting" role="status">Showing the latest 500. Narrow the search or the dates to see older orders.</p>}<ul className="plain-list">{orders.map((o) => <OrderRow key={o.id} order={o} />)}</ul></>}
    </Load>
  )
}

export const Orders = (): ReactElement => {
  const [search, setSearch] = useSearchParams()
  const [text, setText] = useState(search.get('q') ?? '')
  const states = useStates()
  const distributors = useApprovedDistributors()
  const filter: OrderFilter = { tab: search.get('tab') ?? 'deliver', text: search.get('q') ?? '', state: search.get('state') ?? '', distributor: search.get('distributor') ?? '', from: search.get('from') ?? '', to: search.get('to') ?? '' }
  const set = (key: string, value: string): void => { setSearch((was) => { const next = new URLSearchParams(was); if (value === '') next.delete(key); else next.set(key, value); return next }) }
  const counts = useSmTabCounts(filter)
  return (
    <Page title="Supermarkets" heading="Supermarket orders">
      <SmNav />
      <UnlinkedNotice />
      <div className="actions"><Link className="button button-start" to="/supermarkets/orders/new">+ New order</Link></div>
      <Work>
        <div className="tabs" role="group" aria-label="Orders">
          {tabs.map(([key, words]) => <button key={key} type="button" className="chip" aria-pressed={filter.tab === key} onClick={() => { set('tab', key) }}>{words}{counts.data?.[key] === undefined ? '' : ` (${String(counts.data[key])})`}</button>)}
          {queueTabs[filter.tab] !== undefined && <button type="button" className="chip" aria-pressed>{queueTabs[filter.tab]}</button>}
        </div>
        <form className="search" role="search" onSubmit={(event: SubmitEvent) => { event.preventDefault(); set('q', text.trim()) }}>
          <TextInput label="Search account, branch, invoice, LPO" type="search" value={text} change={setText} />
          <button type="submit" className="button button-secondary">Search</button>
        </form>
        <div className="search">
          <DateInput label="Entered from" value={search.get('from') ?? ''} change={(v) => { set('from', v) }} />
          <DateInput label="Entered to" value={search.get('to') ?? ''} change={(v) => { set('to', v) }} />
          <SelectInput label="State" value={filter.state} change={(v) => { set('state', v) }} options={[['', 'All states'], ...(states.data ?? []).map((s) => [s, s] as const)]} />
          <SelectInput label="Distributor" value={filter.distributor} change={(v) => { set('distributor', v) }} options={[['', 'All distributors'], ...(distributors.data ?? []).map((d) => [d.id, d.business_name] as const)]} />
        </div>
        {filter.tab === 'q_new_version' && <p className="panel panel-neutral">These invoice copies have old payment or bank details while money is still owed, or an old LPO number. Open an order to see what changed, then issue an updated copy before sending it. Fully paid orders are left out unless their LPO number changed; a paid order's page still offers an updated copy when you need to send one.</p>}
        <OrderList filter={filter} />
      </Work>
    </Page>
  )
}

export type Line = Readonly<{ key: number; variant: string; qty: string }>

export const linesOk = (lines: readonly Line[]): boolean => lines.length > 0 && lines.every((l) => l.variant !== '' && /^\d+$/.test(l.qty.trim()) && Number(l.qty) >= 1)

export const LineEditor = ({ lines, change, errors, fixed, showErrors = false }: Readonly<{ lines: readonly Line[]; change: (lines: readonly Line[]) => void; errors: Readonly<Record<string, string>>; fixed?: Readonly<Record<string, number>>; showErrors?: boolean }>): ReactElement => {
  const prices = useSmPrices()
  const priced = (prices.data ?? []).filter((p) => p.sm_kobo !== null)
  return (
    <fieldset className="form">
      <legend>Products</legend>
      {lines.map((l, n) => {
        const price = fixed?.[l.variant] ?? priced.find((p) => p.id === l.variant)?.sm_kobo ?? null
        const qty = Number(l.qty)
        const sent = lines.slice(0, n).filter((x) => x.variant !== '').length
        const qtyBad = showErrors && (!/^\d+$/.test(l.qty.trim()) || qty < 1)
        const productBad = showErrors && l.variant === ''
        return (
          <div key={l.key} className="inline-add">
            <SelectInput label="Product and size" value={l.variant} change={(v) => { change(lines.map((x) => (x.key === l.key ? { ...x, variant: v } : x))) }} error={productBad ? 'Choose a product, or remove this row.' : fieldError(errors, `lines.${String(sent)}.variant_id`)}
              options={[['', 'Choose'], ...(prices.data ?? []).map((p) => [p.id, `${p.product}, ${p.label}${!p.unit_ok ? ' (no ordering unit or pack size: set it in Settings)' : p.sm_kobo === null ? ' (no supermarket price: set it in Settings)' : ''}`, p.sm_kobo === null || !p.unit_ok] as const)]} />
            <TextInput label="Quantity" mode="numeric" value={l.qty} change={(v) => { change(lines.map((x) => (x.key === l.key ? { ...x, qty: v } : x))) }} error={qtyBad ? 'A whole number, at least 1.' : undefined} />
            <span>{price === null ? '' : `${money(price)} each${fixed?.[l.variant] !== undefined ? ' (price on this order)' : ' (supermarket price list)'}`}{price !== null && Number.isInteger(qty) && qty > 0 ? ` · ${money(price * qty)}` : ''}</span>
            <button type="button" className="button button-secondary" onClick={() => { change(lines.filter((x) => x.key !== l.key)) }}>Remove</button>
          </div>
        )
      })}
      <button type="button" className="button button-secondary" onClick={() => { change([...lines, { key: Date.now(), variant: '', qty: '' }]) }}>+ Add product</button>
      {fieldError(errors, 'lines') !== undefined && <span className="field-error">{fieldError(errors, 'lines')}</span>}
    </fieldset>
  )
}

export const linesFor = (lines: readonly Line[]): { variant_id: string; qty: number }[] =>
  lines.filter((l) => l.variant !== '').map((l) => ({ variant_id: l.variant, qty: /^\d+$/.test(l.qty.trim()) ? Number(l.qty) : -1 }))

export const lpoLabel = "Supermarket's order number (LPO)"
export const lpoHelp = 'Optional. As the supermarket wrote it, up to 60 characters. It prints on the invoice.'
export const lpoError = (typed: string, refused: string | undefined): string | undefined =>
  typed.trim().length > 60 ? 'No more than 60 characters.' : refused === undefined ? undefined : 'Use letters or numbers, up to 60 characters.'

type Frozen = Readonly<{ request: { account_id: string; outlet_id: string; lines: { variant_id: string; qty: number }[]; delivery_charge: number; distributor_part: number; lpo_number: string | null }; shown_prices: Record<string, { sm: number | null; dist: number | null }>; shown_distributor: string | null; shown_branch_version: number; total: number; margin: number }>

export const NewOrder = (): ReactElement => {
  const navigate = useNavigate()
  const accounts = useSmAccounts()
  const prices = useSmPrices()
  const [account, setAccount] = useState('')
  const branches = useSmBranches(account === '' ? '00000000-0000-0000-0000-000000000000' : account)
  const [branch, setBranch] = useState('')
  const [lines, setLines] = useState<readonly Line[]>([{ key: 1, variant: '', qty: '' }])
  const [charge, setCharge] = useState('')
  const [part, setPart] = useState('')
  const [lpo, setLpo] = useState('')
  const run = useRun('Invoice issued.')
  const chosen = (branches.data ?? []).find((b) => b.outlet_id === branch)
  const linked = chosen !== undefined && chosen.distributor_id !== null && chosen.distributor_status === 'approved'
  const totals = useMemo(() => {
    let total = 0
    let margin = 0
    for (const l of lines) {
      const p = (prices.data ?? []).find((x) => x.id === l.variant)
      const qty = Number(l.qty)
      if (p?.sm_kobo === null || p === undefined || !Number.isInteger(qty) || qty < 1) continue
      total += p.sm_kobo * qty
      margin += Math.max(0, p.sm_kobo - (p.dist_kobo ?? p.sm_kobo)) * qty
    }
    return { total, margin }
  }, [lines, prices.data])
  const zero = (text: string): boolean => /^[\s₦]*0+(?:\.0+)?\s*$/.test(text)
  const chargeBad = charge.trim() === '' || (!zero(charge) && kobo(charge) === null)
  const partBad = linked && part.trim() !== '' && !zero(part) && kobo(part) === null
  const chargeKobo = charge.trim() === '' || zero(charge) ? 0 : kobo(charge) ?? 0
  const partKobo = !linked ? 0 : part.trim() === '' ? Math.min(Math.floor(chargeKobo / 2), totals.margin) : zero(part) ? 0 : kobo(part) ?? 0
  const account_ = (accounts.data ?? []).find((a) => a.id === account)
  const [tried, setTried] = useState(false)
  const suggested = Math.min(Math.floor(chargeKobo / 2), totals.margin)
  const [snap, setSnap] = useState<Frozen | null>(null)
  const freeze = (): Frozen | null => {
    if (chosen === undefined) return null
    const request = { account_id: account, outlet_id: branch, lines: linesFor(lines), delivery_charge: chargeKobo, distributor_part: partKobo, lpo_number: lpo.trim() === '' ? null : lpo.trim() }
    const shown_prices = Object.fromEntries(request.lines.map((l) => { const p = (prices.data ?? []).find((x) => x.id === l.variant_id); return [l.variant_id, { sm: p?.sm_kobo ?? null, dist: p?.dist_kobo ?? null }] }))
    return { request, shown_prices, shown_distributor: linked ? chosen.distributor_id : null, shown_branch_version: chosen.version, total: totals.total, margin: totals.margin }
  }
  return (
    <Page title="New supermarket order">
      <SmNav />
      <div className="columns">
        <Work>
          <SelectInput label="Account" value={account} change={(v) => { setAccount(v); setBranch('') }} error={fieldError(run.errors, 'account_id')}
            options={[['', 'Choose an account'], ...(accounts.data ?? []).filter((a) => a.status === 'active').map((a) => [a.id, `${a.name} (${a.account_ref})`] as const)]} />
          <SelectInput label="Branch" value={branch} change={setBranch} error={fieldError(run.errors, 'outlet_id')}
            options={[['', 'Choose a branch'], ...(branches.data ?? []).map((b) => [b.outlet_id, `${branchName(b.name, b.branch_label)} · ${b.town ?? ''}${b.incomplete ? ' (needs a street address and phone in Outlets)' : ''}`, b.incomplete] as const)]} />
          {chosen !== undefined && <p>{chosen.distributor_id === null ? 'No distributor. Charis keeps all the margin and carries the whole delivery charge.'
            : linked ? <>Earns on orders: <strong>{chosen.distributor_name}</strong></>
              : `${chosen.distributor_name ?? 'The distributor'}'s account is closed, so this order earns no share. Link another distributor or none on the account page.`}</p>}
          <LineEditor lines={lines} change={setLines} errors={run.errors} showErrors={tried} />
          <TextInput label={lpoLabel} value={lpo} change={setLpo} error={lpoError(lpo, fieldError(run.errors, 'lpo_number'))} help={lpoHelp} />
          <MoneyInput label="Delivery charge (Charis's cost, not on the invoice)" value={charge} change={setCharge} error={chargeBad && charge.trim() !== '' ? 'Check this.' : chargeBad && tried ? 'Fill this in. Enter 0 if delivery costs Charis nothing.' : fieldError(run.errors, 'delivery_charge')} />
          {linked && <MoneyInput label="Distributor carries" value={part} change={setPart} error={partBad ? 'Check this.' : fieldError(run.errors, 'distributor_part')}
            help={`Leave empty for the suggested half, ${money(suggested)}. Up to ${money(chargeKobo)} (the charge) and no more than their margin, ${money(totals.margin)}.`} />}
        </Work>
        <Work title="Summary">
          <div aria-live="polite">
            <p>Invoice to: {account_?.name ?? 'not chosen yet'}{account_?.billing_mode === 'head_office' ? ' (head office)' : ''}</p>
            <p>Deliver to: {chosen === undefined ? 'not chosen yet' : `${branchName(chosen.name, chosen.branch_label)}, ${chosen.town ?? ''}`}</p>
            <dl className="facts">
              <dt>Invoice total</dt><dd>{money(totals.total)}</dd>
              {linked && <><dt>Distributor margin</dt><dd>{money(totals.margin)}</dd><dt>Their part of delivery</dt><dd>−{money(partKobo)}</dd><dt>Distributor share</dt><dd>{money(Math.max(0, totals.margin - partKobo))}</dd></>}
              <dt>Charis carries of delivery</dt><dd>{money(chargeKobo - partKobo)}</dd>
            </dl>
            <p className="muted">The figures are a preview; the database works them out again on save.</p>
          </div>
          {run.panel}
          <Confirm action="Save and issue invoice" confirm="Yes, issue the invoice" busy={run.busy} check={() => { setTried(true); return account !== '' && branch !== '' && chosen !== undefined && !chargeBad && !partBad && lpo.trim().length <= 60 && linesOk(lines) }}
            onOpen={(open) => { setSnap(open ? freeze() : null) }}
            run={() => {
              const sent = snap ?? freeze()
              if (sent === null) return
              run.go(async () => {
                const idem = await keyFor('sm-new-order', sent.request)
                const outcome = await send('create_sm_order', { idem_key: idem, ...sent.request, shown_prices: sent.shown_prices, shown_distributor: sent.shown_distributor, shown_branch_version: sent.shown_branch_version })
                if (readBack(outcome.kind)) await forgetKey('sm-new-order', sent.request)
                return outcome
              }, (reply) => { if (typeof reply.id === 'string') void navigate(`/supermarkets/orders/${reply.id}`) })
            }}>
            {snap !== null && <p>Invoice total {money(snap.total)}, delivery charge {money(snap.request.delivery_charge)}{snap.shown_distributor !== null ? `, distributor carries ${money(snap.request.distributor_part)}, distributor share ${money(Math.max(0, snap.margin - snap.request.distributor_part))}` : ''}.</p>}
          </Confirm>
        </Work>
      </div>
    </Page>
  )
}
