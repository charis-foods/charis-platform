import { Badge } from '@charis/shared/components/Badge'
import { Confirm } from '@charis/shared/components/Confirm'
import { lagosDay, lagosTime, shortDate, today } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import { useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { openFile, saveBlob } from '../files'
import { kobo } from '../ui/check'
import { DateInput, Facts, MoneyInput, SelectInput, TextInput, Tick } from '../ui/Inputs'
import { useNames } from '../data'
import { Load } from '../ui/Load'
import { Page, Work } from '../ui/Page'
import { branchName, causeWords, phoneShown, deliveryWords, paymentWords, send, shareLabel, useSmOrder, useSmOrderDetail, useSmOrders, type Reply, type SmOrder, type SmOrderDetail, type SmPayment, type SmSettlement } from './data'
import { LineEditor, linesFor, linesOk, lpoError, lpoHelp, lpoLabel, type Line } from './Orders'
import { fieldError, useRun } from './run'
import { SmNav } from './SmNav'

const Panel = ({ title, open = false, onToggle, children }: Readonly<{ title: string; open?: boolean; onToggle?: (open: boolean) => void; children: ReactNode }>): ReactElement => (open
  ? <section className="action next-step"><h3>Next step: {title}</h3><div className="form">{children}</div></section>
  : <details className="action" onToggle={(event) => { onToggle?.(event.currentTarget.open) }}><summary>{title}</summary><div className="form">{children}</div></details>)

const Reason = ({ value, change, errors, field = 'reason', label = 'Reason (staff only)', disabled = false }: Readonly<{ value: string; change: (v: string) => void; errors: Readonly<Record<string, string>>; field?: string; label?: string; disabled?: boolean }>): ReactElement =>
  <TextInput label={label} value={value} change={change} error={fieldError(errors, field)} disabled={disabled} />

const DateAction = ({ o }: Readonly<{ o: SmOrder }>): ReactElement => {
  const [date, setDate] = useState(o.delivery_date ?? '')
  const [reason, setReason] = useState('')
  const run = useRun('Delivery date saved.')
  const correcting = o.delivery_date !== null
  return (
    <Panel title={correcting ? 'Correct date' : 'Set delivery date'} open={o.status === 'invoiced'}>
      <DateInput label="Delivery date" min={today()} value={date} change={setDate} error={fieldError(run.errors, 'date')} />
      {correcting && <Reason value={reason} change={setReason} errors={run.errors} />}
      {run.panel}
      <Confirm action={correcting ? 'Correct date' : 'Set date'} confirm="Yes, save" busy={run.busy} check={() => date !== ''}
        run={() => { run.go(() => send('set_sm_delivery_date', { id: o.id, expected_version: o.version, date, reason: correcting ? reason : null })) }}>
        <p>{date === '' ? 'Choose a delivery date first.' : `Deliver on ${shortDate(date)}.`}</p>
      </Confirm>
    </Panel>
  )
}

const LpoAction = ({ o }: Readonly<{ o: SmOrder }>): ReactElement => {
  const [lpo, setLpo] = useState(o.lpo_number ?? '')
  const run = useRun('LPO number saved.')
  const typed = lpo.trim() === '' ? null : lpo.trim()
  return (
    <Panel title={o.lpo_number === null ? 'Add LPO number' : 'Change LPO number'}>
      <TextInput label={lpoLabel} value={lpo} change={setLpo} error={lpoError(lpo, fieldError(run.errors, 'lpo_number'))} help={lpoHelp} />
      <p className="muted">The invoice copy already issued does not change. After saving, issue an updated copy below before sending it.</p>
      {run.panel}
      <button type="button" className="button button-start" data-bottom-cta disabled={run.busy || typed === o.lpo_number || lpo.trim().length > 60}
        onClick={() => { run.go(() => send('set_sm_lpo_number', { id: o.id, expected_version: o.version, lpo_number: typed })) }}>Save LPO number</button>
    </Panel>
  )
}

const linesSeen = (lines: SmOrderDetail['lines']): string => lines.map((l) => `${String(l.line_no)}:${l.variant_id}:${String(l.qty_ordered)}`).join(',')

const Deliver = ({ o, d }: Readonly<{ o: SmOrder; d: SmOrderDetail }>): ReactElement => {
  const live = d.lines.filter((l) => !l.removed)
  const current = linesSeen(live)
  const [expanded, setExpanded] = useState(false)
  const shown = o.status === 'scheduled' || expanded
  const [seen, setSeen] = useState<string | null>(null)
  const [draft, setDraft] = useState<Readonly<{ id: string; version: number; lines: string; submit: () => ReturnType<typeof send>; summary: ReactNode }> | null>(null)
  const [refusals, setRefusals] = useState(0)
  const notice = useRef<HTMLDivElement>(null)
  useEffect(() => { if (shown && seen === null) setSeen(current) }, [shown, seen, current])
  useEffect(() => { if (refusals > 0) notice.current?.scrollIntoView({ block: 'nearest' }) }, [refusals])
  const changed = seen !== null && seen !== current
  const [on, setOn] = useState(today())
  const [who, setWho] = useState('')
  const [qty, setQty] = useState<Readonly<Record<number, string>>>({})
  const [reason, setReason] = useState('')
  const [shownReason, setShownReason] = useState('')
  const run = useRun('Marked delivered.')
  const typed = (l: SmOrderDetail['lines'][number]): string => qty[l.line_no] ?? String(l.qty_ordered)
  const newTotal = live.reduce((sum, l) => sum + (Number(typed(l)) || 0) * l.sm_unit_price_kobo, 0)
  const newMargin = live.reduce((sum, l) => sum + (Number(typed(l)) || 0) * Math.max(0, l.sm_unit_price_kobo - (l.dist_unit_price_kobo ?? l.sm_unit_price_kobo)), 0)
  const short = live.some((l) => Number(typed(l)) < l.qty_ordered)
  const updating = o.version !== d.version
  const locked = draft !== null || run.busy
  const impact = short ? <>The invoice will change from {money(o.invoice_total_kobo)} to {money(newTotal)}.{o.distributor_id === null ? '' : ` The distributor's share will change from ${money(o.share_kobo)} to ${money(Math.max(0, newMargin - o.distributor_part_kobo))}.`}</> : null
  const review = (): NonNullable<typeof draft> => {
    const args = { id: o.id, expected_version: d.version, delivered_on: on, received_by: who, quantities: Object.fromEntries(live.map((l) => [String(l.line_no), /^\d+$/.test(typed(l)) ? Number(typed(l)) : -1])), reason: short ? reason : null, distributor_reason: short && o.distributor_id !== null ? shownReason : null }
    return { id: o.id, version: d.version, lines: current, submit: () => send('mark_sm_delivered', args), summary: <><p>{who === '' ? `Delivered on ${shortDate(on)}. Enter who received it.` : `Delivered on ${shortDate(on)} to ${who}.`}</p>{impact !== null && <p>{impact}</p>}</> }
  }
  return (
    <Panel title="Mark delivered" open={o.status === 'scheduled'} onToggle={setExpanded}>
      <DateInput label="Delivered on" max={today()} value={on} change={setOn} disabled={locked} error={fieldError(run.errors, 'delivered_on')} />
      <TextInput label="Received by" value={who} change={setWho} disabled={locked} error={fieldError(run.errors, 'received_by')} />
      {changed && <div className="panel panel-waiting" role="status">The order changed. Check the lines below. A new line shows the quantity ordered. Nothing was saved yet.</div>}
      <table className="table sm-table">
        <caption className="visually-hidden">Quantities delivered</caption>
        <thead><tr><th scope="col">Product</th><th scope="col">Ordered</th><th scope="col">Delivered</th></tr></thead>
        <tbody>{live.map((l) => <tr key={l.line_no}><td data-label="Product">{l.product_name}, {l.variant_label}</td><td data-label="Ordered">{l.qty_ordered}</td>
          <td data-label="Delivered"><TextInput label={`Delivered: ${l.product_name}`} mode="numeric" value={typed(l)} change={(v) => { setQty({ ...qty, [l.line_no]: v }) }} disabled={locked} error={Number(typed(l)) > l.qty_ordered ? `No more than the ${String(l.qty_ordered)} ordered.` : fieldError(run.errors, String(l.line_no)) === undefined ? undefined : `A whole number from 0 to ${String(l.qty_ordered)}.`} /></td></tr>)}</tbody>
      </table>
      {short && <>
        {draft === null && !updating && <div className="panel panel-waiting" role="status">{impact}</div>}
        <Reason value={reason} change={setReason} errors={run.errors} disabled={locked} />
        {o.distributor_id !== null && <Reason label="Reason the distributor sees" field="distributor_reason" value={shownReason} change={setShownReason} errors={run.errors} disabled={locked} />}
      </>}
      {updating && <p className="muted" role="status">Refresh the order details above before you confirm.</p>}
      {run.panel}
      <Confirm action="Mark delivered" confirm="Yes, delivered" busy={run.busy} disabled={updating} check={() => !updating && live.every((l) => Number(typed(l)) <= l.qty_ordered)}
        onOpen={(open) => { setDraft(open ? review() : null); if (open) run.reset(); else setRefusals(0) }}
        refuse={() => {
          if (draft === null || draft.id !== o.id || updating) return true
          if (draft.version === d.version && draft.lines === current) return false
          setDraft(review())
          setRefusals(refusals + 1)
          return true
        }}
        run={() => { if (draft !== null) { setSeen(draft.lines); run.go(draft.submit) } }}>
        {(changed || refusals > 0) && <div ref={notice} className="panel panel-waiting" role="alert">The order changed. Check the lines and confirm again.</div>}
        {draft?.summary}
      </Confirm>
    </Panel>
  )
}

type PaymentForm = Readonly<{ method: 'transfer' | 'cash' | 'cheque'; on: string; amount: string; ref: string; bank: string; chequeBank: string; chequeNumber: string; noRef: boolean; payer: string; line: string; manualReason: string; shared: readonly string[]; alsoReason: string; similar: readonly string[]; similarReason: string; checked: boolean; note: string }>
const blankPayment = (): PaymentForm => ({ method: 'transfer', on: today(), amount: '', ref: '', bank: '', chequeBank: '', chequeNumber: '', noRef: false, payer: '', line: '', manualReason: '', shared: [], alsoReason: '', similar: [], similarReason: '', checked: false, note: '' })

const PaymentFields = ({ f, set, errors }: Readonly<{ f: PaymentForm; set: (f: PaymentForm) => void; errors: Readonly<Record<string, string>> }>): ReactElement => {
  const group = useId()
  return <>
    <p className="muted">Record a payment only once the money has arrived. A cheque once it has cleared.</p>
    <fieldset className="field">
      <legend>Method</legend>
      {(['transfer', 'cash', 'cheque'] as const).map((m) => <label key={m} className="check"><input type="radio" name={group} checked={f.method === m} onChange={() => { set({ ...f, method: m, checked: false }) }} /><span>{{ transfer: 'Bank transfer', cash: 'Cash', cheque: 'Cheque' }[m]}</span></label>)}
    </fieldset>
    <DateInput label="Date received" max={today()} value={f.on} change={(v) => { set({ ...f, on: v, checked: false }) }} error={fieldError(errors, 'received_on')} />
    <MoneyInput label="Amount" value={f.amount} change={(v) => { set({ ...f, amount: v, checked: false }) }} error={fieldError(errors, 'amount')} />
    {f.method === 'transfer' && <>
      {!f.noRef && <TextInput label="Bank reference" value={f.ref} change={(v) => { set({ ...f, ref: v, checked: false }) }} error={fieldError(errors, 'ref') ?? (f.ref.trim() === '' && (errors['manual_payer'] !== undefined || errors['manual_statement_line'] !== undefined || errors['manual_reason'] !== undefined) ? 'Enter the bank reference, or tick No reference on the bank line.' : undefined)} />}
      <MoneyInput label="Amount on the bank statement (if different)" value={f.bank} change={(v) => { set({ ...f, bank: v, checked: false }) }} error={fieldError(errors, 'bank_amount')} />
      <Tick checked={f.noRef} change={(v) => { set({ ...f, noRef: v, checked: false }) }}>No reference on the bank line</Tick>
      {f.noRef && <>
        <TextInput label="Payer's name" value={f.payer} change={(v) => { set({ ...f, payer: v, checked: false }) }} error={fieldError(errors, 'manual_payer')} />
        <TextInput label="Statement line" value={f.line} change={(v) => { set({ ...f, line: v, checked: false }) }} error={fieldError(errors, 'manual_statement_line')} />
        <TextInput label="Reason" value={f.manualReason} change={(v) => { set({ ...f, manualReason: v }) }} error={fieldError(errors, 'manual_reason')} />
      </>}
      <Tick checked={f.checked} change={(v) => { set({ ...f, checked: v }) }} error={fieldError(errors, 'bank_checked')}>I checked the bank and this money has arrived</Tick>
    </>}
    {f.method === 'cheque' && <>
      <TextInput label="Drawer bank" value={f.chequeBank} change={(v) => { set({ ...f, chequeBank: v, checked: false }) }} error={fieldError(errors, 'cheque_bank')} />
      <TextInput label="Cheque number" value={f.chequeNumber} change={(v) => { set({ ...f, chequeNumber: v, checked: false }) }} error={fieldError(errors, 'cheque_number')} />
      <Tick checked={f.checked} change={(v) => { set({ ...f, checked: v }) }} error={fieldError(errors, 'bank_checked')}>This cheque has cleared</Tick>
    </>}
    <TextInput label="Note" value={f.note} change={(v) => { set({ ...f, note: v }) }} />
  </>
}

const paymentArgs = (f: PaymentForm): Readonly<{ method: string; received_on: string; amount: number; ref: string | null; bank_amount: number | null; cheque_bank: string | null; cheque_number: string | null; manual_payer: string | null; manual_statement_line: string | null; manual_reason: string | null; shared_with: string[] | null; shared_reason: string | null; similar_to: string[] | null; similar_reason: string | null; bank_checked: boolean }> => ({
  method: f.method, received_on: f.on, amount: kobo(f.amount) ?? 0, ref: f.method === 'transfer' && !f.noRef ? f.ref : null, bank_amount: f.method === 'transfer' && f.bank.trim() !== '' ? kobo(f.bank) ?? -1 : null,
  cheque_bank: f.method === 'cheque' ? f.chequeBank : null, cheque_number: f.method === 'cheque' ? f.chequeNumber : null,
  manual_payer: f.noRef ? f.payer : null, manual_statement_line: f.noRef ? f.line : null, manual_reason: f.noRef ? f.manualReason : null,
  shared_with: f.shared.length === 0 ? null : [...f.shared], shared_reason: f.shared.length === 0 ? null : f.alsoReason, similar_to: f.similar.length === 0 ? null : [...f.similar], similar_reason: f.similar.length === 0 ? null : f.similarReason, bank_checked: f.checked,
})

const named = (reply: Reply | null): readonly Readonly<{ id: string; words: string }>[] => {
  if (reply === null || !['reference_used', 'over_credit', 'similar'].includes(reply.result) || !Array.isArray(reply.orders)) return []
  return reply.orders.flatMap((x: unknown) => (typeof x === 'object' && x !== null && 'order_id' in x && typeof x.order_id === 'string' && 'invoice_number' in x && typeof x.invoice_number === 'string'
    ? [{ id: x.order_id, words: `${x.invoice_number}${'kind' in x && x.kind === 'distributor' ? ' (distributor order)' : ''}` }] : []))
}

const Shared = ({ reply, f, set }: Readonly<{ reply: Reply | null; f: PaymentForm; set: (f: PaymentForm) => void }>): ReactElement | null => {
  const orders = named(reply)
  if (orders.length === 0 || reply?.result === 'over_credit') return null
  if (reply?.result === 'similar') return (
    <fieldset className="field">
      <legend>Tick each order this is a different transfer from, and say why</legend>
      {orders.map((x) => <Tick key={x.id} checked={f.similar.includes(x.id)} change={(on) => { set({ ...f, similar: on ? [...f.similar, x.id] : f.similar.filter((y) => y !== x.id) }) }}>This is a different transfer from {x.words}</Tick>)}
      <TextInput label="Why it is a different transfer" value={f.similarReason} change={(v) => { set({ ...f, similarReason: v }) }} />
    </fieldset>
  )
  return (
    <fieldset className="field">
      <legend>If one transfer paid all of these, tick them and say why</legend>
      {orders.map((x) => <Tick key={x.id} checked={f.shared.includes(x.id)} change={(on) => { set({ ...f, shared: on ? [...f.shared, x.id] : f.shared.filter((y) => y !== x.id) }) }}>{x.words}</Tick>)}
      <TextInput label="Why one transfer paid them" value={f.alsoReason} change={(v) => { set({ ...f, alsoReason: v }) }} />
    </fieldset>
  )
}

const RecordPayment = ({ o }: Readonly<{ o: SmOrder }>): ReactElement => {
  const [f, setF] = useState(blankPayment)
  const [draft, setDraft] = useState<Readonly<{ submit: () => ReturnType<typeof send>; summary: string; panelOpen: boolean }> | null>(null)
  const [submittedOpen, setSubmittedOpen] = useState<boolean | null>(null)
  const run = useRun('Payment recorded.')
  const stale = run.reply?.result === 'stale'
  const locked = draft !== null || run.busy
  const panelOpen = draft?.panelOpen ?? submittedOpen ?? (o.status === 'delivered' && o.balance_kobo < 0)
  const amount = kobo(f.amount) ?? 0
  const after = -o.balance_kobo - amount
  const words = amount === 0 ? '' : after <= 0 ? `After this: Paid${after < 0 ? `, ${money(-after)} becomes credit` : ''}.${o.distributor_id !== null && o.share_status === 'pending' ? ` ${o.distributor_name ?? 'The distributor'}'s share of ${money(o.share_kobo)} becomes due.` : ''}` : `After this: ${money(after)} still to pay.`
  const review = (): NonNullable<typeof draft> => {
    const args = { id: o.id, expected_version: o.version, ...paymentArgs(f), note: f.note === '' ? null : f.note }
    return { submit: () => send('record_sm_payment', args), summary: `${money(amount)} received. ${words}`, panelOpen }
  }
  const record = (reviewed: NonNullable<typeof draft>): void => {
    setSubmittedOpen(reviewed.panelOpen)
    run.go(reviewed.submit, () => { setF(blankPayment()); setSubmittedOpen(null) })
  }
  return (
    <Panel title={o.balance_kobo < 0 ? 'Record payment' : 'Record a further payment'} open={panelOpen}>
      {o.balance_kobo >= 0 && <p className="muted">Nothing is owed on this order. Use this only when the supermarket sent another payment; it becomes credit you can refund or apply to another order.</p>}
      <fieldset className="form" aria-label="Payment details" disabled={locked}>
        <PaymentFields f={f} set={setF} errors={run.errors} />
        <Shared reply={run.reply} f={f} set={setF} />
      </fieldset>
      {draft === null && <p aria-live="polite">{words}</p>}
      {stale && amount > 0 && <div className="panel panel-waiting" role="status">You typed {money(amount)}. The order now owes {money(Math.max(-o.balance_kobo, 0))}. If a colleague has just recorded this same payment, do not record it again.</div>}
      {run.panel}
      {draft === null && ((amount === -o.balance_kobo && o.balance_kobo < 0) || amount === 0)
        ? <button type="button" data-bottom-cta className="button button-start" disabled={run.busy} onClick={() => { record(review()) }}>Record payment</button>
        : <Confirm action="Record payment" confirm="Yes, record it" bottomCta busy={run.busy} disabled={run.busy} check={() => true}
          onOpen={(open) => { setDraft(open ? review() : null) }}
          run={() => { if (draft !== null) record(draft) }}><p>{draft?.summary}</p></Confirm>}
    </Panel>
  )
}

const PaymentRow = ({ o, p }: Readonly<{ o: SmOrder; p: SmPayment }>): ReactElement => {
  const name = useNames()
  const [f, setF] = useState<PaymentForm>({ ...blankPayment(), method: p.method, on: p.received_on, amount: String(p.amount_kobo / 100), ref: p.bank_txn_ref ?? '', chequeBank: p.cheque_bank ?? '', chequeNumber: p.cheque_number ?? '',
    bank: p.bank_amount_kobo === null || p.bank_amount_kobo === p.amount_kobo ? '' : String(p.bank_amount_kobo / 100), noRef: p.method === 'transfer' && p.bank_txn_ref === null,
    payer: p.manual_payer ?? '', line: p.manual_statement_line ?? '', manualReason: p.manual_reason ?? '', checked: false })
  const [reason, setReason] = useState('')
  const [removeReason, setRemoveReason] = useState('')
  const fix = useRun('Payment corrected.')
  const remove = useRun('Payment removed.')
  return (
    <li className="credit">
      <span><strong>{money(p.amount_kobo)}</strong> · {{ transfer: 'Bank transfer', cash: 'Cash', cheque: 'Cheque' }[p.method]} · {shortDate(p.received_on)} · {p.bank_txn_ref ?? (p.cheque_number === null ? p.manual_payer ?? '' : `${p.cheque_bank ?? ''} ${p.cheque_number}`)}{` · recorded by ${name(p.by)}`}{p.voided_at !== null ? ` · Removed: ${p.void_reason ?? ''}` : ''}</span>
      {p.voided_at === null && o.written_off_at === null && o.status !== 'cancelled' && <>
        <Panel title="Correct">
          <PaymentFields f={f} set={setF} errors={fix.errors} />
          <Shared reply={fix.reply} f={f} set={setF} />
          <Reason value={reason} change={setReason} errors={fix.errors} />
          {fix.panel}
          <Confirm action="Correct payment" confirm="Yes, correct it" busy={fix.busy} check={() => true}
            run={() => { fix.go(() => send('correct_sm_payment', { payment_id: p.id, expected_version: o.version, ...paymentArgs(f), reason })) }}><p>The original stays in the history.</p></Confirm>
        </Panel>
        <Panel title="Remove">
          <Reason value={removeReason} change={setRemoveReason} errors={remove.errors} />
          {remove.panel}
          <Confirm action="Remove payment" confirm="Yes, remove it" destructive busy={remove.busy} check={() => true}
            run={() => { remove.go(() => send('void_sm_payment', { payment_id: p.id, expected_version: o.version, reason: removeReason })) }}><p>The original stays in the history.</p></Confirm>
        </Panel>
      </>}
    </li>
  )
}

const Return = ({ o, d }: Readonly<{ o: SmOrder; d: SmOrderDetail }>): ReactElement => {
  const lines = d.lines.filter((l) => !l.removed && (l.qty_delivered ?? 0) - l.qty_returned > 0)
  const [selectedLine, setLine] = useState<string | null>(null)
  const [qty, setQty] = useState('1')
  const [reason, setReason] = useState('')
  const [shown, setShown] = useState('')
  const [draft, setDraft] = useState<Readonly<{ submit: () => ReturnType<typeof send>; summary: ReactNode }> | null>(null)
  const run = useRun('Return recorded.')
  const l = selectedLine === null ? lines[0] : lines.find((x) => String(x.line_no) === selectedLine)
  const line = l === undefined ? '' : String(l.line_no)
  const less = l === undefined ? 0 : (Number(qty) || 0) * l.sm_unit_price_kobo
  const lessMargin = l === undefined ? 0 : (Number(qty) || 0) * Math.max(0, l.sm_unit_price_kobo - (l.dist_unit_price_kobo ?? l.sm_unit_price_kobo))
  const newShare = Math.max(0, o.margin_kobo - lessMargin - o.distributor_part_kobo)
  const updating = o.version !== d.version
  const locked = draft !== null || run.busy
  const impact = <>The invoice will become {money(o.invoice_total_kobo - less)}.{o.distributor_id !== null ? ` The distributor's share will change from ${money(o.share_kobo)} to ${money(newShare)}.` : ''}{o.paid_out_kobo > 0 ? ` A lower share comes off ${o.distributor_name ?? 'the distributor'}'s next payout.` : ''}</>
  return (
    <Panel title="Record return">
      <SelectInput label="Product" value={line} change={setLine} disabled={locked} options={[['', 'Choose a product'], ...lines.map((x) => [String(x.line_no), `${x.product_name}, ${x.variant_label} (up to ${String((x.qty_delivered ?? 0) - x.qty_returned)})`] as const)]} error={fieldError(run.errors, 'line_no')} />
      <TextInput label="Quantity" mode="numeric" value={qty} change={setQty} disabled={locked} error={l !== undefined && Number(qty) > (l.qty_delivered ?? 0) - l.qty_returned ? `No more than the ${String((l.qty_delivered ?? 0) - l.qty_returned)} delivered and not yet returned.` : fieldError(run.errors, 'qty')} />
      <Reason value={reason} change={setReason} errors={run.errors} disabled={locked} />
      {o.distributor_id !== null && <Reason label="Reason the distributor sees" field="distributor_reason" value={shown} change={setShown} errors={run.errors} disabled={locked} />}
      {updating && <p className="muted" role="status">Refresh the order details above before you confirm.</p>}
      {draft === null && !updating && <p aria-live="polite">{impact}</p>}
      {run.panel}
      <Confirm action="Record return" confirm="Yes, record it" busy={run.busy} disabled={updating}
        check={() => !updating && line !== '' && l !== undefined && Number(qty) <= (l.qty_delivered ?? 0) - l.qty_returned}
        onOpen={(open) => {
          if (!open || updating || l === undefined) { setDraft(null); return }
          const quantity = /^\d+$/.test(qty) ? Number(qty) : -1
          const args = { id: o.id, expected_version: d.version, line_no: l.line_no, qty: quantity, reason, distributor_reason: o.distributor_id === null ? null : shown }
          const summary = <><p>{quantity < 1 ? 'A new invoice version is issued.' : `Return ${String(quantity)} × ${l.product_name}, ${l.variant_label} and issue a new invoice version.`}</p><p>{impact}</p></>
          setDraft({ submit: () => send('record_sm_return', args), summary })
        }}
        run={() => { if (draft !== null) run.go(draft.submit, () => { setLine(null); setQty('1'); setReason(''); setShown('') }) }}>
        {draft?.summary}
      </Confirm>
    </Panel>
  )
}

const ApplyCredit = ({ o }: Readonly<{ o: SmOrder }>): ReactElement => {
  const limit = `Up to ${money(o.balance_kobo)} (the credit) and what that order owes.`
  const others = useSmOrders({ tab: 'all', text: '', state: '', distributor: '', account: o.account_id })
  const targets = (others.data ?? []).filter((x) => x.id !== o.id && x.balance_kobo < 0 && x.status !== 'cancelled' && x.written_off_at === null)
  const [to, setTo] = useState('')
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const [draft, setDraft] = useState<Readonly<{ submit: () => ReturnType<typeof send>; summary: string }> | null>(null)
  const run = useRun('Credit applied.')
  const target = targets.find((x) => x.id === to)
  const amountKobo = kobo(amount) ?? 0
  return (
    <Panel title="Apply credit to another order">
      <SelectInput label="Order" value={to} change={setTo} options={[['', targets.length === 0 ? 'No unpaid order on this account' : 'Choose'], ...targets.map((x) => [x.id, `${x.invoice_number} · owes ${money(-x.balance_kobo)}`] as const)]} />
      <MoneyInput label="Amount" value={amount} change={setAmount} error={fieldError(run.errors, 'amount')} help={limit} />
      <Reason value={reason} change={setReason} errors={run.errors} />
      {run.panel}
      <Confirm action="Apply credit" confirm="Yes, apply it" busy={run.busy} check={() => target !== undefined}
        onOpen={(open) => { setDraft(open && target !== undefined ? { submit: () => send('move_sm_credit', { from_order: o.id, from_version: o.version, to_order: target.id, to_version: target.version, amount: amountKobo, reason }), summary: `${money(amountKobo)} counts as received on ${target.invoice_number}.` } : null) }}
        run={() => { if (draft !== null) run.go(draft.submit) }}>
        <p>{draft?.summary}</p>
      </Confirm>
    </Panel>
  )
}

const Refund = ({ o }: Readonly<{ o: SmOrder }>): ReactElement => {
  const [amount, setAmount] = useState('')
  const [on, setOn] = useState(today())
  const [note, setNote] = useState('')
  const [reason, setReason] = useState('')
  const [acknowledged, setAcknowledged] = useState<Readonly<{ amount: number; version: number }> | null>(null)
  const [bound, setBound] = useState<number | null>(null)
  const run = useRun('Refund recorded.')
  const stale = run.reply?.result === 'stale'
  const amountKobo = kobo(amount) ?? 0
  const sent = acknowledged?.amount === amountKobo && acknowledged.version === o.version
  const clear = (): void => { setAmount(''); setNote(''); setReason(''); setAcknowledged(null); setOn(today()) }
  return (
    <Panel title="Refund credit">
      <MoneyInput label="Amount" value={amount} change={(value) => { setAmount(value); if (kobo(value) !== kobo(amount)) setAcknowledged(null) }} error={fieldError(run.errors, 'amount')} help={`At most ${money(o.balance_kobo)}.`} />
      <DateInput label="Refund date" max={today()} value={on} change={setOn} error={fieldError(run.errors, 'refunded_on')} />
      <TextInput label="Note" value={note} change={setNote} />
      <Reason value={reason} change={setReason} errors={run.errors} />
      <Tick checked={sent} change={(checked) => { setAcknowledged(checked ? { amount: amountKobo, version: o.version } : null) }} error={fieldError(run.errors, 'money_sent_back')}>I have sent this money back</Tick>
      {acknowledged !== null && !sent && <p className="panel panel-waiting" role="status">The order changed. Check the refund against the bank before you confirm it again.</p>}
      {stale && <div className="panel panel-waiting" role="status">You typed {amount === '' ? 'no amount' : money(kobo(amount) ?? 0)}. The credit held is now {money(Math.max(o.balance_kobo, 0))}. If a colleague has just recorded this refund, do not record it again.</div>}
      {run.panel}
      <Confirm action="Record refund" confirm="Yes, record it" busy={run.busy} check={() => true} onOpen={(open) => { setBound(open ? o.version : null) }}
        run={() => { const version = bound ?? o.version; run.go(() => send('record_sm_refund', { id: o.id, expected_version: version, amount: amountKobo, refunded_on: on, note: note === '' ? null : note, money_sent_back: sent, reason }), clear) }}>
        <p>Refund {money(kobo(amount) ?? 0)} to {o.account_name}.</p>
      </Confirm>
    </Panel>
  )
}

const ChangeOrder = ({ o, d }: Readonly<{ o: SmOrder; d: SmOrderDetail }>): ReactElement => {
  const live = d.lines.filter((l) => !l.removed)
  const [draft, setDraft] = useState<Readonly<{ version: number; lines: readonly Line[] }> | null>(null)
  const current = draft ?? { version: d.version, lines: live.map((l) => ({ key: l.line_no, variant: l.variant_id, qty: String(l.qty_ordered) })) }
  const [reason, setReason] = useState('')
  const run = useRun('Order changed and new invoice issued.')
  const [tried, setTried] = useState(false)
  const outdated = draft !== null && (draft.version !== o.version || draft.version !== d.version)
  return (
    <Panel title="Change order">
      <LineEditor lines={current.lines} change={(lines) => { setDraft({ version: current.version, lines }) }} errors={run.errors} showErrors={tried} fixed={Object.fromEntries(live.map((l) => [l.variant_id, l.sm_unit_price_kobo]))} />
      <Reason value={reason} change={setReason} errors={run.errors} />
      {outdated && <div className="panel panel-waiting" role="status">This order changed after you started editing its lines. Your edit is kept below, but it will not be saved over the newer order. <button type="button" className="button button-secondary" onClick={() => { setDraft(null); run.reset() }}>Start again from the current lines</button></div>}
      {run.panel}
      <Confirm action="Issue changed invoice" confirm="Yes, issue it" busy={run.busy} check={() => { setTried(true); return linesOk(current.lines) }}
        run={() => { const sent = current; run.go(() => send('change_sm_order', { id: o.id, expected_version: sent.version, lines: linesFor(sent.lines), reason }), () => { setDraft(null); setReason(''); setTried(false) }) }}><p>A new invoice version replaces the current one.</p></Confirm>
    </Panel>
  )
}

const Simple = ({ title, action, confirm, words, done, destructive = false, call }: Readonly<{ title: string; action: string; confirm: string; words: string; done: string; destructive?: boolean; call: (reason: string) => ReturnType<typeof send> }>): ReactElement => {
  const [reason, setReason] = useState('')
  const [draft, setDraft] = useState<Readonly<{ submit: () => ReturnType<typeof send>; summary: string }> | null>(null)
  const run = useRun(done)
  return (
    <Panel title={title}>
      <Reason value={reason} change={setReason} errors={run.errors} />
      {run.panel}
      <Confirm action={action} confirm={confirm} destructive={destructive} busy={run.busy} check={() => true}
        onOpen={(open) => { setDraft(open ? { submit: () => call(reason), summary: words } : null) }}
        run={() => { if (draft !== null) run.go(draft.submit) }}><p>{draft?.summary}</p></Confirm>
    </Panel>
  )
}

const SettleOutside = ({ o }: Readonly<{ o: SmOrder }>): ReactElement => {
  const [note, setNote] = useState('')
  const [draft, setDraft] = useState<Readonly<{ version: number; note: string; summary: string }> | null>(null)
  const run = useRun('Settled outside the site.')
  const who = o.distributor_name ?? 'the distributor'
  const lead = o.distributor_name ?? 'The distributor'
  const due = o.share_owed_kobo > 0
  const amount = money(Math.abs(o.share_owed_kobo))
  const what = due ? `${lead}'s share of ${amount} is marked settled outside the site. It no longer shows as due to them, and it leaves the payouts and the due figures.` : `The ${amount} adjustment is marked settled outside the site. It no longer comes off a payout, and it leaves the payouts figures.`
  return (
    <Panel title="Settle outside the site">
      <p>{due ? `Use this when ${who} was paid this share another way, or the share was waived.` : 'Use this when the adjustment was settled outside the site, for example paid back, or waived because no later payout covered it.'}</p>
      <TextInput label="Note (staff only)" value={note} change={setNote} error={fieldError(run.errors, 'note')} />
      {run.panel}
      <p className="panel panel-waiting">{what} While it is settled, this order cannot be cancelled or have its delivery charge changed, its returns cannot be voided, and no payout it is in can be voided or corrected. You can undo the settlement on this page.</p>
      <Confirm action="Mark settled outside the site" confirm="Yes, it is settled" destructive busy={run.busy} check={() => true}
        onOpen={(open) => { setDraft(open ? { version: o.version, note, summary: `${what} ${lead} sees it as settled, not the note.` } : null) }}
        run={() => { if (draft !== null) run.go(() => send('settle_sm_order', { id: o.id, expected_version: draft.version, note: draft.note })) }}>
        <p>{draft?.summary}</p>
      </Confirm>
    </Panel>
  )
}

const settledWords = (s: SmSettlement): string => `${s.kind === 'share' ? 'Share' : 'Adjustment'} of ${money(s.amount_kobo)} settled outside the site`

const UndoSettlement = ({ o, s }: Readonly<{ o: SmOrder; s: SmSettlement }>): ReactElement => {
  const [reason, setReason] = useState('')
  const run = useRun('Settlement undone.')
  const who = o.distributor_name ?? 'the distributor'
  const lead = o.distributor_name ?? 'The distributor'
  const payout = s.distributor_payouts
  const what = `${s.kind === 'share' ? `The ${money(s.amount_kobo)} counts as not paid again: it can show as due to ${who} again.` : `The ${money(s.amount_kobo)} adjustment is held again and comes off a later payout.`}${payout === null ? '' : ` The payout dated ${shortDate(payout.paid_on)} will show to ${who} as voided, with its reason ("${payout.void_reason ?? ''}").`} ${lead} is not emailed about this${payout === null ? '.' : ', so tell them.'}`
  return (
    <Panel title={`Undo settlement of ${money(s.amount_kobo)}`}>
      <Reason value={reason} change={setReason} errors={run.errors} />
      {run.panel}
      <p className="panel panel-waiting">{what} The settlement stays in the history, marked undone.</p>
      <Confirm action="Undo settlement" confirm="Yes, undo it" destructive busy={run.busy} check={() => true}
        run={() => { run.go(() => send('undo_sm_settlement', { settlement_id: s.id, expected_version: o.version, reason })) }}>
        <p>{what}</p>
      </Confirm>
    </Panel>
  )
}

const Cancel = ({ o }: Readonly<{ o: SmOrder }>): ReactElement => {
  const [reason, setReason] = useState('')
  const [on, setOn] = useState(today())
  const [note, setNote] = useState('')
  const [acknowledged, setAcknowledged] = useState<Readonly<{ amount: number; version: number }> | null>(null)
  const [bound, setBound] = useState<number | null>(null)
  const run = useRun('Order cancelled.')
  const held = o.received_kobo
  const sent = acknowledged?.amount === held && acknowledged.version === o.version
  return (
    <Panel title="Cancel">
      <Reason value={reason} change={setReason} errors={run.errors} />
      {held > 0 && <>
        <p>{money(held)} received will be refunded.</p>
        <DateInput label="Refund date" max={today()} value={on} change={setOn} error={fieldError(run.errors, 'refund_on')} />
        <TextInput label="Refund note" value={note} change={setNote} />
        <Tick checked={sent} change={(checked) => { setAcknowledged(checked ? { amount: held, version: o.version } : null) }} error={fieldError(run.errors, 'money_sent_back')}>I have sent this money back</Tick>
      </>}
      {acknowledged !== null && !sent && <p className="panel panel-waiting" role="status">The order changed. Check the refund against the bank before you confirm it again.</p>}
      {run.panel}
      <Confirm action="Cancel order" confirm="Yes, cancel it" destructive busy={run.busy} check={() => true} onOpen={(open) => { setBound(open ? o.version : null) }}
        run={() => { const version = bound ?? o.version; run.go(() => send('cancel_sm_order', { id: o.id, expected_version: version, reason, refund_on: held > 0 ? on : null, refund_note: note === '' ? null : note, money_sent_back: held > 0 ? sent : null })) }}>
        <p>The order gets a ₦0 invoice that says "Cancelled. Nothing is owed. Do not pay the earlier invoice."</p>
      </Confirm>
    </Panel>
  )
}

const Charge = ({ o }: Readonly<{ o: SmOrder }>): ReactElement => {
  const [edit, setEdit] = useState<Readonly<{ version: number; charge: string; part: string }> | null>(null)
  const current = edit ?? { version: o.version, charge: String(o.delivery_charge_kobo / 100), part: String(o.distributor_part_kobo / 100) }
  const { charge, part } = current
  const [reason, setReason] = useState('')
  const [draft, setDraft] = useState<Readonly<{ submit: () => ReturnType<typeof send>; summary: string }> | null>(null)
  const run = useRun('Delivery charge changed.')
  const locked = draft !== null || run.busy
  const outdated = current.version !== o.version
  const zero = (text: string): boolean => /^[\s₦]*0+(?:\.0+)?\s*$/.test(text)
  const chargeBad = charge.trim() === '' || (!zero(charge) && kobo(charge) === null)
  const partBad = o.distributor_id !== null && (part.trim() === '' || (!zero(part) && kobo(part) === null))
  const chargeKobo = zero(charge) ? 0 : kobo(charge) ?? 0
  const partKobo = zero(part) ? 0 : kobo(part) ?? 0
  return (
    <Panel title="Change delivery charge">
      <MoneyInput label="Delivery charge (Charis's cost, not on the invoice)" value={charge} change={(value) => { setEdit({ ...current, charge: value }) }} disabled={locked} error={chargeBad ? 'Enter an amount in naira, or 0.' : fieldError(run.errors, 'delivery_charge')} />
      {o.distributor_id !== null && <MoneyInput label="Distributor carries" value={part} change={(value) => { setEdit({ ...current, part: value }) }} disabled={locked} error={partBad ? 'Enter an amount in naira, or 0.' : fieldError(run.errors, 'distributor_part')} help={`Up to ${money(chargeKobo)} and no more than their margin, ${money(o.margin_kobo)}.`} />}
      <Reason value={reason} change={setReason} errors={run.errors} disabled={locked} />
      {outdated && <div className="panel panel-waiting" role="status">The order changed after you started editing the delivery charge. Your values are kept, but will not overwrite the newer order. <button type="button" className="button button-secondary" disabled={locked} onClick={() => { setEdit(null); setReason(''); run.reset() }}>Start again from the current charge</button></div>}
      {run.panel}
      <Confirm action="Change delivery charge" confirm="Yes, change it" busy={run.busy} disabled={run.busy || outdated} check={() => !outdated && !chargeBad && !partBad}
        onOpen={(open) => {
          if (!open) { setDraft(null); return }
          const args = { id: o.id, expected_version: current.version, charge: chargeKobo, part: o.distributor_id === null ? 0 : partKobo, reason, distributor_reason: null }
          setDraft({ submit: () => send('set_sm_delivery_charge', args), summary: `Charge ${money(chargeKobo)}${o.distributor_id === null ? '' : `, distributor carries ${money(partKobo)}`}.` })
        }}
        run={() => { if (draft !== null) run.go(draft.submit, () => { setEdit(null); setReason('') }) }}>
        <p>{draft?.summary}</p>
      </Confirm>
    </Panel>
  )
}

const InvoicePanel = ({ o, d }: Readonly<{ o: SmOrder; d: SmOrderDetail }>): ReactElement => {
  const current = d.invoices.find((i) => i.superseded_at === null)
  const live = current !== undefined && !current.cancelled && o.status !== 'cancelled' && o.written_off_at === null
  const stale = live && current.received_at_issue_kobo !== o.received_kobo
  const lpoStale = live && current.lpo_number !== o.lpo_number
  const [problem, setProblem] = useState('')
  const [receiptProblem, setReceiptProblem] = useState('')
  const receipt = (): void => {
    setReceiptProblem('')
    openFile('invoice-pdf', { id: o.id, action: 'receipt', kind: 'supermarket' }).then((blob) => { saveBlob(blob, `Receipt-${o.invoice_number}.pdf`) }, () => { setReceiptProblem('The receipt could not be made. Reload the page and try again.') })
  }
  const noReceipt = o.payment_status !== 'paid' || o.receipt_ok ? null
    : lpoStale ? 'Issue an updated copy first: the LPO number changed since this invoice was issued.'
      : d.refunds.some((r) => r.voided_at === null) || d.moves.some((m) => m.from_order_id === o.id && m.voided_at === null) ? 'No receipt for this order: money was refunded or moved out of it.' : null
  const copy = useRun('Updated copy issued.')
  const [reason, setReason] = useState('')
  const remake = useRun('Asked for the PDF to be made again. Try Download PDF in a minute. If Download still fails after a few minutes, press Make the PDF again.')
  const [lost, setLost] = useState('')
  const download = (): void => {
    if (current === undefined) return
    setProblem('')
    openFile('invoice-pdf', { id: current.id, action: 'download', kind: 'supermarket' }).then((blob) => { saveBlob(blob, `${o.invoice_number}-v${String(current.version_no)}.pdf`) }, (error: unknown) => { setProblem(error instanceof Error && error.message.endsWith(' 404') ? 'This PDF file is missing. Use PDF file missing below to make it again.' : 'The PDF could not be downloaded. Try again in a minute.') })
  }
  const retry = (): void => {
    if (current === undefined) return
    openFile('invoice-pdf', { id: current.id, action: 'make', kind: 'supermarket' }).then(() => { setProblem('The PDF is being made. Reload in a minute.') }, () => { setProblem('The PDF could not be made. Try again later.') })
  }
  return (
    <Work title="Invoice">
      {current !== undefined && <p>Version {current.version_no} · {money(current.total_kobo)} · issued {lagosTime(current.issued_at)}{current.cancelled ? ' · Cancelled' : ''}</p>}
      {current?.pdf_status === 'ready' && o.written_off_at !== null
        ? <p className="panel panel-waiting">This order's debt is written off, so no invoice copy can be sent. Undo the write-off to send one.</p>
        : current?.pdf_status === 'ready' && (o.bank_ok || o.balance_kobo >= 0) && !stale && !lpoStale
        ? <button type="button" className="button button-secondary" onClick={download}>Download PDF</button>
        : current?.pdf_status === 'ready' ? <p className="panel panel-waiting">{stale ? `Issue an updated copy before sending: this one shows ${money(current.received_at_issue_kobo)} received, and ${money(o.received_kobo)} has been received now.`
          : lpoStale ? <span className="sm-lpo">Issue an updated copy before sending: this one shows LPO number {current.lpo_number ?? 'None'}, and the order now has {o.lpo_number ?? 'none'}.</span> : 'Issue an updated copy before sending: the bank account on this one is no longer used.'}</p>
          : <><p className="muted">The PDF is being made.</p><button type="button" className="button button-secondary" onClick={retry}>Retry</button></>}
      {problem !== '' && <p role="status">{problem}</p>}
      {o.status !== 'cancelled' && o.written_off_at === null && <Panel title="Issue updated copy" open={stale || o.needs_new_version === true}>
        <Reason value={reason} change={setReason} errors={copy.errors} />
        {copy.panel}
        <Confirm action="Issue updated copy" confirm="Yes, issue it" busy={copy.busy} check={() => true} run={() => { copy.go(() => send('issue_sm_invoice_copy', { id: o.id, expected_version: o.version, reason })) }}><p>Same lines, a new version that shows what has been received and the order's LPO number.</p></Confirm>
      </Panel>}
      {o.receipt_ok && <button type="button" className="button button-secondary" onClick={receipt}>Download receipt</button>}
      {noReceipt !== null && <p className="panel panel-waiting">{noReceipt}</p>}
      {receiptProblem !== '' && <p role="status">{receiptProblem}</p>}
      {current?.pdf_status === 'ready' && o.written_off_at === null && <Panel title="PDF file missing">
        <Reason value={lost} change={setLost} errors={remake.errors} />
        {remake.panel}
        <Confirm action="Make the PDF again" confirm="Yes, make it again" busy={remake.busy} check={() => true} run={() => { remake.go(() => send('remake_sm_invoice_pdf', { id: current.id, reason: lost })) }}><p>Use this only when Download PDF fails because the file is lost, for example after a restore. The PDF is made again from this version's saved details. A file that is still there is never replaced.</p></Confirm>
      </Panel>}
      {d.invoices.length > 1 && <details className="action"><summary>Earlier versions ({d.invoices.length - 1})</summary>
        <ul className="plain-list">{d.invoices.filter((i) => i.superseded_at !== null).map((i) => <li key={i.id}>v{i.version_no} · {money(i.total_kobo)} · {lagosDay(i.issued_at)} · {i.reason ?? 'First version'} · Replaced, not downloadable</li>)}</ul>
      </details>}
    </Work>
  )
}

const MoveRow = ({ o, m, others }: Readonly<{ o: SmOrder; m: SmOrderDetail['moves'][number]; others: readonly SmOrder[] }>): ReactElement => {
  const run = useRun('Credit move undone.')
  const [reason, setReason] = useState('')
  const from = m.from_order_id === o.id ? o : others.find((x) => x.id === m.from_order_id)
  const to = m.to_order_id === o.id ? o : others.find((x) => x.id === m.to_order_id)
  return (
    <li className="credit">
      <span>{m.from_order_id === o.id ? `Credit moved to ${to?.invoice_number ?? 'another order'}` : `Credit applied from ${from?.invoice_number ?? 'another order'}`}: {money(m.amount_kobo)}{m.voided_at === null ? '' : ' · Undone'}</span>
      {m.voided_at === null && from !== undefined && to !== undefined && <Panel title="Undo">
        <Reason value={reason} change={setReason} errors={run.errors} />
        {run.panel}
        <Confirm action="Undo credit move" confirm="Yes, undo" busy={run.busy} check={() => true} run={() => { run.go(() => send('void_sm_credit_move', { move_id: m.id, from_version: from.version, to_version: to.version, reason })) }}><p>The credit goes back to {from.invoice_number}.</p></Confirm>
      </Panel>}
    </li>
  )
}

const eventTitles: Readonly<Record<string, string>> = {
  order_entered: 'Order entered', invoice_issued: 'Invoice issued', order_changed: 'Order changed', delivery_date_set: 'Delivery date set', delivery_date_corrected: 'Delivery date corrected',
  delivered: 'Delivered', delivery_undone: 'Delivery undone', return_recorded: 'Return recorded', return_voided: 'Return voided', payment_recorded: 'Payment recorded',
  payment_corrected: 'Payment corrected', payment_removed: 'Payment removed', refund_recorded: 'Refund recorded', refund_voided: 'Refund removed', credit_moved_in: 'Credit applied from another order',
  credit_moved_out: 'Credit moved to another order', credit_move_voided: 'Credit move undone', written_off: 'Debt written off', write_off_undone: 'Write-off undone', cancelled: 'Order cancelled',
  delivery_charge_changed: 'Delivery charge changed', distributor_given: 'Distributor given this order', share_settled: 'Share settled outside the site', adjustment_settled: 'Adjustment settled outside the site',
  settlement_undone: 'Settlement undone', payout_recorded: 'Payout recorded', payout_corrected: 'Payout corrected', payout_voided: 'Payout voided', invoice_pdf_remake_asked: 'PDF asked to be made again',
  invoice_pdf_remade: 'PDF made again', lpo_number_set: 'LPO number changed', shares_forfeited: 'Shares forfeited', shares_restored: 'Shares restored', unlink_restored: 'Shares restored after unlinking', branch_link_changed: 'Branch link changed',
}

const eventTitle = (type: string): string => {
  const known = eventTitles[type]
  if (known !== undefined) return known
  const words = type.replace(/_/g, ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

const returnWords = (r: Readonly<{ line_no: number; qty: number }>, lines: SmOrderDetail['lines']): string => {
  const line = lines.find((l) => l.line_no === r.line_no)
  return `Returned ${String(r.qty)}${line === undefined ? '' : ` × ${line.product_name}, ${line.variant_label}`}`
}

const Body = ({ o, d }: Readonly<{ o: SmOrder; d: SmOrderDetail }>): ReactElement => {
  const name = useNames()
  const others = useSmOrders({ tab: 'all', text: '', state: '', distributor: '', account: o.account_id })
  const open = o.status === 'invoiced' || o.status === 'scheduled'
  const off = o.written_off_at !== null
  const paidOut = o.paid_out_kobo !== 0
  const settled = d.settlements.some((s) => s.undone_at === null)
  const voidReturn = (id: string) => (reason: string) => send('void_sm_return', { return_id: id, expected_version: o.version, reason })
  return (
    <>
      <Work>
        <p><Badge {...deliveryWords[o.status]} /> {o.late === true && <Badge words="Delivery date passed" look="overdue" />} <Badge {...paymentWords[o.payment_status]} /></p>
        <p><Link to={`/supermarkets/accounts/${o.account_id}`}>{o.account_name}</Link> · {branchName(o.branch_name, o.branch_label)} · Entered {lagosDay(o.created_at)} by {o.entered_by_name ?? name(o.entered_by)}</p>
        <p className="sm-lpo">LPO number: {o.lpo_number ?? 'None'}</p>
        <div className="stack">
          {open && <DateAction o={o} />}
          {open && <Deliver o={o} d={d} />}
          {!off && o.status !== 'cancelled' && <RecordPayment o={o} />}
          {open && !o.money_recorded && <ChangeOrder o={o} d={d} />}
          {open && !paidOut && !settled && <Cancel o={o} />}
          {o.status === 'delivered' && !off && d.lines.some((l) => !l.removed && (l.qty_delivered ?? 0) > l.qty_returned) && <Return o={o} d={d} />}
          {o.status === 'delivered' && !off && !paidOut && !d.returns.some((r) => r.voided_at === null) && <Simple title="Undo delivery" action="Undo delivery" confirm="Yes, undo" words="The delivered quantities are cleared." done="Delivery undone." call={(reason) => send('undo_sm_delivery', { id: o.id, expected_version: o.version, reason })} />}
          {o.status === 'delivered' && !off && o.balance_kobo < 0 && <Simple title="Write off debt" action="Write off debt" confirm="Yes, write it off" destructive done="Debt written off."
            words={`${money(-o.balance_kobo)} is written off.${o.distributor_id === null ? '' : ` ${o.distributor_name ?? 'The distributor'} will not be paid on this order.`}`} call={(reason) => send('write_off_sm_order', { id: o.id, expected_version: o.version, reason })} />}
          {off && <Simple title="Undo write-off" action="Undo write-off" confirm="Yes, undo" words="Use this when the money arrives." done="Write-off undone." call={(reason) => send('undo_sm_write_off', { id: o.id, expected_version: o.version, reason })} />}
          {o.balance_kobo > 0 && !off && o.status !== 'cancelled' && <><Refund o={o} /><ApplyCredit o={o} /></>}
          {!off && o.status !== 'cancelled' && <LpoAction o={o} />}
        </div>
      </Work>
      <div className="columns">
        <Work title="Lines">
          <ul className="plain-list">{d.lines.filter((l) => !l.removed).map((l) => <li key={l.line_no}>{l.product_name}, {l.variant_label} · ordered {l.qty_ordered}{l.qty_delivered === null ? '' : ` · delivered ${String(l.qty_delivered)}`}{l.qty_returned > 0 ? ` · returned ${String(l.qty_returned)}` : ''} · {money(l.sm_unit_price_kobo)}</li>)}</ul>
          {d.returns.map((r) => <div key={r.id} className="credit"><span>{returnWords(r, d.lines)} · {r.reason}{r.distributor_reason === null ? '' : ` · shown to distributor: ${r.distributor_reason}`}{r.voided_at === null ? '' : ' · Undone'}</span>
            {r.voided_at === null && !off && settled && <p className="muted">This order has a settlement outside the site, so this return cannot be voided. Undo the settlement first (under Distributor share).</p>}
            {r.voided_at === null && !off && !settled && <Simple title="Void return" action="Void return" confirm="Yes, void it" words="The quantity counts as delivered again." done="Return voided." call={voidReturn(r.id)} />}</div>)}
        </Work>
        <Work title="Money">
          <Facts rows={[['Invoice total', money(o.invoice_total_kobo)], ['Received', money(o.received_kobo)], ['Balance', o.balance_kobo < 0 ? `${o.account_name} owes ${money(-o.balance_kobo)}` : o.balance_kobo > 0 ? `Charis owes ${o.account_name} ${money(o.balance_kobo)} (credit). Refund it, or apply it to another order.` : 'Nothing owed']]} />
          {off && <p>Written off {money(o.written_off_kobo ?? 0)}: {o.write_off_reason ?? ''}</p>}
          <ul className="plain-list">{d.payments.map((p) => <PaymentRow key={p.id} o={o} p={p} />)}</ul>
          <ul className="plain-list">{d.refunds.map((r) => <li key={r.id} className="credit"><span>Refund {money(r.amount_kobo)} · {shortDate(r.refunded_on)}{r.voided_at === null ? '' : ' · Removed'}</span>
            {r.voided_at === null && !off && o.status !== 'cancelled' && <Simple title="Remove refund" action="Remove refund" confirm="Yes, remove" words="The refund stays in the history." done="Refund removed." call={(reason) => send('void_sm_refund', { refund_id: r.id, expected_version: o.version, reason })} />}</li>)}</ul>
          <ul className="plain-list">{d.moves.map((m) => <MoveRow key={m.id} o={o} m={m} others={others.data ?? []} />)}</ul>
        </Work>
      </div>
      <div className="columns">
        <InvoicePanel o={o} d={d} />
        <Work title="Delivery">
          <Facts rows={[['Delivery date', o.delivery_date === null ? 'Not set' : shortDate(o.delivery_date)], ['Delivered on', o.delivered_on === null ? (o.status === 'cancelled' ? 'None' : 'Not yet') : shortDate(o.delivered_on)], ['Received by', o.received_by ?? (o.status === 'cancelled' ? 'None' : 'Not yet')], ['Branch', `${o.branch_address ?? ''} · ${phoneShown(o.branch_phone)}`]]} />
        </Work>
      </div>
      <div className="columns">
        <Work title="Distributor share">
          {o.distributor_id === null ? <p>No distributor on this order.</p> : <>
            <Facts rows={[['Distributor', <Link key="d" to={`/distributors/${o.distributor_id}`}>{o.distributor_name}</Link>], ['Margin', money(o.margin_kobo)], ['Their part of delivery', money(o.distributor_part_kobo)], ['Share', money(o.share_kobo)],
              ['Status', <Badge key="s" words={`${shareLabel(o).words}${o.share_status === 'forfeited' && o.forfeit_cause !== null ? ` (${causeWords[o.forfeit_cause]})` : ''}${o.share_status === 'adjusted' ? ` · ${money(o.share_owed_kobo)} next payout` : ''}`} look={shareLabel(o).look} />]]} />
            {d.settlements.map((s) => <div key={s.id} className="credit">
              <span>{settledWords(s)} on {lagosDay(s.at)}: {s.note}{s.undone_at === null ? '' : ` · Undone on ${lagosDay(s.undone_at)}: ${s.undo_reason ?? ''}`}</span>
              {s.undone_at === null && <UndoSettlement o={o} s={s} />}
            </div>)}
            {(o.share_status === 'due' || o.share_status === 'adjusted') && <SettleOutside o={o} />}
          </>}
        </Work>
        <Work title="Delivery charge">
          <p>Delivery charge (Charis's cost, not on the invoice) {money(o.delivery_charge_kobo)}{o.distributor_id === null ? '' : ` · Distributor carries ${money(o.distributor_part_kobo)}`}</p>
          {!paidOut && !settled && !off && o.status !== 'cancelled' && <Charge o={o} />}
        </Work>
      </div>
      <Work title="History">
        <ul className="plain-list">{d.events.map((e) => <li key={e.id} className="event"><strong>{eventTitle(e.type)}</strong><span className="muted">{lagosTime(e.at)} · {name(e.actor_id)}</span>{typeof e.data['reason'] === 'string' && <span>{e.data['reason']}</span>}</li>)}</ul>
      </Work>
    </>
  )
}

export const SmOrderPage = (): ReactElement => {
  const { id = '' } = useParams()
  const order = useSmOrder(id)
  const detail = useSmOrderDetail(id)
  return (
    <Load query={order}>
      {(o) => o === null ? <Page title="Order not found"><Work><p>Check the address.</p></Work></Page> : (
        <Page title={o.invoice_number}>
          <SmNav />
          <Load query={detail}>{(d) => <>
            {o.version !== d.version && (
              <div className="panel panel-waiting">
                <p role="status">The order changed while loading. Refresh its details before you confirm delivery or a return.</p>
                <button type="button" className="button button-secondary" disabled={order.isFetching || detail.isFetching}
                  onClick={() => { void order.refetch(); void detail.refetch() }}>Refresh order details</button>
              </div>
            )}
            <Body key={o.id} o={o} d={d} />
          </>}</Load>
        </Page>
      )}
    </Load>
  )
}
