import { Segmented } from '@charis/shared/components/Layout'
import { lagosTime, shortDate } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import { useState, type ReactElement, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Load } from '../ui/Load'
import { SelectInput } from '../ui/Inputs'
import { useMonth, usePayouts, useSales, type Changed, type MonthReport } from './data'
import { CardLine, downloadCsv, firstDay, isMonth, lastFullMonth, MonthBadge, monthOptions, RecordsPage, useFirstMonth, type Cell } from './parts'
import { monthWords, reportError, resultWords } from './words'

const ReportFailed = ({ retry }: Readonly<{ retry: () => void }>): ReactElement => (
  <div className="panel panel-error" role="alert">{reportError} <button type="button" className="button-link" onClick={retry}>Try again</button></div>
)

export const ChangedPanel = ({ month, changed }: Readonly<{ month: string; changed: Changed }>): ReactElement | null => {
  if (changed === null) return null
  const parts: ReactNode[] = []
  if (changed.sales_distributor !== 0) parts.push(<li key="d">Distributor sales {changed.sales_distributor > 0 ? 'rose' : 'fell'} by {money(Math.abs(changed.sales_distributor))}. <Link to={`/records/sales?kind=distributor&month=${month}`}>See the sales</Link></li>)
  if (changed.sales_supermarket !== 0) parts.push(<li key="s">Supermarket sales {changed.sales_supermarket > 0 ? 'rose' : 'fell'} by {money(Math.abs(changed.sales_supermarket))}. <Link to={`/records/sales?kind=supermarket&month=${month}`}>See the sales</Link></li>)
  if (changed.payouts !== 0) parts.push(<li key="p">Distributor payouts {changed.payouts > 0 ? 'rose' : 'fell'} by {money(Math.abs(changed.payouts))}. <Link to={`/records/payouts?month=${month}`}>See the payouts</Link></li>)
  return <div className="panel panel-waiting" role="status"><p>Changed since {monthWords(month)} was locked:</p><ul>{parts}</ul></div>
}

type Line = Readonly<{ key: string; label: ReactNode; csv: string; amount: number; to: string; source?: string; strong?: boolean; level?: 1 | 2 }>

const lines = (r: MonthReport, view: 'profit' | 'cash'): readonly Line[] => {
  const m = r.month
  const entries = (figure: string, extra = ''): string => `/records/entries?figure=${figure}&month=${m}${extra}`
  const groups = r.groups.filter((g) => g.kind !== 'income')
  const income = r.groups.filter((g) => g.kind === 'income')
  const expenseLines: Line[] = groups.flatMap((g) => [
    { key: g.group_id, label: g.group, csv: g.group, amount: g.total_kobo, to: `/records/entries?figure=expense&month=${m}&category=g:${g.group_id}`, strong: true, level: 1 as const },
    ...g.categories.map((c) => ({ key: c.category_id, label: c.category, csv: `${g.group} › ${c.category}`, amount: c.total_kobo, to: `/records/entries?figure=expense&month=${m}&category=c:${c.category_id}`, level: 2 as const })),
  ])
  const sales: Line[] = [
    { key: 'sd', label: 'Distributor sales', csv: 'Distributor sales', amount: r.sales_distributor, to: `/records/sales?kind=distributor&month=${m}`, source: 'from orders' },
    { key: 'ss', label: 'Supermarket sales', csv: 'Supermarket sales', amount: r.sales_supermarket, to: `/records/sales?kind=supermarket&month=${m}`, source: 'from orders' },
    { key: 'oi', label: 'Other income', csv: 'Other income', amount: r.other_income, to: entries('other_income'), strong: true },
    ...income.flatMap((g) => g.categories.map((c) => ({ key: c.category_id, label: c.category, csv: `Other income › ${c.category}`, amount: c.total_kobo, to: `/records/entries?figure=other_income&month=${m}&category=c:${c.category_id}`, level: 2 as const }))),
  ]
  const payouts: Line = { key: 'po', label: 'Distributor payouts', csv: 'Distributor payouts', amount: r.payouts, to: `/records/payouts?month=${m}`, source: 'from Supermarkets › Distributor payouts, with any payout voided as "got this money" counted and named on the list' }
  if (view === 'profit') return [...sales, ...expenseLines, payouts, { key: 'it', label: 'Loan interest', csv: 'Loan interest', amount: r.interest, to: entries('interest') }]
  return [...sales, { key: 'lr', label: 'Loans received', csv: 'Loans received', amount: r.loan_received, to: entries('loan_received') }, { key: 'oin', label: 'Owner money in', csv: 'Owner money in', amount: r.owner_in, to: entries('owner_in') },
    ...expenseLines, payouts, { key: 'rp', label: 'Loan repayments', csv: 'Loan repayments', amount: r.repayments, to: entries('repayments') }, { key: 'oout', label: 'Owner money out', csv: 'Owner money out', amount: r.owner_out, to: entries('owner_out') }]
}

