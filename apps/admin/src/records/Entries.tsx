import { Confirm } from '@charis/shared/components/Confirm'
import { Filters } from '@charis/shared/components/Layout'
import { shortDate } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import { useState, type ReactElement } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Load } from '../ui/Load'
import { SelectInput, TextInput, Tick } from '../ui/Inputs'
import { allEntries, figureSchema, kindSchema, kinds, useEntries, useEntry, useSettings, type Entry, type EntryDetail, type EntryFilters, type Figure } from './data'
import { useLocked } from './EntryForm'
import { Amount, CardLine, changes, StaleNotice, useBase, downloadCsv, HistoryList, isMonth, SendAgain, useFirstMonth, useNames, LockedPanel, monthOptions, Reason, ReceiptPicker, RecordsPage, ReplyPanel, reasonError, SavedFiles, saveBlocked, thisMonth, useReceipts, VoidedBadge, type HistoryRow } from './parts'
import { useSender } from './requests'
import { kindWords, methodWords, monthWords, nothingMatches, voidedWords, what } from './words'

const figureWords: Readonly<Record<Figure, string>> = {
  expense: 'Expenses', other_income: 'Other income', interest: 'Loan interest', repayments: 'Loan repayments', loan_received: 'Loans received', owner_in: 'Owner money in', owner_out: 'Owner money out',
}

const whoCell = (e: Entry): string => (e.group !== null && e.category !== null ? `${e.group} › ${e.category}` : '')

const csvRows = (rows: readonly Entry[], counted: boolean): readonly (readonly (string | Readonly<{ amount: number }>)[])[] => [
  ['Date', 'What', 'Kind', 'Category', 'Paid to or from', 'Method', 'Reference', 'Files', 'Out', 'In', ...(counted ? ['Counted'] : []), 'Voided'],
  ...rows.map((e) => [e.paid_on, what(e), kindWords[e.kind], whoCell(e), e.payee ?? '', methodWords[e.method], e.reference ?? '', String(e.files),
    e.direction === 'out' && !e.voided ? { amount: e.amount_kobo } : '', e.direction === 'in' && !e.voided ? { amount: e.amount_kobo } : '', ...(counted ? [{ amount: e.counted_kobo }] : []), e.voided ? `Voided: ${e.void_reason ?? ''}` : '']),
]

