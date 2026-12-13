import { shortDate } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import { FormRow } from '@charis/shared/components/Layout'
import { useState, type ReactElement } from 'react'
import { Link } from 'react-router-dom'
import { Load } from '../ui/Load'
import { DateInput, SelectInput } from '../ui/Inputs'
import { useByCategory, useMachinery, useYear, type Year } from './data'
import { CardLine, downloadCsv, firstDay, lastDay, lastFullMonth, MonthBadge, monthStatusWords, RecordsPage, thisMonth, useFirstMonth } from './parts'
import { monthWords, reportError, resultWords, what } from './words'

const years = (first: string): readonly (readonly [string, string])[] => {
  const now = Number(thisMonth().slice(0, 4))
  return Array.from({ length: Math.max(1, now - Number(first.slice(0, 4)) + 1) }, (_, n) => String(now - n)).map((y) => [y, y] as const)
}
const Failed = (): ReactElement => <div className="panel panel-error" role="alert">{reportError}</div>

const Head = ({ id, title, download }: Readonly<{ id: string; title: string; download?: (() => void) | undefined }>): ReactElement => (
  <div className="panel-head"><h2 id={id}>{title}</h2>{download !== undefined && <button type="button" className="button-link" onClick={download}>Download CSV</button>}</div>
)

const yearStart = (y: Year): number => y.months.findIndex((m) => m.income !== 0 || m.spending !== 0)
const yearShown = (y: Year): Year['months'] => { const started = yearStart(y); return started < 0 ? [] : y.months.slice(started).filter((m) => m.month <= thisMonth()) }

const YearView = ({ year }: Readonly<{ year: number }>): ReactElement => {
  const data = useYear(year)
  const ready = data.data
  const head = <Head id="year-title" title="Year at a glance" download={ready === undefined ? undefined : () => { downloadCsv(`year-${String(year)}.csv`, [['Month', 'Income', 'Spending', 'Profit or loss', 'Result', 'Year so far', 'Status'], ...yearShown(ready).map((m) => [m.month, { amount: m.income }, { amount: m.spending }, { amount: m.profit }, m.profit === 0 ? 'Broke even' : m.profit > 0 ? 'Profit' : 'Loss', { amount: m.year_to_date }, monthStatusWords[m.status]])]) }} />
  if (data.isError && !data.isFetching) return <>{head}<Failed /></>
  return (
    <>{head}<Load query={data}>{(y) => {
      const started = yearStart(y)
      const shown = yearShown(y)
      return (
        <>
          {started > 0 && <p className="muted">{monthWords(y.months[0]?.month ?? `${String(year)}-01`)} to {monthWords(y.months[started - 1]?.month ?? `${String(year)}-01`)}: no records yet.</p>}
          {shown.length === 0 ? <p className="muted">Nothing recorded for {year} yet.</p> : (
            <div className="table-scope"><table className="table table-cards table-wide">
              <thead><tr><th>Month</th><th className="amount">Income</th><th className="amount">Spending</th><th className="amount">Profit or loss</th><th className="amount">Year so far</th><th>Status</th></tr></thead>
              <tbody>{shown.map((m) => (
                <tr key={m.month}>
                  <td><Link className="name" to={`/records?month=${m.month}`}>{monthWords(m.month)}</Link><CardLine phone={[`Income ${money(m.income)}`, `Spending ${money(m.spending)}`]} /></td>
                  <td className="amount card-hide">{money(m.income)}</td>
                  <td className="amount card-hide">{money(m.spending)}</td>
                  <td className={`amount ${m.profit > 0 ? 'tone-good' : m.profit < 0 ? 'tone-bad' : ''}`}>{resultWords(m.profit, 'profit')}</td>
                  <td className="amount card-hide">{resultWords(m.year_to_date, 'profit')}</td>
                  <td className="card-status"><MonthBadge status={m.status} /></td>
                </tr>
              ))}</tbody>
            </table></div>
          )}
        </>
      )
    }}</Load></>
  )
}

