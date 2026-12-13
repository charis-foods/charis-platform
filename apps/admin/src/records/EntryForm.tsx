import { shortDate, today } from '@charis/shared/lib/dates'
import { money, parseNaira } from '@charis/shared/lib/money'
import { useState, type ReactElement, type SubmitEvent } from 'react'
import { FormRow } from '@charis/shared/components/Layout'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Load } from '../ui/Load'
import { DateInput, MoneyInput, SelectInput, TextInput, Tick } from '../ui/Inputs'
import { kindSchema, useEntry, useLoans, useMonths, useSettings, type EntryDetail, type Kind, type Loan, type Method, type RecordSettings, type Reply } from './data'
import { arriveWith, FieldNote, LockedPanel, Pills, ReceiptPicker, RecordsPage, ReplyPanel, SearchPayee, SendAgain, saveBlocked, useReceipts } from './parts'
import { useSender } from './requests'
import {
  fileProblemWords, futureDate, interestAbove, kindWords, methodWords, otherNote, pickCategory, pickDate, pickMethod, savedWords, sayWhy, tooLong, typeAmount, typeInterest, what,
} from './words'

const newKinds = ['expense', 'other_income', 'loan_repayment', 'owner_in', 'owner_out'] as const
type NewKind = (typeof newKinds)[number]
const isNewKind = (k: string): k is NewKind => newKinds.some((n) => n === k)
const methodOptions = (['cash', 'transfer', 'pos', 'cheque'] as const).map((m) => [m, methodWords[m]] as const)

type Values = Readonly<{ kind: Kind | ''; date: string; amount: string; category: string; payee: string; method: Method | ''; reference: string; note: string; loan: string; interest: string; reason: string }>

const nairaText = (kobo: number): string => (kobo / 100).toFixed(2)

const categoryOptions = (settings: RecordSettings, kind: Kind | '', keep: string | null): readonly (readonly [string, string])[] => {
  const wanted = kind === 'other_income' ? ['income'] : ['expense', 'machinery']
  return [['', 'Pick a category'] as const, ...settings.groups.filter((g) => wanted.includes(g.kind)).flatMap((g) =>
    g.categories.filter((c) => (c.active && c.system !== 'salaries') || c.id === keep).map((c) => [c.id, `${g.name} › ${c.name}${c.active ? '' : ' (switched off)'}`] as const))]
}
const isOther = (settings: RecordSettings, id: string): boolean => settings.groups.some((g) => g.categories.some((c) => c.id === id && c.system === 'other'))

type Lock = (date: string) => string | null

const check = (v: Values, settings: RecordSettings, editing: EntryDetail | null): Readonly<Record<string, string>> => {
  const found: Record<string, string> = {}
  const amount = parseNaira(v.amount)
  if (v.date === '') found['paid_on'] = pickDate
  else if (v.date > today()) found['paid_on'] = futureDate
  if (amount === null || amount === 0) found['amount_kobo'] = typeAmount
  if (v.method === '') found['method'] = pickMethod
  if ((v.kind === 'expense' || v.kind === 'other_income') && v.category === '') found['category_id'] = pickCategory
  if ((v.kind === 'expense' || v.kind === 'other_income') && v.category !== '' && isOther(settings, v.category) && v.note.trim() === '') found['note'] = otherNote
  if (v.kind === 'loan_repayment') {
    const interest = parseNaira(v.interest)
    if (editing === null && v.loan === '') found['loan_id'] = 'Pick the loan.'
    if (v.interest.trim() === '' || interest === null) found['interest_kobo'] = typeInterest
    else if (amount !== null && interest > amount) found['interest_kobo'] = interestAbove
  }
  if (v.reference.trim().length > 60) found['reference'] = tooLong(60)
  if (v.note.trim().length > 500) found['note'] = tooLong(500)
  if (v.payee.trim().length > 120) found['payee'] = tooLong(120)
  if (editing !== null && v.reason.trim() === '') found['reason'] = sayWhy
  else if (v.reason.trim().length > 500) found['reason'] = tooLong(500)
  return found
}

const serverWords = (field: string, v: Values, loan: Loan | undefined): string => {
  switch (field) {
    case 'paid_on': return loan !== undefined && v.date !== '' && v.date < loan.received_on ? `The repayment can't be dated before the loan was received (${shortDate(loan.received_on)}).` : v.date > today() ? futureDate : pickDate
    case 'amount_kobo': return typeAmount
    case 'method': return pickMethod
    case 'category_id': return pickCategory
    case 'note': return v.note.trim() === '' ? otherNote : tooLong(500)
    case 'reference': return tooLong(60)
    case 'interest_kobo': return v.interest.trim() === '' ? typeInterest : interestAbove
    case 'payee': return 'Pick a payee or type a new name.'
    case 'loan_id': return 'Pick the loan.'
    case 'reason': return sayWhy
    default: return 'Check this.'
  }
}

