import { Confirm } from '@charis/shared/components/Confirm'
import { FormRow, RowActions } from '@charis/shared/components/Layout'
import type { Acted } from '@charis/shared/lib/call'
import { shortDate, today } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import { useState, type ReactElement } from 'react'
import type { Order } from '../data'
import { kobo, needed } from '../ui/check'
import { AreaInput, DateInput, MoneyInput, TextInput, Tick } from '../ui/Inputs'
import { Work } from '../ui/Page'
import type { Action } from '../ui/useAction'
import { useAction } from '../ui/useAction'
import { orderActs, type Acknowledged, type Credit } from './acts'
import { net } from './parts'

type Row = Readonly<{ key: number; ref: string; date: string; whole: string; amount: string; payer: string; line: string }>
const blank = (key: number): Row => ({ key, ref: '', date: '', whole: '', amount: '', payer: '', line: '' })

const toCredit = (row: Row): Credit | null => {
  const [whole, amount] = [kobo(row.whole), kobo(row.amount)]
  return whole === null || amount === null ? null : { bank_txn_ref: row.ref.trim(), credit_date: row.date, bank_amount_kobo: whole, amount_kobo: amount, payer: row.payer, statement_line: row.line }
}

const check = (rows: readonly Row[], manual: boolean, manualReason: string, checked: boolean): Readonly<Record<string, string>> => {
  const errors: Record<string, string> = {}
  rows.forEach((row, n) => {
    const at = (field: string): string => `credits.${String(n)}.${field}`
    const byHand = manual && row.ref.trim() === ''
    if (!byHand && !/[A-Za-z0-9]/.test(row.ref)) errors[at('bank_txn_ref')] = 'required'
    if (row.date === '' || row.date > today()) errors[at('credit_date')] = 'required'
    if (kobo(row.whole) === null) errors[at('bank_amount_kobo')] = 'required'
    if (kobo(row.amount) === null || (kobo(row.amount) ?? 0) > (kobo(row.whole) ?? Infinity)) errors[at('amount_kobo')] = 'required'
    if (byHand) {
      if (row.payer.trim() === '') errors[at('payer')] = 'required'
      if (row.line.trim() === '') errors[at('statement_line')] = 'required'
      if (manualReason.trim() === '') errors['manual_reason'] = 'required'
    }
  })
  if (!checked) errors['bank_checked'] = 'required'
  return errors
}

type CreditProps = Readonly<{ rows: readonly Row[]; change: (rows: readonly Row[]) => void; manual: boolean; errors: Readonly<Record<string, string>>; disabled: boolean; single?: boolean }>

const Credits = ({ rows, change, manual, errors, disabled, single = false }: CreditProps): ReactElement => {
  const set = (key: number, changes: Partial<Row>): void => { change(rows.map((row) => (row.key === key ? { ...row, ...changes } : row))) }
  const bad = (n: number, field: string, words: string): string | undefined => (errors[`credits.${String(n)}.${field}`] === undefined && !(n === 0 && errors[field] !== undefined) ? undefined : words)
  return (
    <>
      {rows.map((row, n) => (
        <fieldset key={row.key} className="credit" data-bottom-cta disabled={disabled}>
          <legend>Bank credit {n + 1}</legend>
          <FormRow>
            <TextInput label="Bank reference" size="s" value={row.ref} change={(ref) => { set(row.key, { ref }) }} help={manual ? 'Empty if the bank gave none' : undefined} error={bad(n, 'bank_txn_ref', 'Enter the bank reference')} />
            <DateInput label="Credit date" max={today()} value={row.date} change={(date) => { set(row.key, { date }) }} error={bad(n, 'credit_date', 'Enter the date, not in the future')} />
          </FormRow>
          <FormRow>
            <MoneyInput label="Whole credit (₦)" help="Whole credit on the statement, as the bank shows it" value={row.whole} change={(whole) => { set(row.key, { whole }) }} error={bad(n, 'bank_amount_kobo', 'Enter the amount in naira')} />
            <MoneyInput label="For this invoice (₦)" help="Amount for this invoice, not more than the whole credit" value={row.amount} change={(amount) => { set(row.key, { amount }) }} error={bad(n, 'amount_kobo', 'Enter an amount, not more than the whole credit')} />
          </FormRow>
          {manual && row.ref.trim() === '' && (
            <>
              <TextInput label="Payer on the statement" value={row.payer} change={(payer) => { set(row.key, { payer }) }} error={bad(n, 'payer', 'Enter the payer')} />
              <TextInput label="Statement line, exactly as shown" size="full" value={row.line} change={(line) => { set(row.key, { line }) }} error={bad(n, 'statement_line', 'Enter the statement line')} />
            </>
          )}
          {rows.length > 1 && <button type="button" className="button-link button-link-danger" onClick={() => { change(rows.filter(({ key }) => key !== row.key)) }}>Remove credit {n + 1}</button>}
        </fieldset>
      ))}
      {!single && rows.length < 20 && <button type="button" className="button-link add-credit" disabled={disabled} onClick={() => { change([...rows, blank(Math.max(...rows.map(({ key }) => key)) + 1)]) }}>+ Add another credit</button>}
    </>
  )
}

