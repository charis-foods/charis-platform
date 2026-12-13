import { shortDate, today } from '@charis/shared/lib/dates'
import { money, parseNaira } from '@charis/shared/lib/money'
import { Badge } from '@charis/shared/components/Badge'
import { FormRow, RowActions } from '@charis/shared/components/Layout'
import { useState, type ReactElement, type SubmitEvent } from 'react'
import { Link } from 'react-router-dom'
import { Load } from '../ui/Load'
import { DateInput, MoneyInput, SelectInput, TextInput } from '../ui/Inputs'
import { useSheet, useStaff, type Method, type Reply, type Sheet, type Staff } from './data'
import { useLocked } from './EntryForm'
import { CardLine, firstDay, HistoryList, historyRows, monthOptions, useFirstMonth, useNames, Pills, RecordsPage, ReplyPanel, RowNote, SendAgain, thisMonth } from './parts'
import { useSender } from './requests'
import { futureDate, lockedWords, methodWords, monthWords, pickDate, pickMethod, salariesSaved, salaryCount, sayWhy, tooLong, typeAmount, typeName } from './words'

const methodOptions = (['cash', 'transfer', 'pos', 'cheque'] as const).map((m) => [m, methodWords[m]] as const)
const nairaText = (kobo: number): string => (kobo / 100).toFixed(2)
type Line = Readonly<{ ticked: boolean; amount: string; note: string; second: boolean }>
type Paid = Extract<Reply, { result: 'already_paid' }>['people']

type Shared = Readonly<{ paidOn: string; setPaidOn: (d: string) => void; method: Method | ''; setMethod: (m: Method) => void; first: string }>