const Form = ({ settings, loans, locked, editing, start }: Readonly<{ settings: RecordSettings; loans: readonly Loan[]; locked: Lock; editing: EntryDetail | null; start: Values }>): ReactElement => {
  const navigate = useNavigate()
  const sender = useSender(editing === null ? 'entry-new' : 'entry-edit', editing?.id ?? 'new')
  const [v, setV] = useState<Values>(start)
  const [key, setKey] = useState(() => sender.waiting?.key ?? crypto.randomUUID())
  const receipts = useReceipts(key)
  const [errors, setErrors] = useState<Readonly<Record<string, string>>>({})
  const [different, setDifferent] = useState(false)
  const [matches, setMatches] = useState<Extract<Reply, { result: 'possible_duplicate' }>['matches']>([])
  const [version] = useState(editing?.version ?? null)
  const [stale, setStale] = useState(false)
  const set = (change: Partial<Values>): void => {
    setV({ ...v, ...change })
    setErrors({})
    if (['date', 'amount', 'payee', 'reference', 'kind'].some((k) => k in change)) { setMatches([]); setDifferent(false) }
  }
  const kind = v.kind
  const payees = settings.payees.filter((p) => p.active).map((p) => p.name)
  const loan = loans.find((l) => l.id === (editing?.loan_id ?? v.loan))
  const lockedMonth = v.date === '' ? null : locked(v.date)
  const oldMonth = editing === null ? null : locked(editing.paid_on)
  const blocked = saveBlocked(receipts)
  const showsCategory = kind === 'expense' || kind === 'other_income'
  const showsPayee = showsCategory

  const build = (): Readonly<Record<string, unknown>> => {
    const typed = v.payee.trim()
    const found = settings.payees.find((p) => p.name.toLowerCase() === typed.toLowerCase())
    const payee = showsPayee ? (typed === '' ? { payee_id: null, new_payee_name: null } : found === undefined ? { payee_id: null, new_payee_name: typed } : { payee_id: found.id, new_payee_name: null }) : { payee_id: null, new_payee_name: null }
    const common = {
      paid_on: v.date, amount_kobo: parseNaira(v.amount), category_id: showsCategory ? v.category : null, ...payee, method: v.method,
      reference: kind === 'salary' ? null : v.reference.trim() === '' ? null : v.reference.trim(), note: v.note.trim() === '' ? null : v.note.trim(),
      interest_kobo: kind === 'loan_repayment' ? parseNaira(v.interest) : null,
    }
    if (editing !== null) return { entry_id: editing.id, expected_version: version, ...common, reason: v.reason.trim() }
    return { kind, ...common, loan_id: kind === 'loan_repayment' ? v.loan : null, file_paths: receipts.paths.length === 0 ? null : receipts.paths, confirm_duplicate: different }
  }

  const answer = (reply: Reply | null, sent: Readonly<Record<string, unknown>> | null = null): void => {
    if (reply === null) return
    setKey(crypto.randomUUID())
    if (reply.result === 'done' || reply.result === 'already_recorded') {
      const id = editing?.id ?? reply.record_id ?? null
      const amount = typeof sent?.['amount_kobo'] === 'number' ? sent['amount_kobo'] : parseNaira(v.amount) ?? 0
      const notice = reply.result === 'already_recorded'
        ? arriveWith('waiting', 'This was already saved. Nothing new was added.')
        : arriveWith('success', savedWords(amount, v.note.trim() !== '' ? v.note.trim() : kindWords[kind === '' ? 'expense' : kind], v.date === '' && typeof sent?.['paid_on'] === 'string' ? sent['paid_on'] : v.date))
      setV(start)
      receipts.reset()
      if (id !== null) void navigate(`/records/entries/${id}`, { replace: editing === null, state: notice })
      return
    }
    if (reply.result === 'stale') setStale(true)
    if (reply.result === 'possible_duplicate') setMatches(reply.matches)
    if (reply.result === 'invalid') {
      setErrors(Object.fromEntries(reply.fields.map((f) => [f, serverWords(f, v, loan)])))
      if (reply.file !== undefined) setErrors((e) => ({ ...e, files: fileProblemWords(reply.file?.problem ?? '', 'A receipt') }))
    }
  }

  const submit = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (stale) return
    const found = { ...(v.kind === '' ? { kind: 'Pick what it is.' } : {}), ...check(v, settings, editing) }
    setErrors(found)
    if (Object.keys(found).length > 0 || lockedMonth !== null || (oldMonth !== null) || blocked !== undefined) return
    void sender.send(editing === null ? 'br_record_entry' : 'br_edit_entry', key, build()).then(answer)
  }

  if (sender.waiting !== null && sender.reply === null) {
    const w = sender.waiting.args
    const pending = sender.waiting.args
    return <SendAgain sender={sender} onAnswer={(r) => { answer(r, pending) }} words={<p>{typeof w['amount_kobo'] === 'number' ? money(w['amount_kobo']) : ''} {typeof w['paid_on'] === 'string' ? `on ${shortDate(w['paid_on'])}` : ''}</p>} />
  }

  const loanOptions = [['', 'Pick the loan'] as const, ...loans.filter((l) => !l.voided).map((l) => [l.id, `${l.lender}, ${shortDate(l.received_on)} (still owed ${money(l.owed_kobo)})`] as const)]
  const was = (words: string | null): string | undefined => (editing === null || words === null ? undefined : `Was ${words}`)
  return (
    <form className="form" noValidate onSubmit={submit}>
      {editing === null
        ? <Pills label="What is it?" options={newKinds.map((k) => [k, kindWords[k]] as const)} value={kind !== '' && isNewKind(kind) ? kind : ''} change={(k) => { set({ kind: k }) }} error={errors['kind']} />
        : <p><strong>What kind it is can't change: {kindWords[editing.kind]}.</strong> To change it, void this entry and record it again.</p>}
      {editing === null && <p className="muted">Salaries are recorded on <Link to="/records/salaries">Salaries</Link>, and new loans on <Link to="/records/loans/new">Loans</Link>.</p>}
      {oldMonth !== null && <LockedPanel month={oldMonth} what="entry" />}
      <FormRow>
        <DateInput label="Date paid" value={v.date} max={today()} change={(date) => { set({ date }) }} error={errors['paid_on']} help={was(editing === null ? null : shortDate(editing.paid_on))} />
        <MoneyInput label="Amount (₦)" value={v.amount} change={(amount) => { set({ amount }) }} error={errors['amount_kobo']} help={was(editing === null ? null : money(editing.amount_kobo))} />
      </FormRow>
      {lockedMonth !== null && oldMonth === null && <LockedPanel month={lockedMonth} what={editing === null ? 'new' : 'entry'} />}
      {kind === 'loan_repayment' && (editing === null
        ? <SelectInput label="Loan" size="l" value={v.loan} options={loanOptions} change={(l) => { set({ loan: l }) }} error={errors['loan_id']} />
        : <p>Loan: {loan === undefined ? 'This loan' : `${loan.lender}, ${shortDate(loan.received_on)}`}. To change the loan, void this and record it again.</p>)}
      {kind === 'loan_repayment' && <MoneyInput label="Interest part (₦, needed)" value={v.interest} change={(interest) => { set({ interest }) }} error={errors['interest_kobo']} help={was(editing === null ? null : money(editing.interest_kobo ?? 0))} />}
      {kind === 'salary' && editing !== null && <p>{editing.payee ?? 'This person'}, {what({ kind: 'salary', note: null, salary_month: editing.salary_month })}, People › Salaries and wages. To change the person or month, void this and record it again.</p>}
      {showsCategory && <SelectInput label="Category" size="l" value={v.category} options={categoryOptions(settings, kind, editing?.category_id ?? null)} change={(category) => { set({ category }) }} error={errors['category_id']} help={was(editing === null ? null : `${editing.group ?? ''} › ${editing.category ?? ''}`)} />}
      {showsPayee && <SearchPayee label={kind === 'other_income' ? 'Received from' : 'Paid to'} value={v.payee} change={(payee) => { set({ payee }) }} names={payees} error={errors['payee']} help={editing === null ? 'Pick a name, or type a new one. A new name is added with the entry.' : `Pick a name, or type a new one. Was ${editing.payee ?? 'None'}`} />}
      {(kind === 'owner_in' || kind === 'owner_out') && <FieldNote>Owner money has no category. It shows in the cash view only.</FieldNote>}
      <Pills label="How was it paid?" options={methodOptions} value={v.method} change={(method) => { set({ method }) }} error={errors['method']} help={was(editing === null ? null : methodWords[editing.method])} />
      {kind !== 'salary' && <TextInput label="Reference" size="s" value={v.reference} change={(reference) => { set({ reference }) }} error={errors['reference']} help={was(editing === null ? null : editing.reference ?? 'None')} />}
      <TextInput label={showsCategory && isOther(settings, v.category) ? 'Note (needed for Other)' : 'Note'} value={v.note} change={(note) => { set({ note }) }} error={errors['note']} help={was(editing === null ? null : editing.note ?? 'None')} />
      {editing === null && <ReceiptPicker receipts={receipts} />}
      {errors['files'] !== undefined && <span className="field-error">{errors['files']}</span>}
      {matches.length > 0 && (
        <div className="panel panel-waiting" role="status">
          <p>This looks like a payment already recorded:</p>
          <ul>{matches.map((m) => <li key={m.id}><Link to={`/records/entries/${m.id}`} target="_blank" rel="noreferrer">{shortDate(m.paid_on)}, {money(m.amount_kobo)}{m.payee === null ? '' : `, ${m.payee}`}</Link>, recorded by {m.by}</li>)}</ul>
          <Tick checked={different} change={setDifferent}>This is a different payment</Tick>
        </div>
      )}
      {editing !== null && <TextInput label="Why are you changing it? (needed)" value={v.reason} change={(reason) => { set({ reason }) }} error={errors['reason']} />}
      <ReplyPanel sender={sender} context={{ locked: editing === null ? 'new' : 'entry' }} />
      <div className="actions">
        <button type="submit" className="button" data-bottom-cta disabled={sender.busy || stale || lockedMonth !== null || oldMonth !== null || blocked !== undefined || (matches.length > 0 && !different)}>{editing === null ? 'Save entry' : 'Save changes'}</button>
        {stale && <span className="field-help">Reload the page to see the change, then edit again.</span>}
        {blocked !== undefined && <span className="field-help">{blocked}</span>}
        <Link className="button-link" to={editing === null ? '/records/entries' : `/records/entries/${editing.id}`}>Cancel</Link>
      </div>
    </form>
  )
}