type Ack = Readonly<{ shared: string[]; sharedReason: string; similar: string[]; similarReason: string }>
const noAck: Ack = { shared: [], sharedReason: '', similar: [], similarReason: '' }

const Acknowledge = ({ result, ack, change, disabled }: Readonly<{ result: Acted | null; ack: Ack; change: (ack: Ack) => void; disabled: boolean }>): ReactElement | null => {
  if (result === null) return null
  switch (result.result) {
    case 'reference_twice': return <div className="panel panel-error" role="alert">The same bank reference is already on this order. Nothing was saved.</div>
    case 'over_credit': return <div className="panel panel-error" role="alert">This credit is already used: {result.orders.map((o) => `${money(o.used_kobo)} of ${money(o.whole_kobo)} on ${o.invoice_number}`).join(', ')}. {money(result.left_kobo)} is left. Nothing was saved.</div>
    case 'reference_used': {
      const ids = result.orders.map(({ order_id }) => order_id)
      return (
        <div className="panel panel-error" role="alert">
          <p>This reference is already on {result.orders.map((o) => `${o.invoice_number}, which uses ${money(o.used_kobo)} of ${money(o.whole_kobo)}`).join('; ')}. {money(result.left_kobo)} is left. Nothing was saved.</p>
          <div className="plain form">
            <Tick checked={ids.every((id) => ack.shared.includes(id))} disabled={disabled} change={(on) => { change({ ...ack, shared: on ? ids : [] }) }}>This is one transfer that covers these invoices.</Tick>
            <TextInput label="Reason it is shared (admin only)" value={ack.sharedReason} disabled={disabled} change={(sharedReason) => { change({ ...ack, sharedReason }) }} />
          </div>
        </div>
      )
    }
    case 'similar': {
      const ids = result.orders.map(({ order_id }) => order_id)
      return (
        <div className="panel panel-error" role="alert">
          <p>{result.orders.map((o) => o.invoice_number).join(', ')} has a credit with the same date and amount. Nothing was saved.</p>
          <div className="plain form">
            <Tick bottomCta checked={ids.every((id) => ack.similar.includes(id))} disabled={disabled} change={(on) => { change({ ...ack, similar: on ? ids : [] }) }}>I have checked: this is a different credit.</Tick>
            <TextInput label="Reason it is different (admin only)" value={ack.similarReason} disabled={disabled} change={(similarReason) => { change({ ...ack, similarReason }) }} />
          </div>
        </div>
      )
    }
    case 'similar_here': return (
      <div className="panel panel-error" role="alert">
        <p>Another credit on this order has the same date and amount. Nothing was saved.</p>
        <div className="plain form"><TextInput label="Reason it is different (admin only)" value={ack.similarReason} disabled={disabled} change={(similarReason) => { change({ ...ack, similarReason }) }} /></div>
      </div>
    )
    case 'done':
    case 'stale':
    case 'decide':
    case 'bank_not_ready':
    case 'no_match':
    case 'last_admin':
    case 'outlets_changed':
    case 'forfeit_changed': return null
  }
}

const gathered = (ack: Ack, manualReason: string): Acknowledged => ({ ...ack, manualReason })

type RecordProps = Readonly<{ order: Order; manual: boolean; action: Action }>