const SheetForm = ({ sheet, month, setMonth, paidOn, setPaidOn, method, setMethod, first }: Readonly<{ sheet: Sheet; month: string; setMonth: (m: string) => void }> & Shared): ReactElement => {
  const sender = useSender('salaries', month)
  const locked = useLocked()
  const [lines, setLines] = useState<Readonly<Record<string, Line>>>({})
  const [asking, setAsking] = useState<string | null>(null)
  const [errors, setErrors] = useState<Readonly<Record<string, string>>>({})
  const [saved, setSaved] = useState<Readonly<{ n: number; total: number }> | null>(null)
  const line = (id: string, usual: number): Line => lines[id] ?? { ticked: false, amount: nairaText(usual), note: '', second: false }
  const setLine = (id: string, usual: number, change: Partial<Line>): void => { setLines({ ...lines, [id]: { ...line(id, usual), ...change } }); setErrors({}) }
  const ticked = sheet.rows.filter((r) => line(r.staff_id, r.usual_pay_kobo).ticked)
  const total = ticked.reduce((sum, r) => sum + (parseNaira(line(r.staff_id, r.usual_pay_kobo).amount) ?? 0), 0)
  const lockedMonth = locked(firstDay(month)) ?? (paidOn === '' ? null : locked(paidOn))
  const tick = (r: Sheet['rows'][number], on: boolean): void => {
    if (on && r.paid.length > 0 && !line(r.staff_id, r.usual_pay_kobo).second) { setAsking(r.staff_id); return }
    setLine(r.staff_id, r.usual_pay_kobo, { ticked: on, ...(on ? {} : { second: false }) })
  }
  const answer = (reply: Reply | null): void => {
    if (reply === null) return
    if (reply.result === 'done' || reply.result === 'already_recorded') {
      setSaved({ n: reply.entry_ids?.length ?? ticked.length, total: reply.result === 'done' ? reply.total_kobo ?? total : total })
      setLines({})
      return
    }
    if (reply.result === 'already_paid') setAsking(reply.people[0]?.staff_id ?? null)
    if (reply.result === 'invalid') {
      const found: Record<string, string> = {}
      for (const f of reply.fields) found[f] = f === 'paid_on' ? (paidOn > today() ? futureDate : pickDate) : f === 'method' ? pickMethod : f === 'salary_month' ? 'Pick this month or an earlier one.' : 'Check this.'
      for (const id of reply.lines ?? []) if (id !== null) found[`line:${id}`] = typeAmount
      setErrors(found)
    }
  }
  const submit = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault()
    const found: Record<string, string> = {}
    if (paidOn === '') found['paid_on'] = pickDate
    else if (paidOn > today()) found['paid_on'] = futureDate
    if (method === '') found['method'] = pickMethod
    for (const r of ticked) {
      const l = line(r.staff_id, r.usual_pay_kobo)
      const amount = parseNaira(l.amount)
      if (amount === null || amount === 0) found[`line:${r.staff_id}`] = typeAmount
      if (l.note.trim().length > 500) found[`note:${r.staff_id}`] = tooLong(500)
    }
    if (ticked.length === 0) found['lines'] = 'Tick who was paid.'
    setErrors(found)
    if (Object.keys(found).length > 0 || lockedMonth !== null) return
    setSaved(null)
    void sender.send('br_record_salaries', crypto.randomUUID(), {
      salary_month: firstDay(month), paid_on: paidOn, method,
      lines: ticked.map((r) => { const l = line(r.staff_id, r.usual_pay_kobo); return { staff_id: r.staff_id, amount_kobo: parseNaira(l.amount), note: l.note.trim() === '' ? null : l.note.trim(), confirm_second: l.second } }),
    }).then(answer)
  }
  if (sender.waiting !== null && sender.reply === null) return <SendAgain sender={sender} onAnswer={answer} words={<p>Salaries for {monthWords(month)}</p>} />
  const people: Paid = sender.reply?.result === 'already_paid' ? sender.reply.people : []
  const asked = sheet.rows.find((r) => r.staff_id === asking)
  return (
    <form className="form salary-form" noValidate onSubmit={submit}>
      {saved !== null && <div className="panel panel-success" role="status">{salariesSaved(saved.n, saved.total)} <Link to={`/records/entries?kind=salary&salary_month=${month}`}>See them in Entries</Link></div>}
      <FormRow>
        <SelectInput label="Salary month" size="s" value={month} options={monthOptions(first)} change={(m) => { setMonth(m); setLines({}); setSaved(null) }} />
        <DateInput label="Date paid" value={paidOn} max={today()} change={(d) => { setPaidOn(d); setErrors({}) }} error={errors['paid_on']} />
      </FormRow>
      {lockedMonth !== null && <div className="panel panel-waiting" role="status">{lockedWords(lockedMonth, 'salary')} <Link to="/records/months">Go to Months</Link></div>}
      <Pills label="How was it paid?" options={methodOptions} value={method} change={(m) => { setMethod(m); setErrors({}) }} error={errors['method']} />
      {sheet.rows.length === 0 ? <p className="muted">Nobody is on the pay list for {monthWords(month)}. Add people below.</p> : (
        <table className="table table-compact salary-sheet">
          <thead><tr><th>Who was paid</th><th className="amount">Usual pay</th><th>This month</th></tr></thead>
          {sheet.rows.map((r) => {
            const l = line(r.staff_id, r.usual_pay_kobo)
            const already = r.paid.map((p) => `Already paid ${money(p.amount_kobo)} on ${shortDate(p.paid_on)}`)
            return (
              <tbody key={r.staff_id}>
                <tr className={l.ticked ? 'row-editing' : undefined}>
                  <td><label className="check"><input type="checkbox" checked={l.ticked} onChange={(event) => { tick(r, event.target.checked) }} /><span><strong>{r.name}</strong>{r.role_title === null ? '' : `, ${r.role_title}`}</span></label><CardLine phone={[`Usual pay ${money(r.usual_pay_kobo)}`, ...already]} /></td>
                  <td className="amount card-hide">{money(r.usual_pay_kobo)}</td>
                  <td className="card-hide">{already.length === 0 ? <span className="muted">Not yet</span> : already.map((words, n) => <span key={`${words}-${String(n)}`} className="already">{words}</span>)}</td>
                </tr>
                {asking === r.staff_id && (
                  <RowNote span={3}>
                    <div className="confirm" role="group" aria-label="Record another salary">
                      <p>{r.name} already has a salary for {monthWords(month)} ({r.paid.map((p) => `${money(p.amount_kobo)} on ${shortDate(p.paid_on)}`).join(', ')}). Record another?</p>
                      <div className="actions">
                        <button type="button" className="button" onClick={() => { setLine(r.staff_id, r.usual_pay_kobo, { ticked: true, second: true }); setAsking(null) }}>Yes, record another</button>
                        <button type="button" className="button-link" onClick={() => { setLine(r.staff_id, r.usual_pay_kobo, { ticked: false, second: false }); setAsking(null) }}>No, untick</button>
                      </div>
                    </div>
                  </RowNote>
                )}
                {l.ticked && (
                  <tr className="row-editing">
                    <td colSpan={3}>
                      <FormRow>
                        <MoneyInput label={`Amount paid to ${r.name} (₦)`} value={l.amount} change={(amount) => { setLine(r.staff_id, r.usual_pay_kobo, { amount }) }} error={errors[`line:${r.staff_id}`]} />
                        <TextInput label="Note" size="m" value={l.note} change={(note) => { setLine(r.staff_id, r.usual_pay_kobo, { note }) }} error={errors[`note:${r.staff_id}`]} />
                      </FormRow>
                    </td>
                  </tr>
                )}
              </tbody>
            )
          })}
        </table>
      )}
      {people.length > 0 && asked === undefined && <div className="panel panel-waiting" role="status">{people.map((p) => p.name).join(', ')} already paid for {monthWords(month)}.</div>}
      <ReplyPanel sender={sender} context={{ locked: 'salary' }} />
      <dl className="totals"><div><dt>Ticked</dt><dd>{salaryCount(ticked.length)}</dd></div><div><dt>Total</dt><dd>{money(total)}</dd></div></dl>
      {errors['lines'] !== undefined && <span className="field-error">{errors['lines']}</span>}
      <div className="actions">
        <button data-bottom-cta type="submit" className="button" disabled={sender.busy || ticked.length === 0 || lockedMonth !== null}>Save {salaryCount(ticked.length)}</button>
        {ticked.length === 0 && <span className="field-help">Tick who was paid</span>}
      </div>
    </form>
  )
}