const machinery = (r: MonthReport): number => r.groups.filter((g) => g.kind === 'machinery').reduce((sum, g) => sum + g.total_kobo, 0)

const csv = (r: MonthReport): readonly (readonly Cell[])[] => [
  ['View', 'Line', 'Amount', 'Result'],
  ...lines(r, 'profit').map((l) => ['Profit', l.csv, { amount: l.amount }, '']),
  ['Profit', 'Income', { amount: r.income }, ''], ['Profit', 'Spending', { amount: r.spending }, ''], ['Profit', 'Result', { amount: r.profit }, r.profit === 0 ? 'Broke even' : r.profit > 0 ? 'Profit' : 'Loss'],
  ...lines(r, 'cash').map((l) => ['Cash', l.csv, { amount: l.amount }, '']),
  ['Cash', 'Money in', { amount: r.cash_in }, ''], ['Cash', 'Money out', { amount: r.cash_out }, ''], ['Cash', 'Net', { amount: r.net_cash }, r.net_cash === 0 ? 'In equals out' : r.net_cash > 0 ? 'More in than out' : 'More out than in'],
]

const Tile = ({ label, children, tone, description }: Readonly<{ label: string; children: ReactNode; tone?: 'good' | 'bad' | undefined; description?: string }>): ReactElement => (
  <div className="tile"><span className="tile-label">{label}</span><span className={`tile-count${tone === 'good' ? ' tone-good' : tone === 'bad' ? ' tone-bad' : ''}`}>{children}</span><span className="tile-description">{description}</span></div>
)

type View = 'profit' | 'cash'

