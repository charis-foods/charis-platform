import { shortDate } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import { useState, type ReactElement } from 'react'
import { Link } from 'react-router-dom'
import { Load } from '../ui/Load'
import { DateInput, SelectInput } from '../ui/Inputs'
import { useByCategory, useMachinery, useYear } from './data'
import { downloadCsv, firstDay, lastDay, lastFullMonth, MonthBadge, monthStatusWords, RecordsPage, thisMonth, useFirstMonth } from './parts'
import { monthWords, reportError, resultWords, what } from './words'

const years = (first: string): readonly (readonly [string, string])[] => {
  const now = Number(thisMonth().slice(0, 4))
  return Array.from({ length: Math.max(1, now - Number(first.slice(0, 4)) + 1) }, (_, n) => String(now - n)).map((y) => [y, y] as const)
}
const Failed = (): ReactElement => <div className="panel panel-error" role="alert">{reportError}</div>

const YearView = ({ year }: Readonly<{ year: number }>): ReactElement => {
  const data = useYear(year)
  if (data.isError && !data.isFetching) return <Failed />
  return (
    <Load query={data}>{(y) => {
      const started = y.months.findIndex((m) => m.income !== 0 || m.spending !== 0)
      const shown = started < 0 ? [] : y.months.slice(started).filter((m) => m.month <= thisMonth())
      return (
        <>
          <div className="actions"><button type="button" className="button button-secondary" onClick={() => { downloadCsv(`year-${String(year)}.csv`, [['Month', 'Income', 'Spending', 'Profit or loss', 'Result', 'Year so far', 'Status'], ...shown.map((m) => [m.month, { amount: m.income }, { amount: m.spending }, { amount: m.profit }, m.profit === 0 ? 'Broke even' : m.profit > 0 ? 'Profit' : 'Loss', { amount: m.year_to_date }, monthStatusWords[m.status]])]) }}>Download CSV</button></div>
          {started > 0 && <p className="muted">{monthWords(y.months[0]?.month ?? `${String(year)}-01`)} to {monthWords(y.months[started - 1]?.month ?? `${String(year)}-01`)}: no records yet.</p>}
          {shown.length === 0 ? <p>Nothing recorded for {year} yet.</p> : (
            <table className="table sm-table">
              <thead><tr><th>Month</th><th className="amount">Income</th><th className="amount">Spending</th><th className="amount">Profit or loss</th><th className="amount">Year so far</th><th>Status</th></tr></thead>
              <tbody>{shown.map((m) => (
                <tr key={m.month}>
                  <td data-label="Month"><Link to={`/records?month=${m.month}`}>{monthWords(m.month)}</Link></td>
                  <td data-label="Income" className="amount">{money(m.income)}</td>
                  <td data-label="Spending" className="amount">{money(m.spending)}</td>
                  <td data-label="Profit or loss" className={`amount ${m.profit > 0 ? 'tone-good' : m.profit < 0 ? 'tone-bad' : ''}`}>{resultWords(m.profit, 'profit')}</td>
                  <td data-label="Year so far" className="amount">{resultWords(m.year_to_date, 'profit')}</td>
                  <td data-label="Status"><MonthBadge status={m.status} /></td>
                </tr>
              ))}</tbody>
            </table>
          )}
        </>
      )
    }}</Load>
  )
}

const ByCategory = (): ReactElement => {
  const [from, setFrom] = useState(firstDay(lastFullMonth()))
  const [to, setTo] = useState(lastDay(lastFullMonth()))
  const wrong = from !== '' && to !== '' && from > to
  const data = useByCategory(wrong ? to : from, to)
  return (
    <>
      <div className="search">
        <DateInput label="From" value={from} change={setFrom} />
        <DateInput label="To" value={to} change={setTo} error={wrong ? 'The \'From\' date must be on or before the \'To\' date.' : undefined} />
      </div>
      {!wrong && (data.isError && !data.isFetching ? <Failed /> : <Load query={data}>{(c) => (
        <>
          <div className="actions"><button type="button" className="button button-secondary" onClick={() => { downloadCsv(`spending-by-category-${from}-to-${to}.csv`, [['Group', 'Category', 'Amount', 'Share %'], ...c.rows.map((r) => [r.group, r.category, { amount: r.total_kobo }, r.share.toFixed(1)])]) }}>Download CSV</button></div>
          <p>Total expenses: <strong>{money(c.total_kobo)}</strong></p>
          {c.rows.length === 0 ? <p>No expenses in these dates.</p> : (
            <ul className="plain-list bars">
              {c.rows.map((r) => (
                <li key={r.category_id} className="bar-row">
                  <span>{r.group} › {r.category}</span>
                  <span className="share-bar" aria-hidden><span style={{ width: `${String(Math.max(r.share, 0.5))}%` }} /></span>
                  <span className="amount">{money(r.total_kobo)} ({r.share.toFixed(1)}%)</span>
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
  if (data.isError && !data.isFetching) return <Failed />
  return (
    <Load query={data}>{(m) => (
      <>
        <div className="actions"><button type="button" className="button button-secondary" onClick={() => { downloadCsv(`machinery-${String(year)}.csv`, [['Date', 'What', 'Category', 'Bought from', 'Cost'], ...m.rows.map((e) => [e.paid_on, what(e), e.category ?? '', e.payee ?? '', { amount: e.amount_kobo }])]) }}>Download CSV</button></div>
        <p>Total: <strong>{money(m.total_kobo)}</strong></p>
        {m.rows.length === 0 ? <p>No machinery bought in {year}.</p> : (
          <table className="table sm-table">
            <thead><tr><th>Date</th><th>What</th><th>Category</th><th>Bought from</th><th className="amount">Cost</th></tr></thead>
            <tbody>{m.rows.map((e) => (
              <tr key={e.id}>
                <td data-label="Date">{shortDate(e.paid_on)}</td>
                <td data-label="What"><Link to={`/records/entries/${e.id}`}>{what(e)}</Link></td>
                <td data-label="Category">{e.category}</td>
                <td data-label="Bought from">{e.payee ?? 'None'}</td>
                <td data-label="Cost" className="amount">{money(e.amount_kobo)}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </>
    )}</Load>
  )
}

export const Reports = (): ReactElement => {
  const [year, setYear] = useState(thisMonth().slice(0, 4))
  const first = useFirstMonth()
  return (
    <RecordsPage title="Reports">
      <SelectInput label="Year" value={year} options={years(first)} change={setYear} />
      <section className="work-panel"><h2>Year at a glance</h2><YearView year={Number(year)} /></section>
      <section className="work-panel"><h2>Spending by category</h2><ByCategory /></section>
      <section className="work-panel"><h2>Machinery bought</h2><MachineryView year={Number(year)} /></section>
    </RecordsPage>
  )
}