const StaffForm = ({ person, done }: Readonly<{ person: Staff | null; done: () => void }>): ReactElement => {
  const sender = useSender('staff', person?.id ?? 'new')
  const [name, setName] = useState(person?.name ?? '')
  const [role, setRole] = useState(person?.role_title ?? '')
  const [pay, setPay] = useState(person === null ? '' : nairaText(person.usual_pay_kobo))
  const [started, setStarted] = useState(person?.started_on.slice(0, 7) ?? thisMonth())
  const [left, setLeft] = useState(person?.left_on?.slice(0, 7) ?? '')
  const [why, setWhy] = useState('')
  const [errors, setErrors] = useState<Readonly<Record<string, string>>>({})
  const [version] = useState(person?.version ?? null)
  const payChanged = person !== null && parseNaira(pay) !== person.usual_pay_kobo
  const months = [...monthOptions('2000-01')].reverse()
  const submit = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault()
    const found: Record<string, string> = {}
    if (name.trim() === '') found['name'] = typeName
    else if (name.trim().length > 120) found['name'] = tooLong(120)
    if (role.trim().length > 80) found['role_title'] = tooLong(80)
    const kobo = parseNaira(pay)
    if (kobo === null || kobo === 0) found['usual_pay_kobo'] = typeAmount
    if (left !== '' && left < started) found['left_on'] = 'The left month can\'t be before the started month.'
    if (payChanged && why.trim() === '') found['reason'] = sayWhy
    setErrors(found)
    if (Object.keys(found).length > 0) return
    void sender.send('br_save_staff', crypto.randomUUID(), {
      staff_id: person?.id ?? null, name: name.trim(), role_title: role.trim() === '' ? null : role.trim(), usual_pay_kobo: kobo, started_on: firstDay(started),
      left_on: left === '' ? null : firstDay(left), expected_version: version, reason: payChanged ? why.trim() : null,
    }).then((r) => {
      if (r?.result === 'done') done()
      if (r?.result === 'invalid') setErrors(Object.fromEntries(r.fields.map((f) => [f, f === 'started_on' || f === 'left_on' ? (r.name !== undefined && r.month !== undefined && r.month !== null ? `${r.name} has a salary for ${monthWords(r.month)}. Keep that month inside their dates.` : 'The left month can\'t be before the started month.') : f === 'name' ? typeName : 'Check this.'])))
      if (r?.result === 'duplicate') setErrors({ name: `${name.trim()} is already a payee. Rename that payee first, or pick a different name.` })
    })
  }
  if (sender.waiting !== null && sender.reply === null) {
    const pendingName = sender.waiting.args['name']
    return <SendAgain sender={sender} onAnswer={(r) => { if (r?.result === 'done') done() }} words={<p>{typeof pendingName === 'string' ? pendingName : name}</p>} />
  }
  return (
    <form className="form" noValidate onSubmit={submit}>
      <TextInput label="Name" value={name} change={setName} error={errors['name']} />
      <FormRow>
        <TextInput label="Role" size="m" value={role} change={setRole} error={errors['role_title']} />
        <MoneyInput label="Usual monthly pay (₦)" value={pay} change={setPay} error={errors['usual_pay_kobo']} />
      </FormRow>
      <FormRow>
        <SelectInput label="Started (month)" size="s" value={started} options={months} change={setStarted} error={errors['started_on']} />
        <SelectInput label="Left (month)" size="s" value={left} options={[['', 'Still working'], ...months]} change={setLeft} error={errors['left_on']} help="Still working if they have not left." />
      </FormRow>
      {payChanged && <TextInput label="Why change the pay? (needed)" value={why} change={setWhy} error={errors['reason']} />}
      <ReplyPanel sender={sender} context={{ locked: 'entry' }} />
      <div className="actions">
        <button data-bottom-cta type="submit" className="button" disabled={sender.busy}>{person === null ? 'Add to the pay list' : 'Save'}</button>
        <button type="button" className="button-link" onClick={done}>Cancel</button>
      </div>
    </form>
  )
}