const empty: Values = { kind: '', date: '', amount: '', category: '', payee: '', method: '', reference: '', note: '', loan: '', interest: '', reason: '' }

export const useLocked = (): Lock => {
  const months = useMonths()
  return (date: string): string | null => {
    const row = months.data?.rows.find((r) => r.month === date.slice(0, 7))
    return row?.status === 'locked' ? row.month : null
  }
}

export const NewEntry = (): ReactElement => {
  const [params] = useSearchParams()
  const settings = useSettings()
  const loans = useLoans()
  const locked = useLocked()
  const asked = kindSchema.safeParse(params.get('kind'))
  const kind: Kind | '' = asked.success && isNewKind(asked.data) ? asked.data : ''
  return (
    <RecordsPage title="Record an entry" back={{ to: '/records/entries', words: 'Entries' }}>
      <section className="work-panel panel-form">
        <Load query={settings}>{(s) => <Load query={loans}>{(l) => {
          const wanted = params.get('loan') ?? ''
          const loan = l.rows.find((x) => x.id === wanted && !x.voided)
          return <Form settings={s} loans={l.rows} locked={locked} editing={null} start={{ ...empty, kind: loan === undefined ? kind : 'loan_repayment', loan: loan?.id ?? '' }} />
        }}</Load>}</Load>
      </section>
    </RecordsPage>
  )
}

