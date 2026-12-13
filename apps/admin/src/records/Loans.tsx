import { Confirm } from '@charis/shared/components/Confirm'
import { shortDate, today } from '@charis/shared/lib/dates'
import { money, parseNaira } from '@charis/shared/lib/money'
import { useState, type ReactElement, type SubmitEvent } from 'react'
import { FormRow } from '@charis/shared/components/Layout'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Load } from '../ui/Load'
import { AreaInput, DateInput, MoneyInput } from '../ui/Inputs'
import { useNotice } from '../ui/notice'
import { useLoan, useLoans, useSettings, type LoanDetail, type Method, type Reply } from './data'
import { useLocked } from './EntryForm'
import {
  Amount, arriveWith, CardLine, StaleNotice, useBase, downloadCsv, HistoryList, loanWords, useNames, historyRows, LoanBadge, LockedPanel, Pills, Reason, ReceiptPicker, RecordsPage, ReplyPanel, reasonError, SavedFiles, saveBlocked, SearchPayee, SendAgain, useReceipts, VoidedBadge,
} from './parts'
import { useSender } from './requests'
import { fileProblemWords, futureDate, lenderLocked, loanVoidedWords, methodWords, pickDate, pickMethod, savedWords, sayWhy, tooLong, typeAmount, what } from './words'

const methodOptions = (['cash', 'transfer', 'pos', 'cheque'] as const).map((m) => [m, methodWords[m]] as const)
const nairaText = (kobo: number): string => (kobo / 100).toFixed(2)

export const Loans = (): ReactElement => {
  const loans = useLoans()
  return (
    <RecordsPage title="Loans" action={<Link className="button" to="/records/loans/new">+ Record a loan</Link>}>
      <Load query={loans}>{(l) => (
        <section className="work-panel table-scope" aria-label="Loans">
          <div className="panel-head">
            <dl className="totals"><div><dt>Total still owed</dt><dd>{money(l.total_owed_kobo)}</dd></div></dl>
            <button type="button" className="button-link" onClick={() => {
              downloadCsv('loans.csv', [['Lender', 'Received on', 'Received', 'Principal repaid', 'Interest paid', 'Still owed', 'Status'],
                ...l.rows.map((x) => [x.lender, x.received_on, { amount: x.voided ? 0 : x.amount_kobo }, { amount: x.principal_repaid_kobo }, { amount: x.interest_paid_kobo }, { amount: x.owed_kobo }, loanWords[x.status]])])
            }}>Download CSV</button>
          </div>
          {l.rows.length === 0 ? <p className="muted">No loans recorded yet. Add the first with + Record a loan.</p> : (
            <table className="table table-cards table-wide">
              <thead><tr><th>Lender</th><th>Received</th><th className="amount">Amount</th><th className="amount">Repaid</th><th className="amount">Interest paid</th><th className="amount">Still owed</th><th>Status</th></tr></thead>
              <tbody>{l.rows.map((x) => (
                <tr key={x.id} className={x.voided ? 'row-muted' : undefined}>
                  <td><Link className="name" to={`/records/loans/${x.id}`}>{x.lender}</Link><CardLine phone={[shortDate(x.received_on), `Borrowed ${money(x.amount_kobo)}`]} /></td>
                  <td className="card-hide">{shortDate(x.received_on)}</td>
                  <td className="amount card-hide"><Amount kobo={x.amount_kobo} voided={x.voided} /></td>
                  <td className="amount card-hide">{money(x.principal_repaid_kobo)}</td>
                  <td className="amount card-hide">{money(x.interest_paid_kobo)}</td>
                  <td className="amount"><span className="card-only">Owed </span>{money(x.owed_kobo)}</td>
                  <td className="card-status"><LoanBadge status={x.status} /></td>
                </tr>
              ))}</tbody>
            </table>
          )}
        </section>
      )}</Load>
    </RecordsPage>
  )
}