const Body = ({ r, view }: Readonly<{ r: MonthReport; view: View }>): ReactElement => {
  const locked = r.events.filter((e) => e.action === 'locked').at(-1)
  const reopened = r.events.filter((e) => e.action === 'reopened').at(-1)
  const result = view === 'profit' ? r.profit : r.net_cash
  const bought = machinery(r)
  const empty = r.income === 0 && r.spending === 0 && r.cash_in === 0 && r.cash_out === 0
  return (
    <>
      <div className="records-head">
        <MonthBadge status={r.status} />
        {locked !== undefined && r.status === 'locked' && <span className="muted">Locked by {locked.by}, {lagosTime(locked.at)}</span>}
      </div>
      {reopened !== undefined && <p>Last reopened {lagosTime(reopened.at)} by {reopened.by}: “{reopened.reason}”. <Link to="/records/months">See Months</Link></p>}
      <ChangedPanel month={r.month} changed={r.changed} />
      {empty && <p>Nothing recorded for {monthWords(r.month)} yet.</p>}
      <div className="tiles records-tiles records-width">
        {view === 'profit'
          ? <><Tile label="Income">{money(r.income)}</Tile><Tile label="Spending" description="Expenses, payouts and loan interest">{money(r.spending)}</Tile><Tile label={r.profit < 0 ? 'Loss' : 'Profit'} tone={r.profit > 0 ? 'good' : r.profit < 0 ? 'bad' : undefined} description={r.profit === 0 ? 'Broke even' : r.profit > 0 ? 'Profit' : 'Loss'}>{money(Math.abs(r.profit))}</Tile></>
          : <><Tile label="Money in">{money(r.cash_in)}</Tile><Tile label="Money out">{money(r.cash_out)}</Tile><Tile label="Net" tone={r.net_cash > 0 ? 'good' : r.net_cash < 0 ? 'bad' : undefined} description={r.net_cash === 0 ? 'In equals out' : r.net_cash > 0 ? 'More in than out' : 'More out than in'}>{money(Math.abs(r.net_cash))}</Tile></>}
      </div>
      {view === 'profit' && bought > 0 && <p>Machinery bought this month: {money(bought)}, counted in full in spending. <Link to="/records/reports">See machinery</Link></p>}
      <section className="work-panel records-width" aria-label={view === 'profit' ? 'Profit lines' : 'Cash lines'}>
        <table className="table records-report">
          <thead><tr><th>Line</th><th className="amount">Amount</th></tr></thead>
          <tbody>
            {lines(r, view).map((l) => (
              <tr key={l.key} className={l.level === 2 ? 'sub' : undefined}>
                <td><Link className={l.strong === true ? 'name' : 'report-link'} to={l.to}>{l.label}</Link>{l.source !== undefined && <span className="second-line source">{l.source}</span>}</td>
                <td className="amount">{money(l.amount)}</td>
              </tr>
            ))}
            <tr className="total"><td><strong>{view === 'profit' ? 'Result' : 'Net'}</strong></td><td className={`amount ${result > 0 ? 'tone-good' : result < 0 ? 'tone-bad' : ''}`}><strong>{resultWords(result, view)}</strong></td></tr>
          </tbody>
        </table>
      </section>
    </>
  )
}

export const MonthlyReport = (): ReactElement => {
  const [params, setParams] = useSearchParams()
  const month = isMonth(params.get('month')) ? params.get('month') ?? lastFullMonth() : lastFullMonth()
  const report = useMonth(firstDay(month))
  const first = useFirstMonth()
  const [view, setView] = useState<View>('profit')
  const ready = report.data
  return (
    <RecordsPage title="Monthly report">
      <div className="records-toolbar records-width">
        <SelectInput label="Month" size="s" value={month} options={monthOptions(first, month)} change={(m) => { setParams({ month: m }, { replace: true }) }} />
        <Segmented label="View" value={view} change={setView} options={[['profit', 'Profit'], ['cash', 'Cash in and out']]} />
        {ready !== undefined && <button type="button" className="button-link records-head-end" onClick={() => { downloadCsv(`report-${ready.month}.csv`, csv(ready)) }}>Download CSV</button>}
      </div>
      {report.isError && !report.isFetching ? <ReportFailed retry={() => { void report.refetch() }} /> : <Load query={report}>{(r) => <Body r={r} view={view} />}</Load>}
    </RecordsPage>
  )
}

const LinesHead = ({ total, download }: Readonly<{ total: number; download: () => void }>): ReactElement => (
  <div className="panel-head">
    <dl className="totals"><div><dt>Counted</dt><dd>{money(total)}</dd></div></dl>
    <button type="button" className="button-link" onClick={download}>Download CSV</button>
  </div>
)