export const RecordPayment = ({ order: o, manual, action }: RecordProps): ReactElement => {
  const [rows, setRows] = useState<readonly Row[]>([blank(1)])
  const [decision, setDecision] = useState('')
  const [adjustment, setAdjustment] = useState('')
  const [message, setMessage] = useState('')
  const [note, setNote] = useState('')
  const [manualReason, setManualReason] = useState('')
  const [checked, setChecked] = useState(false)
  const [ack, setAck] = useState(noAck)
  const [nothingNew, setNothingNew] = useState(false)
  const [asking, setAsking] = useState(false)
  const locked = action.busy || asking
  const deciding = o.status === 'payment_under_review' || o.status === 'payment_needs_attention'
  const total = o.total_kobo
  const recorded = !manual && o.status === 'payment_under_review' && net(o) > 0 && nothingNew
  const credits = recorded ? [] : rows.map(toCredit)
  const complete = credits.every((credit) => credit !== null)
  const sum = credits.reduce((sofar, credit) => sofar + (credit?.amount_kobo ?? 0), 0)
  const after = net(o) + sum
  const asks = deciding && complete && after !== total
  const less = after < total
  const chosen = asks ? (decision === 'new_invoice' || decision === (less ? 'wait' : 'refund_due') ? decision : '') : ''
  const errors = action.errors

  const ready = (): boolean => {
    const found: Record<string, string> = recorded ? (checked ? {} : { bank_checked: 'required' }) : { ...check(rows, manual, manualReason, checked) }
    if (asks && chosen === '') found['decision'] = 'required'
    if (chosen === 'new_invoice' && adjustment.trim() === '') found['adjustment_reason'] = 'required'
    if (chosen === 'wait' && message.trim() === '') found['customer_message'] = 'required'
    action.setErrors(found)
    return Object.keys(found).length === 0
  }
  const save = (): void => {
    const list = credits.filter((credit) => credit !== null)
    if (recorded || list.length === rows.length) action.run(orderActs.record(o.id, o.version, o.invoice_id, list, chosen === '' ? null : chosen, adjustment, gathered(ack, manualReason), message, note, checked))
  }
  const submit = (): void => { if (ready()) save() }
  const needsConfirm = asks
  const button = manual ? 'Accept as manually reconciled' : recorded ? 'Accept the payment' : 'Record payment'
  return (
    <div className="form">
      {!manual && o.status === 'payment_under_review' && net(o) > 0 && <Tick checked={nothingNew} change={(value) => { setNothingNew(value); setChecked(false) }} disabled={locked}>No new money: decide on the {money(net(o))} already recorded</Tick>}
      {!recorded && <Credits rows={rows} change={(value) => { setRows(value); setChecked(false) }} manual={manual} errors={errors} disabled={locked} />}
      <p className="decision-total">Total for this invoice <strong>{money(total)}</strong>.{net(o) > 0 && (recorded ? ` Already recorded ${money(net(o))}.` : ` Received before this payment ${money(net(o))}.`)}</p>
      {asks && (
        <fieldset disabled={locked}>
          <legend>Received {money(after)}{net(o) > 0 ? ' in all' : ''}. That is {money(Math.abs(total - after))} {less ? 'less' : 'more'} than the invoice. What should happen?</legend>
          <label className="check"><input type="radio" name="decision" checked={chosen === 'new_invoice'} onChange={() => { setDecision('new_invoice') }} />Create a new invoice for {money(after)} and replace the old one</label>
          {less
            ? <label className="check"><input type="radio" name="decision" checked={chosen === 'wait'} onChange={() => { setDecision('wait') }} />Wait for the balance. The customer still owes {money(total - after)}</label>
            : <label className="check"><input type="radio" name="decision" checked={chosen === 'refund_due'} onChange={() => { setDecision('refund_due') }} />The customer is due a refund of {money(after - total)}</label>}
          {errors['decision'] !== undefined && <span className="field-error">Choose one</span>}
        </fieldset>
      )}
      {chosen === 'new_invoice' && <TextInput label="Reason (printed on the new invoice, the distributor will see this)" value={adjustment} change={setAdjustment} disabled={locked} error={errors['adjustment_reason'] === undefined ? undefined : 'Write the reason'} />}
      {chosen === 'wait' && <AreaInput bottomCta label="Message to distributor (they will see this)" value={message} change={setMessage} disabled={locked} error={errors['customer_message'] === undefined ? undefined : 'Write a message for the distributor'} />}
      {manual && <AreaInput bottomCta label="Why are you sure this is the payment? (admin only)" value={manualReason} change={setManualReason} disabled={locked} error={errors['manual_reason'] === undefined ? undefined : 'Write why you are sure'} />}
      <AreaInput bottomCta label="Internal note (admin only)" value={note} change={setNote} disabled={locked} />
      <Acknowledge result={action.result} ack={ack} change={setAck} disabled={locked} />
      <Tick bottomCta checked={checked} change={setChecked} disabled={locked} error={errors['bank_checked'] === undefined ? undefined : 'Tick this once you have checked the bank'}>I have checked {recorded ? 'the money already recorded' : rows.length === 1 ? 'this credit' : 'these credits'} in Charis's bank account.</Tick>
      {needsConfirm ? (
        <Confirm bottomCta action={button} confirm={`Yes, ${button.toLowerCase()}`} busy={action.busy} check={ready} run={save} onOpen={setAsking}>
          <p>{o.business_name}, {o.invoice_number}. {recorded ? `No new money, ${money(after)} already recorded` : net(o) > 0 ? `Recording ${money(sum)} now, ${money(after)} in all` : `Recording ${money(sum)}`}. Total for this invoice {money(total)}.</p>
          {chosen === 'new_invoice' && <p>A new invoice for {money(after)} replaces the old one, the payment is confirmed and the delivery lead time starts. The distributor is emailed.</p>}
          {chosen === 'wait' && <p>The distributor still owes {money(total - after)} and is emailed: “{message}”</p>}
          {chosen === 'refund_due' && <p>The payment is confirmed, the lead time starts, and Charis owes the customer {money(after - total)}. The distributor is emailed.</p>}
        </Confirm>
      ) : <div className="actions"><button type="button" data-bottom-cta className="button" disabled={action.busy} onClick={submit}>{button}</button></div>}
      <p className="muted">Saved with your name and the time (WAT). That time starts the delivery lead time; the credit date does not.</p>
    </div>
  )
}