const PayList = ({ staff }: Readonly<{ staff: readonly Staff[] }>): ReactElement => {
  const names = useNames()
  const [editing, setEditing] = useState<string | null>(null)
  const [history, setHistory] = useState<string | null>(null)
  return (
    <section className="work-panel records-width" aria-labelledby="pay-list">
      <div className="panel-head">
        <h2 id="pay-list">Pay list</h2>
        <button type="button" className="button button-secondary" aria-expanded={editing === 'new'} onClick={() => { setEditing(editing === 'new' ? null : 'new') }}>+ Add a person</button>
      </div>
      {editing === 'new' && <div className="panel-section"><h3>Add a person</h3><StaffForm person={null} done={() => { setEditing(null) }} /></div>}
      {staff.length === 0 ? <p className="muted">Nobody on the pay list yet.</p> : (
        <table className="table table-compact">
          <thead><tr><th>Person</th><th>Started</th><th className="amount">Usual pay</th><th>Status</th><th className="row-actions"><span className="visually-hidden">Actions</span></th></tr></thead>
          <tbody>
            {staff.map((s) => [
              editing === s.id
                ? <tr key={s.id} className="row-editing"><td colSpan={5}><h3 className="row-title">Edit {s.name}</h3><StaffForm person={s} done={() => { setEditing(null) }} /></td></tr>
                : (
                  <tr key={s.id} className={s.left_on === null ? undefined : 'row-muted'}>
                    <td><strong>{s.name}</strong><CardLine shown={s.role_title ?? 'No role'} phone={[`Since ${monthWords(s.started_on)}`, money(s.usual_pay_kobo)]} /></td>
                    <td className="card-hide">{monthWords(s.started_on)}</td>
                    <td className="amount card-hide">{money(s.usual_pay_kobo)}</td>
                    <td>{s.left_on === null ? <Badge words="On the pay list" look="confirmed" /> : <Badge words={`Left, ${monthWords(s.left_on)}`} look="awaiting" />}</td>
                    <RowActions>
                      <button type="button" className="button-link" aria-label={`Edit ${s.name}`} onClick={() => { setEditing(s.id) }}>Edit</button>
                      <button type="button" className="button-link" aria-expanded={history === s.id} aria-label={`History for ${s.name}`} onClick={() => { setHistory(history === s.id ? null : s.id) }}>History</button>
                    </RowActions>
                  </tr>
                ),
              ...(history === s.id ? [<RowNote key={`${s.id}-history`} span={5}><HistoryList inline rows={historyRows(s.history, names)} /></RowNote>] : []),
            ])}
          </tbody>
        </table>
      )}
    </section>
  )
}

export const Salaries = (): ReactElement => {
  const [month, setMonth] = useState(thisMonth())
  const [paidOn, setPaidOn] = useState('')
  const [method, setMethod] = useState<Method | ''>('')
  const firstMoney = useFirstMonth()
  const staff = useStaff()
  const earliest = (staff.data ?? []).reduce((low, s) => (s.started_on.slice(0, 7) < low ? s.started_on.slice(0, 7) : low), firstMoney)
  const first = earliest
  const sheet = useSheet(firstDay(month))
  return (
    <RecordsPage title="Salaries">
      <section className="work-panel records-width">
        <h2>Record salaries paid</h2>
        <Load query={sheet}>{(s) => <SheetForm key={month} sheet={s} month={month} setMonth={setMonth} paidOn={paidOn} setPaidOn={setPaidOn} method={method} setMethod={setMethod} first={first} />}</Load>
      </section>
      <Load query={staff}>{(s) => <PayList staff={s} />}</Load>
    </RecordsPage>
  )
}