const ByCategory = (): ReactElement => {
  const [from, setFrom] = useState(firstDay(lastFullMonth()))
  const [to, setTo] = useState(lastDay(lastFullMonth()))
  const wrong = from !== '' && to !== '' && from > to
  const data = useByCategory(wrong ? to : from, to)
  const ready = data.data
  return (
    <>
      <Head id="category-title" title="Spending by category" download={wrong || ready === undefined ? undefined : () => { downloadCsv(`spending-by-category-${from}-to-${to}.csv`, [['Group', 'Category', 'Amount', 'Share %'], ...ready.rows.map((r) => [r.group, r.category, { amount: r.total_kobo }, r.share.toFixed(1)])]) }} />
      <FormRow>
        <DateInput label="From" value={from} change={setFrom} />
        <DateInput label="To" value={to} change={setTo} error={wrong ? 'The \'From\' date must be on or before the \'To\' date.' : undefined} />
      </FormRow>
      {!wrong && (data.isError && !data.isFetching ? <Failed /> : <Load query={data}>{(c) => (
        <>
          <dl className="totals"><div><dt>Total expenses</dt><dd>{money(c.total_kobo)}</dd></div></dl>
          {c.rows.length === 0 ? <p className="muted">No expenses in these dates.</p> : (
            <ul className="plain-list bars">
              {c.rows.map((r) => (
                <li key={r.category_id} className="bar-row">
                  <span>{r.group} › {r.category}</span>
                  <span className="share-bar" aria-hidden><span style={{ width: `${String(Math.max(r.share, 0.5))}%` }} /></span>
                  <span className="amount bar-figure">{money(r.total_kobo)} ({r.share.toFixed(1)}%)</span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}</Load>)}
    </>
  )
}

const MachineryView = ({ year }: Readonly<{ year: number }>): ReactElement => {
  const data = useMachinery(year)
  const ready = data.data
  const head = <Head id="machinery-title" title="Machinery bought" download={ready === undefined ? undefined : () => { downloadCsv(`machinery-${String(year)}.csv`, [['Date', 'What', 'Category', 'Bought from', 'Cost'], ...ready.rows.map((e) => [e.paid_on, what(e), e.category ?? '', e.payee ?? '', { amount: e.amount_kobo }])]) }} />
  if (data.isError && !data.isFetching) return <>{head}<Failed /></>
  return (
    <>{head}<Load query={data}>{(m) => (
      <>
        <dl className="totals"><div><dt>Total</dt><dd>{money(m.total_kobo)}</dd></div></dl>
        {m.rows.length === 0 ? <p className="muted">No machinery bought in {year}.</p> : (
          <table className="table table-cards">
            <thead><tr><th>What</th><th>Date</th><th>Category</th><th>Bought from</th><th className="amount">Cost</th></tr></thead>
            <tbody>{m.rows.map((e) => (
              <tr key={e.id}>
                <td><Link className="name" to={`/records/entries/${e.id}`}>{what(e)}</Link><CardLine phone={[shortDate(e.paid_on), e.category ?? '', e.payee ?? '']} /></td>
                <td className="card-hide">{shortDate(e.paid_on)}</td>
                <td className="card-hide">{e.category}</td>
                <td className="card-hide">{e.payee ?? 'None'}</td>
                <td className="amount">{money(e.amount_kobo)}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </>
    )}</Load></>
  )
}

export const Reports = (): ReactElement => {
  const [year, setYear] = useState(thisMonth().slice(0, 4))
  const first = useFirstMonth()
  return (
    <RecordsPage title="Reports">
      <SelectInput label="Year" size="xs" value={year} options={years(first)} change={setYear} />
      <section className="work-panel records-width" aria-labelledby="year-title"><YearView year={Number(year)} /></section>
      <section className="work-panel records-width" aria-labelledby="category-title"><ByCategory /></section>
      <section className="work-panel records-width" aria-labelledby="machinery-title"><MachineryView year={Number(year)} /></section>
    </RecordsPage>
  )
}