export const CorrectPayment = ({ order: o }: Readonly<{ order: Order }>): ReactElement | null => {
  const active = o.payment_credits.filter((c) => c.voided_at === null)
  const [chosen, setChosen] = useState('')
  const [rows, setRows] = useState<readonly Row[]>([blank(1)])
  const [manual, setManual] = useState(false)
  const [manualReason, setManualReason] = useState('')
  const [reason, setReason] = useState('')
  const [message, setMessage] = useState('')
  const [checked, setChecked] = useState(false)
  const [ack, setAck] = useState(noAck)
  const correct = useAction(() => { setChosen('') })
  const withdraw = useAction(() => { setChosen('') })
  const [mode, setMode] = useState<'correct' | 'void'>('correct')
  const [asking, setAsking] = useState(false)
  if (active.length === 0 || o.status === 'cancelled') return null
  const waiting = o.status === 'payment_needs_attention'
  const locked = correct.busy || (asking && waiting)
  const current = o.total_kobo
  const corrected = toCredit(rows[0] ?? blank(1))?.amount_kobo ?? 0
  const credit = active.find(({ id }) => id === chosen)
  const start = (id: string, next: 'correct' | 'void'): void => {
    setChosen(id)
    setMode(next)
    setRows([blank(1)])
    setReason('')
    setMessage('')
    setChecked(false)
    setAck(noAck)
    setAsking(false)
    correct.reset()
    withdraw.reset()
  }
  const ready = (): boolean => {
    const found = { ...check(rows, manual, manualReason, checked), ...needed(waiting ? { reason, customer_message: message } : { reason }) }
    correct.setErrors(found)
    return Object.keys(found).length === 0
  }
  const save = (): void => {
    const details = rows.map(toCredit)[0]
    if (credit !== undefined && details !== undefined && details !== null) correct.run(orderActs.correct(credit.id, o.version, details, gathered(ack, manualReason), reason, checked, waiting ? message : null))
  }
  return (
    <Work title="Bank credits">
      {correct.notice}{withdraw.notice}
      <table className="table table-compact" aria-label="Bank credits">
        <thead><tr><th scope="col">Bank reference</th><th scope="col" className="num">For this invoice</th><th scope="col" className="num">Whole credit</th><th scope="col">Credit date</th><th scope="col" className="row-actions"><span className="visually-hidden">Actions</span></th></tr></thead>
        <tbody>
          {active.map((c) => (
            <tr key={c.id}>
              <td><strong>{c.manual ? 'Manually reconciled' : c.bank_txn_ref}</strong></td>
              <td className="num cell-sum">{money(c.amount_kobo)}</td>
              <td className="num cell-sum">{money(c.bank_amount_kobo)}</td>
              <td className="nowrap cell-sum">{shortDate(c.credit_date)}</td>
              <RowActions>
                <button type="button" className="button-link" aria-label={`Correct ${c.bank_txn_ref ?? 'manual credit'}`} disabled={asking} onClick={() => { start(c.id, 'correct') }}>Correct</button>
                {o.status !== 'delivered' && <button type="button" className="button-link button-link-danger" aria-label={`Void ${c.bank_txn_ref ?? 'manual credit'}`} disabled={asking} onClick={() => { start(c.id, 'void') }}>Void</button>}
              </RowActions>
            </tr>
          ))}
        </tbody>
      </table>
      {credit !== undefined && mode === 'correct' && (
        <div className="form">
          <h3>Correct {credit.manual ? 'the manual credit' : credit.bank_txn_ref}</h3>
          <p className="muted">For a typing mistake. The original is kept and the delivery clock does not move.</p>
          <Tick checked={manual} change={(value) => { setManual(value); setChecked(false) }} disabled={locked}>The bank gave no reference</Tick>
          <Credits rows={rows} change={(value) => { setRows(value); setChecked(false) }} manual={manual} errors={correct.errors} disabled={locked} single />
          {manual && <AreaInput bottomCta label="Why are you sure this is the payment? (admin only)" value={manualReason} change={setManualReason} disabled={locked} error={correct.errors['manual_reason'] === undefined ? undefined : 'Write why you are sure'} />}
          <AreaInput bottomCta label="Reason for the correction (admin only)" value={reason} change={setReason} disabled={locked} error={correct.errors['reason'] === undefined ? undefined : 'Write the reason'} />
          {waiting && <AreaInput bottomCta label="Message to distributor (they will see this)" value={message} change={setMessage} disabled={locked} error={correct.errors['customer_message'] === undefined ? undefined : 'Write a message for the distributor'} />}
          <Acknowledge result={correct.result} ack={ack} change={setAck} disabled={locked} />
          <Tick bottomCta checked={checked} change={setChecked} disabled={locked} error={correct.errors['bank_checked'] === undefined ? undefined : 'Tick this once you have checked the bank'}>I have checked this credit in Charis's bank account.</Tick>
          {waiting
            ? (
              <>
                <Confirm bottomCta action="Save correction" confirm="Yes, save the correction" busy={correct.busy} check={ready} onOpen={setAsking} run={save}>
                  <p>Change {money(credit.amount_kobo)} on {o.invoice_number}, {o.business_name}, to {money(corrected)}. {current - (net(o) - credit.amount_kobo + corrected) > 0
                    ? `The distributor will then owe ${money(current - (net(o) - credit.amount_kobo + corrected))}.`
                    : 'That covers the invoice, so the order goes back to Payments awaiting review, where you decide what happens.'} They are emailed: “{message}”</p>
                </Confirm>
                {!asking && <button type="button" className="button-link" onClick={() => { setChosen('') }}>Go back</button>}
              </>
            )
            : <div className="actions"><button type="button" className="button" disabled={correct.busy} onClick={() => { if (ready()) save() }}>Save correction</button><button type="button" className="button-link" onClick={() => { setChosen('') }}>Go back</button></div>}
        </div>
      )}
      {credit !== undefined && mode === 'void' && (
        <div className="form">
          <h3>Void {credit.manual ? 'the manual credit' : credit.bank_txn_ref}</h3>
          <p className="muted">For money put on the wrong order. {waiting
            ? 'The order stays waiting on the distributor, and the portal shows what they now need to do.'
            : o.status === 'payment_under_review' ? 'The order stays in review.' : 'The order goes back to review and any delivery date is withdrawn.'}</p>
          <AreaInput bottomCta label="Message to distributor (they will see this)" value={message} change={setMessage} disabled={withdraw.busy || asking} error={withdraw.errors['customer_message'] === undefined ? undefined : 'Write a message for the distributor'} />
          <AreaInput bottomCta label="Reason (admin only)" value={reason} change={setReason} disabled={withdraw.busy || asking} error={withdraw.errors['reason'] === undefined ? undefined : 'Write the reason'} />
          <Confirm bottomCta action="Void this credit" confirm="Yes, void it" destructive busy={withdraw.busy} onOpen={setAsking} check={() => { const missing = needed({ customer_message: message, reason }); withdraw.setErrors(missing); return Object.keys(missing).length === 0 }}
            run={() => { withdraw.run(orderActs.void(credit.id, o.version, reason, message)) }}>
            <p>Take {money(credit.amount_kobo)} off {o.invoice_number}, {o.business_name}. They are emailed: “{message}”</p>
          </Confirm>
        </div>
      )}

    </Work>
  )
}
