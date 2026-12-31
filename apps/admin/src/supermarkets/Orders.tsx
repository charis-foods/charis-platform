import { Badge } from '@charis/shared/components/Badge'
import { Filters, FormRow, Segmented } from '@charis/shared/components/Layout'
import { Confirm } from '@charis/shared/components/Confirm'
import { lagosDay, shortDate } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import { useCallback, useEffect, useMemo, useState, type ReactElement } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { kobo } from '../ui/check'
import { DateInput, MoneyInput, SelectInput, TextInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { Page } from '../ui/Page'
import { phoneShown, branchName, deliveryWords, forgetKey, keyFor, paymentWords, readBack, send, shareLabel, useApprovedDistributors, useSmAccounts, useSmBranches, useSmOrders, useSmPrices, useSmPricesUsed, useSmTabCounts, useStates, type OrderFilter, type PricesUsed, type SmOrder } from './data'
import { useAccount } from '../auth/account'
import { dropDraft, emptyDraft, keepDraft, loadDraft } from './draft'
import { fieldError, useRun } from './run'
import './supermarkets.css'
import { SmNav } from './SmNav'

const tabs = [['deliver', 'To deliver'], ['unpaid', 'Delivered, not paid'], ['complete', 'Complete'], ['written_off', 'Written off'], ['cancelled', 'Cancelled'], ['all', 'All']] as const
const queueTabs: Readonly<Record<string, string>> = { q_pdf: 'Invoices not ready', q_new_version: 'Invoices needing a new version', q_late: 'Delivery date passed', q_credit: 'Charis holds credit' }

const balanceShown = (k: number): ReactElement => (k < 0 ? <>{money(-k)}</> : k > 0 ? <>{money(k)} credit</> : <>{money(0)}</>)

const deliveryShown = (o: SmOrder): Readonly<{ main: string; sub: string | null }> => {
  if (o.status === 'cancelled') return { main: 'None', sub: null }
  if (o.delivered_on !== null) return { main: `Delivered ${shortDate(o.delivered_on)}`, sub: o.days_since_delivery !== null && !o.complete ? `${String(o.days_since_delivery)} ${o.days_since_delivery === 1 ? 'day' : 'days'} ago` : null }
  return { main: o.delivery_date === null ? 'No date yet' : shortDate(o.delivery_date), sub: o.branch_phone === null ? null : phoneShown(o.branch_phone) }
}

export const OrderRow = ({ order: o }: Readonly<{ order: SmOrder }>): ReactElement => {
  const branch = branchName(o.branch_name, o.branch_label)
  const delivery = deliveryShown(o)
  const owes = o.balance_kobo < 0 ? `owes ${money(-o.balance_kobo)}` : o.balance_kobo > 0 ? `${money(o.balance_kobo)} credit` : 'nothing owed'
  return (
    <tr>
      <td className="card-name">
        <Link className="name" to={`/supermarkets/orders/${o.id}`}>{o.invoice_number}</Link>
        <span className="second-line nowrap card-hide">Entered {lagosDay(o.created_at)}</span>
        <span className="card-line">{o.account_name}{o.lpo_number === null ? '' : ` · LPO ${o.lpo_number}`} · {delivery.main} · {money(o.invoice_total_kobo)}, {owes}</span>
      </td>
      <td>{o.account_name}<span className="second-line">{branch}</span></td>
      <td className="nowrap">{delivery.main}{delivery.sub !== null && <span className="second-line">{delivery.sub}</span>}</td>
      <td className="nowrap">{o.lpo_number ?? <span className="muted">None</span>}</td>
      <td>{o.distributor_name ?? <span className="muted">Nobody</span>}{o.distributor_id !== null && <span className="second-line"><span className="nowrap">Share {money(o.share_kobo)}</span>, {shareLabel(o).words}</span>}</td>
      <td className="num">{money(o.invoice_total_kobo)}</td>
      <td className="num">{balanceShown(o.balance_kobo)}</td>
      <td className="card-status">
        <span className="badges">
          <Badge {...deliveryWords[o.status]} />
          {o.late === true && <Badge words="Delivery date passed" look="overdue" />}
          {o.status !== 'cancelled' && <Badge {...paymentWords[o.payment_status]} />}
        </span>
      </td>
    </tr>
  )
}

export const OrderTable = ({ orders, label = 'Orders' }: Readonly<{ orders: readonly SmOrder[]; label?: string }>): ReactElement => {
  const owed = orders.reduce((sum, o) => sum + Math.max(-o.balance_kobo, 0), 0)
  return (
    <>
      <div className="table-scroll table-scope">
        <table className="table table-cards table-wide">
          <caption className="visually-hidden">{label}</caption>
          <thead><tr><th scope="col">Invoice</th><th scope="col">Supermarket and branch</th><th scope="col">Delivery</th><th scope="col">LPO</th><th scope="col">Earns on order</th><th scope="col" className="num">Invoice total</th><th scope="col" className="num">Balance</th><th scope="col">Status</th></tr></thead>
          <tbody>{orders.map((o) => <OrderRow key={o.id} order={o} />)}</tbody>
        </table>
      </div>
      <div className="table-foot"><span>{orders.length === 1 ? '1 order' : `${String(orders.length)} orders`} · Balance owed on these {money(owed)}</span></div>
    </>
  )
}

export const OrderList = ({ filter, label = 'Orders', elsewhere }: Readonly<{ filter: OrderFilter; label?: string; elsewhere?: ReactElement | null }>): ReactElement => {
  const list = useSmOrders(filter)
  return (
    <Load query={list}>
      {(orders) => orders.length === 0 ? <p className="muted">No orders here.{elsewhere === undefined || elsewhere === null ? null : <> {elsewhere}</>}</p> : <>{orders.length === 500 && <p className="panel panel-waiting" role="status">Showing the latest 500. Narrow the search or the dates to see older orders.</p>}<OrderTable orders={orders} label={label} /></>}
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
  const clear = (): void => { setText(''); setSearch((was) => { const next = new URLSearchParams(); const tab = was.get('tab'); if (tab !== null) next.set('tab', tab); return next }) }
  const counts = useSmTabCounts(filter)
  const queue = queueTabs[filter.tab]
  const views: (readonly [string, ReactElement])[] = tabs.map(([key, words]) => [key, <>{words}{counts.data?.[key] === undefined ? null : <> <span className="count">{counts.data[key]}</span></>}</>] as const)
  if (queue !== undefined) views.push([filter.tab, <>{queue}</>])
  const others = tabs.filter(([key]) => key !== 'all' && key !== filter.tab && (counts.data?.[key] ?? 0) > 0)
  const elsewhere = filter.tab === 'all' || others.length === 0 ? null : <>Other orders are in {others.map(([key, words], n) => <span key={key}>{n === 0 ? '' : n === others.length - 1 ? ' and ' : ', '}<button type="button" className="button-link" onClick={() => { set('tab', key) }}>{words} ({String(counts.data?.[key] ?? 0)})</button></span>)}.</>
  return (
    <Page title="Supermarkets" heading="Supermarket orders" action={<Link className="button" to="/supermarkets/orders/new">+ New order</Link>}>
      <SmNav />
      <section className="work-panel" aria-label="Orders">
        <Segmented label="Show orders" value={filter.tab} change={(v) => { set('tab', v) }} options={views} />
        <Filters dense onSubmit={() => { set('q', text.trim()) }}>
          <TextInput label="Search" type="search" placeholder="Shop, invoice, reference or LPO" value={text} change={setText} />
          <DateInput label="Entered from" value={search.get('from') ?? ''} change={(v) => { set('from', v) }} />
          <DateInput label="Entered to" value={search.get('to') ?? ''} change={(v) => { set('to', v) }} />
          <SelectInput label="State" size="s" value={filter.state} change={(v) => { set('state', v) }} options={[['', 'All states'], ...(states.data ?? []).map((s) => [s, s] as const)]} />
          <SelectInput label="Distributor" value={filter.distributor} change={(v) => { set('distributor', v) }} options={[['', 'All distributors'], ...(distributors.data ?? []).map((d) => [d.id, d.business_name] as const)]} />
          <button type="submit" className="button button-secondary">Search</button>
          <button type="button" className="button-link" onClick={clear}>Clear</button>
        </Filters>
        {filter.tab === 'q_new_version' && <p className="panel panel-neutral">These invoice copies have old payment or bank details while money is still owed, or an old LPO number. Open an order to see what changed, then issue an updated copy before sending it. Fully paid orders are left out unless their LPO number changed; a paid order's page still offers an updated copy when you need to send one.</p>}
        <OrderList filter={filter} elsewhere={elsewhere} />
      </section>
    </Page>
  )
}

export type Line = Readonly<{ key: number; variant: string; qty: string }>

export const linesOk = (lines: readonly Line[]): boolean => lines.length > 0 && lines.every((l) => l.variant !== '' && /^\d+$/.test(l.qty.trim()) && Number(l.qty) >= 1)

export const LineEditor = ({ lines, change, errors, fixed, used, showErrors = false }: Readonly<{ lines: readonly Line[]; change: (lines: readonly Line[]) => void; errors: Readonly<Record<string, string>>; fixed?: Readonly<Record<string, number>>; used?: PricesUsed | undefined; showErrors?: boolean }>): ReactElement => {
  const prices = useSmPrices()
  const smOf = (id: string, base: number | null): number | null => (used === undefined ? base : used[id]?.sm ?? null)
  return (
    <fieldset className="form sm-products">
      <legend>Products</legend>
      {lines.map((l, n) => {
        const listed = (prices.data ?? []).find((p) => p.id === l.variant)
        const price = fixed?.[l.variant] ?? (listed === undefined ? null : smOf(listed.id, listed.sm_kobo))
        const own = fixed?.[l.variant] === undefined && used?.[l.variant]?.source === 'own'
        const qty = Number(l.qty)
        const sent = lines.slice(0, n).filter((x) => x.variant !== '').length
        const qtyBad = showErrors && (!/^\d+$/.test(l.qty.trim()) || qty < 1)
        const productBad = showErrors && l.variant === ''
        return (
          <FormRow key={l.key}>
            <SelectInput label="Product and size" size="l" value={l.variant} change={(v) => { change(lines.map((x) => (x.key === l.key ? { ...x, variant: v } : x))) }} error={productBad ? 'Choose a product, or remove this row.' : fieldError(errors, `lines.${String(sent)}.variant_id`)}
              options={[['', 'Choose'], ...(prices.data ?? []).map((p) => [p.id, `${p.product}, ${p.label}${!p.unit_ok ? ' (no ordering unit or pack size: set it in Products)' : smOf(p.id, p.sm_kobo) === null ? ' (no supermarket price: set it in Products)' : ''}`, smOf(p.id, p.sm_kobo) === null || !p.unit_ok] as const)]} />
            <TextInput label="Quantity" number mode="numeric" value={l.qty} change={(v) => { change(lines.map((x) => (x.key === l.key ? { ...x, qty: v } : x))) }} error={qtyBad ? 'A whole number, at least 1.' : undefined} />
            <span className="muted">{price === null ? '' : `${money(price)} each${fixed?.[l.variant] !== undefined ? ' (price on this order)' : own ? '' : ' (supermarket price list)'}`}{price !== null && Number.isInteger(qty) && qty > 0 ? ` · ${money(price * qty)}` : ''}{own && <> <span className="pill">Own price</span></>}</span>
            <button type="button" className="button-link button-link-danger" aria-label={`Remove product line ${String(n + 1)}`} onClick={() => { change(lines.filter((x) => x.key !== l.key)) }}>Remove</button>
          </FormRow>
        )
      })}
      <button type="button" className="button-link" onClick={() => { change([...lines, { key: Date.now(), variant: '', qty: '' }]) }}>+ Add product</button>
      {fieldError(errors, 'lines') !== undefined && <span className="field-error">{fieldError(errors, 'lines')}</span>}
    </fieldset>
  )
}

export const linesFor = (lines: readonly Line[]): { variant_id: string; qty: number }[] =>
  lines.filter((l) => l.variant !== '').map((l) => ({ variant_id: l.variant, qty: /^\d+$/.test(l.qty.trim()) ? Number(l.qty) : -1 }))

export const chargeLabel = 'Delivery charge (₦)'
export const chargeHelp = "Charis's cost, not on the invoice."
export const newChargeHelp = "Optional. Charis's cost, not on the invoice. Leave it empty if delivery costs Charis nothing."
export const carriesLabel = 'Distributor carries (₦)'
export const lpoLabel = "Supermarket's order number (LPO)"
export const lpoHelp = 'Optional. As the supermarket wrote it, up to 60 characters. It prints on the invoice.'
export const lpoError = (typed: string, refused: string | undefined): string | undefined =>
  typed.trim().length > 60 ? 'No more than 60 characters.' : refused === undefined ? undefined : 'Use letters or numbers, up to 60 characters.'

type Frozen = Readonly<{ request: { account_id: string; outlet_id: string; lines: { variant_id: string; qty: number }[]; delivery_charge: number; distributor_part: number; lpo_number: string | null }; shown_prices: Record<string, { sm: number | null; dist: number | null }>; shown_distributor: string | null; shown_branch_version: number; total: number; margin: number }>

const draftTime = (at: number): string => new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(at))

export const NewOrder = (): ReactElement => {
  const navigate = useNavigate()
  const accounts = useSmAccounts()
  const prices = useSmPrices()
  const me = useAccount()
  const userId = me.state === 'staff' ? me.userId : ''
  const [restored] = useState(() => (userId === '' ? null : loadDraft(userId)))
  const start = restored ?? emptyDraft()
  const [account, setAccount] = useState(start.account)
  const branches = useSmBranches(account === '' ? '00000000-0000-0000-0000-000000000000' : account)
  const [branch, setBranch] = useState(start.branch)
  const [lines, setLines] = useState<readonly Line[]>(start.lines)
  const [charge, setCharge] = useState(start.charge)
  const [part, setPart] = useState(start.part)
  const [lpo, setLpo] = useState(start.lpo)
  const [showRestored, setShowRestored] = useState(restored !== null)
  const [issued, setIssued] = useState(false)
  useEffect(() => { if (userId !== '' && !issued) keepDraft(userId, { account, branch, lines: [...lines], charge, part, lpo }) }, [userId, issued, account, branch, lines, charge, part, lpo])
  const startAgain = (): void => {
    const blank = emptyDraft()
    if (userId !== '') dropDraft(userId)
    setAccount(blank.account); setBranch(blank.branch); setLines(blank.lines); setCharge(blank.charge); setPart(blank.part); setLpo(blank.lpo)
    setTried(false); setShowRestored(false); run.reset()
  }
  const run = useRun('Invoice issued.')
  const [tried, setTried] = useState(false)
  const chosen = (branches.data ?? []).find((b) => b.outlet_id === branch)
  const linked = chosen !== undefined && chosen.distributor_id !== null && chosen.distributor_status === 'approved'
  const used = useSmPricesUsed(account, branch)
  const priceOf = useCallback((id: string): Readonly<{ sm: number | null; dist: number | null }> => {
    const u = used.data?.[id]
    if (u !== undefined) return { sm: u.sm, dist: u.dist }
    const p = (prices.data ?? []).find((x) => x.id === id)
    return { sm: p?.sm_kobo ?? null, dist: p?.dist_kobo ?? null }
  }, [used.data, prices.data])
  const totals = useMemo(() => {
    let total = 0
    let margin = 0
    for (const l of lines) {
      const p = priceOf(l.variant)
      const qty = Number(l.qty)
      if (p.sm === null || !Number.isInteger(qty) || qty < 1) continue
      total += p.sm * qty
      margin += Math.max(0, p.sm - (p.dist ?? p.sm)) * qty
    }
    return { total, margin }
  }, [lines, priceOf])
  const zero = (text: string): boolean => /^[\s₦]*0+(?:\.0+)?\s*$/.test(text)
  const chargeBad = charge.trim() !== '' && !zero(charge) && kobo(charge) === null
  const partBad = linked && part.trim() !== '' && !zero(part) && kobo(part) === null
  const chargeKobo = charge.trim() === '' || zero(charge) ? 0 : kobo(charge) ?? 0
  const partKobo = !linked ? 0 : part.trim() === '' ? Math.min(Math.floor(chargeKobo / 2), totals.margin) : zero(part) ? 0 : kobo(part) ?? 0
  const account_ = (accounts.data ?? []).find((a) => a.id === account)
  const suggested = Math.min(Math.floor(chargeKobo / 2), totals.margin)
  const [snap, setSnap] = useState<Frozen | null>(null)
  const freeze = (): Frozen | null => {
    if (chosen === undefined) return null
    const request = { account_id: account, outlet_id: branch, lines: linesFor(lines), delivery_charge: chargeKobo, distributor_part: partKobo, lpo_number: lpo.trim() === '' ? null : lpo.trim() }
    const shown_prices = Object.fromEntries(request.lines.map((l) => [l.variant_id, priceOf(l.variant_id)]))
    return { request, shown_prices, shown_distributor: linked ? chosen.distributor_id : null, shown_branch_version: chosen.version, total: totals.total, margin: totals.margin }
  }
  return (
    <Page title="New supermarket order" back={{ to: '/supermarkets/orders', words: 'Supermarket orders' }}>
      <div className="layout-form-side">
        <section className="work-panel">
          <div className="form">
            <p className="muted sm-draft-note" role="status">
              {showRestored && restored !== null ? `Your unsaved order from ${draftTime(restored.savedAt)} is back. ` : 'What you type here is kept on this computer until you save, so you can leave and come back. '}
              <button type="button" className="button-link" onClick={startAgain}>Start again</button>
            </p>
            <FormRow>
              <SelectInput label="Account" size="l" value={account} change={(v) => { setAccount(v); setBranch('') }} error={tried && account === '' ? 'Choose an account.' : fieldError(run.errors, 'account_id')}
                options={[['', 'Choose an account'], ...(accounts.data ?? []).filter((a) => a.status === 'active' && a.branch_count > 0).map((a) => [a.id, `${a.name} (${a.account_ref})`] as const)]} />
              <SelectInput label="Branch" size="l" value={branch} change={setBranch} error={tried && account !== '' && branch === '' ? ((branches.data ?? []).some((b) => !b.incomplete) ? 'Choose a branch.' : 'None of this account\'s shops can take orders yet. Each needs a town and street address in Outlets.') : fieldError(run.errors, 'outlet_id')}
                options={[['', 'Choose a branch'], ...(branches.data ?? []).map((b) => [b.outlet_id, `${branchName(b.name, b.branch_label)} · ${b.town ?? ''}${b.incomplete ? ' (needs a town and street address in Outlets)' : ''}`, b.incomplete] as const)]} />
            </FormRow>
            {chosen !== undefined && <p className="muted">{chosen.distributor_id === null ? 'No distributor. Charis keeps all the margin and carries the whole delivery charge.'
              : linked ? <>Earns on orders: <strong>{chosen.distributor_name}</strong></>
                : `${chosen.distributor_name ?? 'The distributor'}'s account is closed, so this order earns no share. Link another distributor or none on the account page.`}</p>}
            <div className="panel-section">
              <LineEditor lines={lines} change={setLines} errors={run.errors} showErrors={tried} used={branch === '' ? undefined : used.data} />
            </div>
            <div className="panel-section">
              <TextInput label={lpoLabel} size="m" value={lpo} change={setLpo} error={lpoError(lpo, fieldError(run.errors, 'lpo_number'))} help={lpoHelp} />
              <FormRow>
                <MoneyInput label={chargeLabel} help={newChargeHelp} value={charge} change={setCharge} error={chargeBad ? 'Check this.' : fieldError(run.errors, 'delivery_charge')} />
                {linked && <MoneyInput label={carriesLabel} value={part} change={setPart} error={partBad ? 'Check this.' : fieldError(run.errors, 'distributor_part')}
                  help={`Leave empty for the suggested half, ${money(suggested)}. Up to ${money(chargeKobo)} (the charge) and no more than their margin, ${money(totals.margin)}.`} />}
              </FormRow>
            </div>
          </div>
        </section>
        <section className="work-panel side-panel sm-summary" aria-labelledby="sm-summary-title">
          <h2 id="sm-summary-title">Summary</h2>
          <div aria-live="polite" className="sm-summary">
            <dl className="facts">
              <dt>Invoice to</dt><dd>{account_?.name ?? 'Not chosen yet'}{account_?.billing_mode === 'head_office' ? ' (head office)' : ''}</dd>
              <dt>Deliver to</dt><dd>{chosen === undefined ? 'Not chosen yet' : `${branchName(chosen.name, chosen.branch_label)}, ${chosen.town ?? ''}`}</dd>
            </dl>
            <table className="table">
              <caption className="visually-hidden">Order figures</caption>
              <tbody>
                <tr className="total"><td>Invoice total</td><td className="num">{money(totals.total)}</td></tr>
                {linked && <>
                  <tr><td>Distributor margin</td><td className="num">{money(totals.margin)}</td></tr>
                  <tr><td>Their part of delivery</td><td className="num">−{money(partKobo)}</td></tr>
                  <tr><td>Distributor share</td><td className="num">{money(Math.max(0, totals.margin - partKobo))}</td></tr>
                </>}
                {linked && lines.flatMap((l) => {
                  const p = priceOf(l.variant)
                  const name = (prices.data ?? []).find((x) => x.id === l.variant)
                  return p.sm !== null && p.dist !== null && p.sm <= p.dist && name !== undefined ? [
                    <tr key={`warn-${String(l.key)}`}><td colSpan={2} className="field-error">No margin on {name.product}, {name.label}: the price is {money(p.dist - p.sm)} below the middleman price, so {chosen.distributor_name ?? 'the distributor'} earns nothing on this size.</td></tr>,
                  ] : []
                })}
                <tr><td>Charis carries of delivery</td><td className="num">{money(chargeKobo - partKobo)}</td></tr>
              </tbody>
            </table>
            <p className="muted">The figures are a preview; the database works them out again on save.</p>
          </div>
          {run.panel}
          {tried && !(account !== '' && branch !== '' && chosen !== undefined && !chargeBad && !partBad && lpo.trim().length <= 60 && linesOk(lines)) && <p role="alert" className="panel panel-error">Not saved yet. Fix the fields marked in red above, then press Save and issue invoice again.</p>}
          <Confirm action="Save and issue invoice" confirm="Yes, issue the invoice" bottomCta busy={run.busy} check={() => { setTried(true); return account !== '' && branch !== '' && chosen !== undefined && !chargeBad && !partBad && lpo.trim().length <= 60 && linesOk(lines) }}
            onOpen={(open) => { setSnap(open ? freeze() : null) }}
            run={() => {
              const sent = snap ?? freeze()
              if (sent === null) return
              run.go(async () => {
                const idem = await keyFor('sm-new-order', sent.request)
                const outcome = await send('create_sm_order', { idem_key: idem, ...sent.request, shown_prices: sent.shown_prices, shown_distributor: sent.shown_distributor, shown_branch_version: sent.shown_branch_version })
                if (readBack(outcome.kind)) await forgetKey('sm-new-order', sent.request)
                return outcome
              }, (reply) => { if (typeof reply.id === 'string') { setIssued(true); if (userId !== '') dropDraft(userId); void navigate(`/supermarkets/orders/${reply.id}`) } })
            }}>
            {snap !== null && <p>Invoice total {money(snap.total)}, delivery charge {money(snap.request.delivery_charge)}{snap.shown_distributor !== null ? `, distributor carries ${money(snap.request.distributor_part)}, distributor share ${money(Math.max(0, snap.margin - snap.request.distributor_part))}` : ''}.</p>}
          </Confirm>
        </section>
      </div>
    </Page>
  )
}