export const SalesLines = (): ReactElement => {
  const [params] = useSearchParams()
  const kind = params.get('kind') === 'supermarket' ? 'supermarket' : 'distributor'
  const month = isMonth(params.get('month')) ? params.get('month') ?? lastFullMonth() : lastFullMonth()
  const sales = useSales(firstDay(month), kind)
  return (
    <RecordsPage title={`${kind === 'distributor' ? 'Distributor' : 'Supermarket'} sales, ${monthWords(month)}`} back={{ to: `/records?month=${month}`, words: 'Monthly report' }}>
      {sales.isError && !sales.isFetching ? <ReportFailed retry={() => { void sales.refetch() }} /> : <Load query={sales}>{(s) => (
        <section className="work-panel records-width">
          <LinesHead total={s.totals.counted_kobo} download={() => { downloadCsv(`sales-${kind}-${month}.csv`, [['Date', 'Kind', 'Order', 'From', 'Counted'], ...s.rows.map((x) => [x.day, x.line_kind === 'refund' ? 'Refund' : 'Payment', x.order_ref, x.party, { amount: x.counted_kobo }])]) }} />
          {s.rows.length === 0 ? <p className="muted">Nothing recorded for {monthWords(month)} yet.</p> : (
            <table className="table table-compact">
              <thead><tr><th>Order</th><th>Date</th><th>{kind === 'distributor' ? 'Distributor' : 'Account'}</th><th>Kind</th><th className="amount">Counted</th></tr></thead>
              <tbody>{s.rows.map((x) => (
                <tr key={x.id}>
                  <td><Link className="name" to={kind === 'distributor' ? `/orders/${x.order_id}` : `/supermarkets/orders/${x.order_id}`}>{x.order_ref}</Link><CardLine phone={[shortDate(x.day), x.party, x.line_kind === 'refund' ? 'Refund' : 'Payment']} /></td>
                  <td className="card-hide">{shortDate(x.day)}</td>
                  <td className="card-hide">{x.party}</td>
                  <td className="card-hide">{x.line_kind === 'refund' ? 'Refund' : 'Payment'}</td>
                  <td className="amount">{money(x.counted_kobo)}</td>
                </tr>
              ))}</tbody>
            </table>
          )}
        </section>
      )}</Load>}
    </RecordsPage>
  )
}

const keptWords = { payout: 'Payout', kept_share: 'Kept: share', kept_adjustment: 'Kept: adjustment paid back' } as const

export const PayoutLines = (): ReactElement => {
  const [params] = useSearchParams()
  const month = isMonth(params.get('month')) ? params.get('month') ?? lastFullMonth() : lastFullMonth()
  const payouts = usePayouts(firstDay(month))
  return (
    <RecordsPage title={`Distributor payouts, ${monthWords(month)}`} back={{ to: `/records?month=${month}`, words: 'Monthly report' }}>
      <p className="lead">Some money isn't counted here. A payout voided as 'did not get this money' that went to someone else, or a share settled outside the site that you paid: record it as an expense (Running the business, Other). Money you get back, or an adjustment a distributor paid back outside the site: record it as other income (Other).</p>
      {payouts.isError && !payouts.isFetching ? <ReportFailed retry={() => { void payouts.refetch() }} /> : <Load query={payouts}>{(p) => (
        <section className="work-panel records-width">
          <LinesHead total={p.totals.counted_kobo} download={() => { downloadCsv(`payouts-${month}.csv`, [['Date', 'Distributor', 'Line', 'Counted'], ...p.rows.map((x) => [x.day, x.distributor, keptWords[x.line_kind], { amount: x.counted_kobo }])]) }} />
          {p.kept_payouts.map((k) => (
            <div key={k.payout_id} className="panel panel-neutral">
              <p><strong>{k.distributor}, {shortDate(k.day)}: payout of {money(k.total_kobo)} voided as “got this money”</strong>{k.void_reason === null ? '' : `: “${k.void_reason}”`}. Counted: {money(k.counted_kobo)}.</p>
            </div>
          ))}
          {p.rows.length === 0 ? <p className="muted">Nothing recorded for {monthWords(month)} yet.</p> : (
            <table className="table table-compact">
              <thead><tr><th>Distributor</th><th>Date</th><th>Line</th><th className="amount">Counted</th></tr></thead>
              <tbody>{p.rows.map((x) => (
                <tr key={x.id + x.line_kind}>
                  <td><strong>{x.distributor}</strong><CardLine phone={[shortDate(x.day), keptWords[x.line_kind]]} /></td>
                  <td className="card-hide">{shortDate(x.day)}</td>
                  <td className="card-hide">{keptWords[x.line_kind]}</td>
                  <td className="amount">{money(x.counted_kobo)}</td>
                </tr>
              ))}</tbody>
            </table>
          )}
        </section>
      )}</Load>}
    </RecordsPage>
  )
}