export const EditEntry = (): ReactElement => {
  const { id = '' } = useParams()
  const entry = useEntry(id)
  const settings = useSettings()
  const loans = useLoans()
  const locked = useLocked()
  return (
    <RecordsPage title="Edit an entry" back={{ to: `/records/entries/${id}`, words: 'Back to the entry' }}>
      <section className="work-panel panel-form">
        <Load query={entry}>{(e) => e === null ? <p>This entry doesn't exist.</p> : e.kind === 'loan_received'
          ? <p>Change this on the loan. <Link to={`/records/loans/${e.loan_id ?? ''}`}>Open the loan</Link></p>
          : e.voided ? <p>Voided. Record it again to change it or add a receipt.</p>
            : <Load query={settings}>{(s) => <Load query={loans}>{(l) => (
              <Form settings={s} loans={l.rows} locked={locked} editing={e} start={{
                kind: e.kind, date: e.paid_on, amount: nairaText(e.amount_kobo), category: e.category_id ?? '', payee: e.payee ?? '', method: e.method, reference: e.reference ?? '',
                note: e.note ?? '', loan: e.loan_id ?? '', interest: e.interest_kobo === null ? '' : nairaText(e.interest_kobo), reason: '',
              }} />
            )}</Load>}</Load>}
        </Load>
      </section>
    </RecordsPage>
  )
}