type LoanValues = Readonly<{ lender: string; date: string; amount: string; method: Method | ''; terms: string; reason: string }>

const LoanForm = ({ editing, lenders, staffNames, firstRepayment, onDone, hold = false }: Readonly<{ editing: LoanDetail | null; lenders: readonly Readonly<{ id: string; name: string }>[]; staffNames: readonly string[]; firstRepayment: string | null; onDone?: () => void; hold?: boolean }>): ReactElement => {
  const navigate = useNavigate()
  const { show } = useNotice()
  const locked = useLocked()
  const sender = useSender(editing === null ? 'loan-new' : 'loan-edit', editing?.id ?? 'new')
  const [v, setV] = useState<LoanValues>(editing === null ? { lender: '', date: '', amount: '', method: '', terms: '', reason: '' }
    : { lender: editing.lender, date: editing.received_on, amount: nairaText(editing.amount_kobo), method: editing.method, terms: editing.terms_note ?? '', reason: '' })
  const [key, setKey] = useState(() => sender.waiting?.key ?? crypto.randomUUID())
  const receipts = useReceipts(key)
  const [errors, setErrors] = useState<Readonly<Record<string, string>>>({})
  const [version] = useState(editing?.version ?? null)
  const [stale, setStale] = useState(false)
  const set = (c: Partial<LoanValues>): void => { setV({ ...v, ...c }); setErrors({}) }
  const lockedMonth = (v.date === '' ? null : locked(v.date)) ?? (editing === null ? null : locked(editing.received_on))
  const hasRepayments = editing !== null && editing.repayments.some((r) => !r.voided)
  const block = saveBlocked(receipts)
  const submit = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (stale || hold) return
    const found: Record<string, string> = {}
    const amount = parseNaira(v.amount)
    const typed = v.lender.trim()
    if (typed === '') found['lender'] = 'Pick or type the lender.'
    else if (typed.length > 120) found['lender'] = tooLong(120)
    else if (staffNames.some((n) => n.toLowerCase() === typed.toLowerCase())) found['lender'] = `${typed} is staff (managed on Salaries), so they can't be a lender. Pick or type another lender.`
    if (v.date === '') found['received_on'] = pickDate
    else if (v.date > today()) found['received_on'] = futureDate
    else if (firstRepayment !== null && v.date > firstRepayment) found['received_on'] = `The loan date can't be after its first repayment (${shortDate(firstRepayment)}).`
    if (amount === null || amount === 0) found['amount_kobo'] = typeAmount
    if (v.method === '') found['method'] = pickMethod
    if (v.terms.trim().length > 1000) found['terms_note'] = tooLong(1000)
    if (editing !== null && v.reason.trim() === '') found['reason'] = sayWhy
    setErrors(found)
    if (Object.keys(found).length > 0 || lockedMonth !== null || block !== undefined) return
    const known = editing !== null && editing.lender.toLowerCase() === typed.toLowerCase() ? { id: editing.lender_payee_id } : lenders.find((l) => l.name.toLowerCase() === typed.toLowerCase())
    const lender = known === undefined ? { lender_payee_id: null, new_lender_name: typed } : { lender_payee_id: known.id, new_lender_name: null }
    const args = editing === null
      ? { ...lender, received_on: v.date, amount_kobo: amount, method: v.method, terms_note: v.terms.trim() === '' ? null : v.terms.trim(), file_paths: receipts.paths.length === 0 ? null : receipts.paths }
      : { loan_id: editing.id, expected_version: version, ...lender, received_on: v.date, amount_kobo: amount, method: v.method, terms_note: v.terms.trim() === '' ? null : v.terms.trim(), reason: v.reason.trim() }
    void sender.send(editing === null ? 'br_record_loan' : 'br_edit_loan', key, args).then((r) => { answer(r, amount ?? 0, typed, v.date) })
  }
  const answer = (r: Reply | null, amount: number, who: string, date: string): void => {
      if (r === null) return
      setKey(crypto.randomUUID())
      if (r.result === 'done' || r.result === 'already_recorded') {
        const notice = r.result === 'already_recorded' ? arriveWith('waiting', 'This was already saved. Nothing new was added.') : arriveWith('success', savedWords(amount, `loan from ${who}`, date))
        if (editing === null) void navigate(`/records/loans/${r.record_id ?? ''}`, { replace: true, state: notice })
        else { show(notice.notice); onDone?.() }
        return
      }
      if (r.result === 'stale') setStale(true)
      if (r.result === 'invalid') setErrors({ ...Object.fromEntries(r.fields.map((f) => [f, f === 'received_on' ? (v.date > today() ? futureDate : pickDate) : f === 'amount_kobo' ? typeAmount : f === 'method' ? pickMethod : f === 'lender' ? 'Pick or type another lender.' : 'Check this.'])), ...(r.file === undefined ? {} : { files: fileProblemWords(r.file.problem, 'A file') }) })
  }
  if (sender.waiting !== null && sender.reply === null) {
    const w = sender.waiting.args
    return <SendAgain sender={sender} onAnswer={(r) => { answer(r, typeof w['amount_kobo'] === 'number' ? w['amount_kobo'] : 0, typeof w['new_lender_name'] === 'string' ? w['new_lender_name'] : 'the lender', typeof w['received_on'] === 'string' ? w['received_on'] : v.date) }} words={<p>Loan {typeof sender.waiting.args['amount_kobo'] === 'number' ? money(sender.waiting.args['amount_kobo']) : ''}</p>} />
  }
  return (
    <form className="form" noValidate onSubmit={submit}>
      {lockedMonth !== null && <LockedPanel month={lockedMonth} what={editing === null ? 'new' : 'loan'} />}
      {hasRepayments
        ? <p>Lender: {editing.lender}. <span className="field-help">{lenderLocked}</span></p>
        : <SearchPayee label="Lender" value={v.lender} change={(lender) => { set({ lender }) }} names={lenders.map((l) => l.name)} error={errors['lender']} help="Pick a lender, or type a new name." />}
      <FormRow>
        <DateInput label="Date received" value={v.date} max={today()} change={(date) => { set({ date }) }} error={errors['received_on']} />
        <MoneyInput label="Amount borrowed (₦)" value={v.amount} change={(amount) => { set({ amount }) }} error={errors['amount_kobo']} />
      </FormRow>
      <p className="field-help">If the lender kept a fee, type the full amount borrowed and record the fee as an expense, Bank charges, the same day.</p>
      <Pills label="How was it received?" options={methodOptions} value={v.method} change={(method) => { set({ method }) }} error={errors['method']} />
      <AreaInput label="Interest and terms" value={v.terms} change={(terms) => { set({ terms }) }} error={errors['terms_note']} />
      {editing === null && <ReceiptPicker receipts={receipts} label="Agreement files" />}
      {errors['files'] !== undefined && <span className="field-error">{errors['files']}</span>}
      {editing !== null && <Reason label="Why are you changing it? (needed)" value={v.reason} change={(reason) => { set({ reason }) }} error={errors['reason']} />}
      <ReplyPanel sender={sender} context={{ locked: editing === null ? 'new' : 'loan' }} />
      <div className="actions">
        <button data-bottom-cta type="submit" className="button" disabled={sender.busy || stale || hold || lockedMonth !== null || block !== undefined}>{editing === null ? 'Save loan' : 'Save changes'}</button>
        {hold && !stale && <span className="field-help">Wait for the change above to finish, or reload the page. What you typed is kept.</span>}
        {stale && <span className="field-help">Reload the page to see the change, then edit again.</span>}
        {block !== undefined && <span className="field-help">{block}</span>}
      </div>
    </form>
  )
}