export const Entries = (): ReactElement => {
  const [params, setParams] = useSearchParams()
  const figure = figureSchema.safeParse(params.get('figure')).data ?? null
  const salaryMonth = params.get('salary_month')
  const fromSalary = isMonth(salaryMonth)
  const rawMonth = params.get('month') ?? ''
  const month = isMonth(rawMonth) ? rawMonth : rawMonth === 'all' || fromSalary ? '' : thisMonth()
  const kind = kindSchema.safeParse(params.get('kind')).data
  const [search, setSearch] = useState(params.get('search') ?? '')
  const [category, setCategory] = useState(params.get('category') ?? '')
  const [voided, setVoided] = useState(false)
  const [pages, setPages] = useState(1)
  const settings = useSettings()
  const group = category.startsWith('g:') ? category.slice(2) : undefined
  const cat = category.startsWith('c:') ? category.slice(2) : undefined
  const filters: EntryFilters = {
    ...(month === '' ? {} : { month }), ...(search.trim() === '' ? {} : { search: search.trim() }), ...(kind === undefined ? {} : { kind }), ...(group === undefined ? {} : { group_id: group }),
    ...(cat === undefined ? {} : { category_id: cat }), ...(fromSalary ? { salary_month: salaryMonth } : {}), ...(figure === null && voided ? { show_voided: true } : {}),
  }
  const list = useEntries(filters, figure, pages === 1 ? 1 : 0)
  const change = (key: string, value: string | null, also: readonly string[] = []): void => {
    const next = new URLSearchParams(params)
    if (value === null || value === '') next.delete(key)
    else next.set(key, value)
    also.forEach((k) => { next.delete(k) })
    setParams(next, { replace: true })
    setPages(1)
  }
  const first = useFirstMonth()
  const categoryOptions = [['', 'Every group and category'] as const, ...(settings.data?.groups ?? []).flatMap((g) => [[`g:${g.id}`, g.name] as const, ...g.categories.map((c) => [`c:${c.id}`, `${g.name} › ${c.name}`] as const)])]
  return (
    <RecordsPage title="Entries" action={<Link className="button" to="/records/entries/new">+ Record</Link>}>
      <section className="work-panel" aria-label="Entries">
        {(figure !== null || fromSalary) && (
          <div className="tabs">
            {figure !== null && <button type="button" className="chip" onClick={() => { change('figure', null) }}>{figureWords[figure]}, {monthWords(month)} <span aria-hidden>×</span><span className="visually-hidden"> (remove this filter)</span></button>}
            {fromSalary && <button type="button" className="chip" onClick={() => { change('salary_month', null, ['kind']) }}>Salary month {monthWords(salaryMonth)} <span aria-hidden>×</span><span className="visually-hidden"> (remove this filter)</span></button>}
          </div>
        )}
        <Filters dense>
          <TextInput label="Search" type="search" placeholder="What, payee or reference" value={search} change={(s) => { setSearch(s); setPages(1) }} />
          {!fromSalary && <SelectInput label="Month" value={month} options={[...(figure === null ? [['', 'Every month'] as const] : []), ...monthOptions(first, month === '' ? null : month)]} change={(m) => { change('month', m === '' ? 'all' : m) }} />}
          <SelectInput label="Kind" value={kind ?? ''} options={[['', 'Every kind'], ...kinds.map((k) => [k, kindWords[k]] as const)]} change={(k) => { change('kind', k) }} />
          <SelectInput label="Group or category" value={category} options={categoryOptions} change={(c) => { setCategory(c); setPages(1) }} />
          {figure === null && <Tick checked={voided} change={(v) => { setVoided(v); setPages(1) }}>Show voided</Tick>}
        </Filters>
        <Load query={list}>{(data) => (
          <>
            <div className="panel-head">
              <dl className="totals">
                <div><dt>Out</dt><dd>{money(data.totals.out_kobo)}</dd></div>
                <div><dt>In</dt><dd>{money(data.totals.in_kobo)}</dd></div>
                {figure !== null && <div><dt>Counted</dt><dd>{money(data.totals.counted_kobo)}</dd></div>}
                <div><dt>Entries</dt><dd>{data.total_rows}</dd></div>
              </dl>
              <button type="button" className="button-link" onClick={() => { void allEntries(filters, figure).then((all) => { downloadCsv(`entries-${month === '' ? 'all' : month}.csv`, csvRows(all.rows, figure !== null)) }) }}>Download CSV</button>
            </div>
            {data.rows.length === 0 ? <p className="muted">{month !== '' && figure === null && search === '' && kind === undefined && category === '' ? `Nothing recorded for ${monthWords(month)} yet.` : nothingMatches}</p> : (
              <table className="table table-compact">
                <thead><tr><th>What</th><th>Date</th><th>Paid to or from</th><th className="tablet-hide">Method</th><th className="num tablet-hide">Files</th><th className="amount">Out</th><th className="amount">In</th>{figure !== null && <th className="amount">Counted</th>}</tr></thead>
                <tbody>
                  {data.rows.map((e) => (
                    <tr key={e.id} className={e.voided ? 'row-muted' : undefined}>
                      <td>
                        <Link className="name" to={`/records/entries/${e.id}`}>{what(e)}</Link>
                        <CardLine shown={[whoCell(e), e.voided ? `Voided: ${e.void_reason ?? ''}` : ''].filter((w) => w !== '').join(' · ')} phone={[shortDate(e.paid_on), e.payee ?? '', methodWords[e.method]]} />
                      </td>
                      <td className="card-hide">{shortDate(e.paid_on)}</td>
                      <td className="card-hide">{e.payee ?? 'None'}</td>
                      <td className="card-hide tablet-hide">{methodWords[e.method]}</td>
                      <td className="num card-hide tablet-hide">{e.files}</td>
                      <td className={e.direction === 'out' ? 'amount' : 'amount card-hide'}>{e.direction === 'out' && <>{e.voided && <VoidedBadge />} <Amount kobo={e.amount_kobo} voided={e.voided} /></>}</td>
                      <td className={e.direction === 'in' ? 'amount' : 'amount card-hide'}>{e.direction === 'in' && <>{e.voided && <VoidedBadge />} <Amount kobo={e.amount_kobo} voided={e.voided} /></>}</td>
                      {figure !== null && <td className="amount card-hide">{money(e.counted_kobo)}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <div className="table-foot">
              <span>{data.rows.length === data.total_rows ? `${String(data.total_rows)} ${data.total_rows === 1 ? 'entry' : 'entries'}` : `Showing ${String(data.rows.length)} of ${String(data.total_rows)}`}</span>
              {pages === 1 && data.total_rows > data.rows.length && <button type="button" className="button-link" onClick={() => { setPages(0) }}>Show more</button>}
            </div>
          </>
        )}</Load>
      </section>
    </RecordsPage>
  )
}

const Detail = ({ e }: Readonly<{ e: EntryDetail }>): ReactElement => {
  const locked = useLocked()
  const lockedMonth = locked(e.paid_on) ?? (e.salary_month === null ? null : locked(e.salary_month))
  const sender = useSender('entry-change', e.id)
  const base = useBase(e.version)
  const blocked = e.voided || lockedMonth !== null || e.kind === 'loan_received' || base.stale || (sender.waiting !== null && sender.reply === null)
  const [key, setKey] = useState(() => crypto.randomUUID())
  const receipts = useReceipts(key, 3 - e.files.length)
  const [reason, setReason] = useState('')
  const [reasonErr, setReasonErr] = useState<string | undefined>(undefined)
  const fresh = (): void => { setKey(crypto.randomUUID()) }
  const names = useNames()
  const ordered = [...e.versions].sort((a, b) => a.version - b.version)
  const before = new Map(ordered.map((v, n) => [v.version, n === 0 ? null : ordered[n - 1]?.row ?? null]))
  const history: readonly HistoryRow[] = [
    ...e.versions.map((v) => ({ key: `v${String(v.version)}`, action: v.action, by: v.by, at: v.at, reason: v.reason, detail: v.action === 'edited' ? changes(before.get(v.version) ?? null, v.row, names) : undefined })),
    ...e.file_history.map((h, n) => ({ key: `f${String(n)}`, action: h.action, by: h.by, at: h.at, reason: h.reason })),
  ].sort((a, b) => b.at.localeCompare(a.at))
  const addFiles = (): void => { void sender.send('br_add_files', key, { entry_id: e.id, loan_id: null, expected_version: base.version, paths: receipts.paths }).then((r) => { base.answer(r); if (r?.result === 'done') receipts.reset(); fresh() }) }
  const block = saveBlocked(receipts)
  return (
    <>
      {e.voided && <div className="panel panel-cancelled" role="status"><VoidedBadge /> {e.void_reason} {voidedWords}</div>}
      {lockedMonth !== null && <LockedPanel month={lockedMonth} what="entry" />}
      {e.kind === 'loan_received' && <div className="panel panel-neutral" role="status">Change this on the loan. <Link to={`/records/loans/${e.loan_id ?? ''}`}>Open the loan</Link></div>}
      <ReplyPanel sender={sender} context={{ locked: 'entry' }} />
      {sender.reply?.result !== 'stale' && <StaleNotice stale={base.stale} last={e.last} />}
      {sender.waiting !== null && sender.reply === null && <SendAgain sender={sender} onAnswer={base.answer} words={<p>A change to this entry</p>} />}
      <section className="work-panel panel-form" aria-labelledby="entry-details">
        <div className="panel-head">
          <h2 id="entry-details">Details</h2>
          {e.kind !== 'loan_received' && (blocked ? <button type="button" className="button button-secondary" disabled>Edit</button> : <Link className="button button-secondary" to={`/records/entries/${e.id}/edit`}>Edit</Link>)}
        </div>
        <dl className="facts">
          <dt>Kind</dt><dd>{kindWords[e.kind]}</dd>
          <dt>Date paid</dt><dd>{shortDate(e.paid_on)}</dd>
          <dt>Amount</dt><dd><Amount kobo={e.amount_kobo} voided={e.voided} /></dd>
          {e.kind === 'loan_repayment' && <><dt>Interest part</dt><dd>{money(e.interest_kobo ?? 0)}</dd></>}
          {e.group !== null && <><dt>Category</dt><dd>{e.group} › {e.category}</dd></>}
          {e.salary_month !== null && <><dt>Salary month</dt><dd>{monthWords(e.salary_month)}</dd></>}
          <dt>{e.direction === 'in' ? 'Received from' : 'Paid to'}</dt><dd>{e.payee ?? 'None'}</dd>
          <dt>Method</dt><dd>{methodWords[e.method]}</dd>
          <dt>Reference</dt><dd>{e.reference ?? 'None'}</dd>
          <dt>Note</dt><dd>{e.note ?? 'None'}</dd>
          {e.loan_id !== null && <><dt>Loan</dt><dd><Link to={`/records/loans/${e.loan_id}`}>Open the loan</Link></dd></>}
        </dl>
      </section>
      <section className="work-panel panel-form">
        <h2>Receipts</h2>
        <SavedFiles files={e.files} blocked={blocked} busy={sender.busy} onRemove={(f, why) => { void sender.send('br_remove_file', base.key, { file_id: f.id, expected_version: base.version, reason: why }).then(base.answer) }} />
        <ReceiptPicker receipts={receipts} disabled={blocked} />
        {receipts.items.length > 0 && <div className="actions"><button type="button" className="button" data-bottom-cta disabled={sender.busy || blocked || block !== undefined || receipts.paths.length === 0} onClick={addFiles}>Add to this entry</button>{block !== undefined && <span className="field-help">{block}</span>}</div>}
      </section>
      {e.kind !== 'loan_received' && (
        <section className="work-panel panel-form">
          <h2>Void this entry</h2>
          <p className="muted">A void can't be undone. To change a voided entry, record it again.</p>
          <Reason label="Why void it? (needed)" value={reason} change={setReason} error={reasonErr} />
          <Confirm action="Void" confirm="Yes, void it" destructive busy={sender.busy} disabled={blocked}
            check={() => { const err = reasonError(reason); setReasonErr(err); return err === undefined }}
            run={() => { void sender.send('br_void_entry', base.key, { entry_id: e.id, expected_version: base.version, reason: reason.trim() }).then(base.answer) }}>
            <p>Void {money(e.amount_kobo)} for {what(e)}?</p>
          </Confirm>
        </section>
      )}
      <HistoryList rows={history} />
    </>
  )
}

export const EntryPage = (): ReactElement => {
  const { id = '' } = useParams()
  const entry = useEntry(id)
  const heading = entry.data === undefined || entry.data === null ? 'Entry' : what(entry.data)
  return (
    <RecordsPage title={heading} back={{ to: '/records/entries', words: 'Entries' }}>
      <Load query={entry}>{(e) => (e === null ? <p>This entry doesn't exist.</p> : <Detail e={e} />)}</Load>
    </RecordsPage>
  )
}