const useLenders = (): Readonly<{ lenders: readonly Readonly<{ id: string; name: string }>[]; staff: readonly string[]; ready: boolean }> => {
  const settings = useSettings()
  const payees = settings.data?.payees ?? []
  return { lenders: payees.filter((p) => p.active && p.kind !== 'staff').map((p) => ({ id: p.id, name: p.name })), staff: payees.filter((p) => p.kind === 'staff').map((p) => p.name), ready: settings.data !== undefined }
}

export const NewLoan = (): ReactElement => {
  const { lenders, staff, ready } = useLenders()
  return <RecordsPage title="Record a loan" back={{ to: '/records/loans', words: 'Loans' }}><section className="work-panel panel-form">{ready ? <LoanForm editing={null} lenders={lenders} staffNames={staff} firstRepayment={null} /> : <p role="status" className="muted">Loading…</p>}</section></RecordsPage>
}

const LoanBody = ({ l }: Readonly<{ l: LoanDetail }>): ReactElement => {
  const locked = useLocked()
  const { lenders, staff } = useLenders()
  const sender = useSender('loan-change', l.id)
  const base = useBase(l.version)
  const names = useNames()
  const [editing, setEditing] = useState(false)
  const [reason, setReason] = useState('')
  const [reasonErr, setReasonErr] = useState<string | undefined>(undefined)
  const [key, setKey] = useState(() => crypto.randomUUID())
  const receipts = useReceipts(key, 3 - l.files.length)
  const lockedMonth = locked(l.received_on)
  const live = l.repayments.filter((r) => !r.voided)
  const blocked = l.voided || lockedMonth !== null || base.stale || (sender.waiting !== null && sender.reply === null)
  const block = saveBlocked(receipts)
  return (
    <>
      {l.voided && <div className="panel panel-cancelled" role="status"><VoidedBadge /> {l.void_reason}</div>}
      {lockedMonth !== null && <><LockedPanel month={lockedMonth} what="loan" /><p className="muted">Repayments dated in an open month can still be recorded.</p></>}
      <ReplyPanel sender={sender} context={{ locked: 'loan', voidLoan: true }} />
      {sender.reply?.result !== 'stale' && <StaleNotice stale={base.stale} last={l.last} />}
      {sender.waiting !== null && sender.reply === null && <SendAgain sender={sender} onAnswer={base.answer} words={<p>A change to this loan</p>} />}
      <div className="tiles loan-tiles panel-form">
        <div className="tile"><span className="tile-label">Received</span><span className="tile-count">{money(l.amount_kobo)}</span></div>
        <div className="tile"><span className="tile-label">Principal repaid</span><span className="tile-count">{money(l.principal_repaid_kobo)}</span></div>
        <div className="tile"><span className="tile-label">Interest paid</span><span className="tile-count">{money(l.interest_paid_kobo)}</span></div>
        <div className="tile tile-waiting"><span className="tile-label">Still owed</span><span className="tile-count">{money(l.owed_kobo)}</span></div>
      </div>
      <section className="work-panel panel-form" aria-labelledby="loan-details">
        <div className="panel-head">
          <h2 id="loan-details">Details</h2>
          <button type="button" className="button button-secondary" aria-expanded={editing} disabled={blocked} onClick={() => { setEditing(!editing) }}>Edit loan</button>
        </div>
        <dl className="facts">
          <dt>Status</dt><dd><LoanBadge status={l.status} /></dd>
          <dt>Lender</dt><dd>{l.lender}</dd>
          <dt>Date received</dt><dd>{shortDate(l.received_on)}</dd>
          <dt>Method</dt><dd>{methodWords[l.method]}</dd>
          <dt>Interest and terms</dt><dd>{l.terms_note ?? 'None'}</dd>
        </dl>
        {editing && !l.voided && lockedMonth === null && <div className="panel-section"><h3>Edit loan</h3><LoanForm editing={l} lenders={lenders} staffNames={staff} firstRepayment={live[0]?.paid_on ?? null} hold={blocked} onDone={() => { base.expect(); setEditing(false) }} /></div>}
      </section>
      <section className="work-panel panel-form" aria-labelledby="loan-repayments">
        <div className="panel-head">
          <h2 id="loan-repayments">Repayments</h2>
          {l.voided ? <span className="actions"><span className="field-help">{loanVoidedWords}</span><button type="button" className="button" disabled>+ Record a repayment</button></span>
            : <Link className="button" to={`/records/entries/new?kind=loan_repayment&loan=${l.id}`}>+ Record a repayment</Link>}
        </div>
        {l.repayments.length === 0 ? <p className="muted">No repayments yet.</p> : (
          <table className="table table-cards">
            <thead><tr><th>What</th><th>Date</th><th className="amount">Paid</th><th className="amount">Interest part</th><th className="amount">Still owed after</th></tr></thead>
            <tbody>{l.repayments.map((r) => (
              <tr key={r.id} className={r.voided ? 'row-muted' : undefined}>
                <td><Link className="name" to={`/records/entries/${r.id}`}>{what(r)}</Link>{r.voided && <> <VoidedBadge /></>}<CardLine phone={[shortDate(r.paid_on), `Interest ${money(r.interest_kobo ?? 0)}`, `Owed after ${money(r.owed_after_kobo)}`]} /></td>
                <td className="card-hide">{shortDate(r.paid_on)}</td>
                <td className="amount"><Amount kobo={r.amount_kobo} voided={r.voided} /></td>
                <td className="amount card-hide">{money(r.interest_kobo ?? 0)}</td>
                <td className="amount card-hide">{money(r.owed_after_kobo)}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </section>
      <section className="work-panel panel-form">
        <h2>Agreement files</h2>
        <SavedFiles files={l.files} blocked={blocked} busy={sender.busy} onRemove={(f, why) => { void sender.send('br_remove_file', base.key, { file_id: f.id, expected_version: base.version, reason: why }).then(base.answer) }} />
        <ReceiptPicker receipts={receipts} disabled={blocked} label="Add files" help="Up to 3 in all, PDF, JPG or PNG, 10 MB each." />
        {receipts.items.length > 0 && <div className="actions"><button type="button" className="button" data-bottom-cta disabled={sender.busy || blocked || block !== undefined || receipts.paths.length === 0} onClick={() => { void sender.send('br_add_files', key, { entry_id: null, loan_id: l.id, expected_version: base.version, paths: receipts.paths }).then((r) => { base.answer(r); if (r?.result === 'done') receipts.reset(); setKey(crypto.randomUUID()) }) }}>Add to this loan</button>{block !== undefined && <span className="field-help">{block}</span>}</div>}
      </section>
      <section className="work-panel panel-form">
        <h2>Void loan</h2>
        {live.length > 0 ? <p className="field-help">This loan has repayments, so it can't be voided. Void its repayments first, then the loan.</p> : (
          <>
            <p className="muted">A void can't be undone.</p>
            <Reason label="Why void it? (needed)" value={reason} change={setReason} error={reasonErr} />
            <Confirm action="Void loan" confirm="Yes, void it" destructive busy={sender.busy} disabled={blocked}
              check={() => { const e = reasonError(reason); setReasonErr(e); return e === undefined }}
              run={() => { void sender.send('br_void_loan', base.key, { loan_id: l.id, expected_version: base.version, reason: reason.trim() }).then(base.answer) }}>
              <p>Void the loan of {money(l.amount_kobo)} from {l.lender}?</p>
            </Confirm>
          </>
        )}
      </section>
      <HistoryList rows={historyRows(l.history, names)} />
    </>
  )
}

export const LoanPage = (): ReactElement => {
  const { id = '' } = useParams()
  const loan = useLoan(id)
  const heading = loan.data === undefined || loan.data === null ? 'Loan' : `Loan from ${loan.data.lender}`
  return <RecordsPage title={heading} back={{ to: '/records/loans', words: 'Loans' }}><Load query={loan}>{(l) => (l === null ? <p>This loan doesn't exist.</p> : <LoanBody l={l} />)}</Load></RecordsPage>
}
