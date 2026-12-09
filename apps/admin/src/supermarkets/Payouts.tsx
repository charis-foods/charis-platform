import { Badge } from '@charis/shared/components/Badge'
import { Confirm } from '@charis/shared/components/Confirm'
import { CopyButton } from '@charis/shared/components/CopyButton'
import { addDays, lagosDay, shortDate, today } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import { useId, useState, type ReactElement } from 'react'
import { Link, useParams } from 'react-router-dom'
import { kobo } from '../ui/check'
import { DateInput, MoneyInput, SelectInput, TextInput, Tick } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { Page, Work } from '../ui/Page'
import { branchName, causeWords, forgetKey, keyFor, readBack, send, shareLabel, useSmChecks, useSmCloses, useSmDistributorBranches, useSmDistributorOrders, useSmPayoutAccount, useSmPayoutRow, useSmPayoutRows, useSmPayouts, useSmRestoreCandidates, useSmUnassigned, type SmClose, type SmOrder, type SmPayout, type SmPayoutRow , type SmPayoutAccount} from './data'
import { fieldError, useRun } from './run'
import { SmNav } from './SmNav'

const PayoutCheck = (): ReactElement => {
  const checks = useSmChecks()
  const last = checks.data?.[0]
  const [from, setFrom] = useState(last === undefined ? addDays(today(), -7) : last.period_to)
  const [to, setTo] = useState(today())
  const [matched, setMatched] = useState('')
  const [note, setNote] = useState('')
  const run = useRun('Payout check recorded.')
  return (
    <Work title="Payout check">
      <p className="muted">Once a week, compare the bank statement with the recorded payouts. A bank payment to a distributor with no payout here: record it as a payout, or note it and follow it up.</p>
      {last !== undefined && <p>Last check {lagosDay(last.done_at)} ({shortDate(last.period_from)} to {shortDate(last.period_to)}, {last.matched} matched)</p>}
      <div className="search">
        <DateInput label="From" value={from} change={setFrom} />
        <DateInput label="To" max={today()} value={to} change={setTo} error={fieldError(run.errors, 'period')} />
        <TextInput label="Payouts matched" mode="numeric" value={matched} change={setMatched} error={fieldError(run.errors, 'matched')} />
      </div>
      <TextInput label="Bank payments with no payout (if any)" value={note} change={setNote} />
      {run.panel}
      <button type="button" className="button button-secondary" disabled={run.busy}
        onClick={() => { run.go(() => send('record_payout_check', { period_from: from, period_to: to, matched: /^\d+$/.test(matched) ? Number(matched) : -1, note: note === '' ? null : note })) }}>Record this week's check</button>
    </Work>
  )
}

export const Payouts = (): ReactElement => {
  const rows = useSmPayoutRows()
  return (
    <Page title="Distributor payouts">
      <SmNav />
      <Work>
        <Load query={rows}>
          {(list) => list.filter((r) => r.approval_status === 'approved').length === 0 ? <p className="muted">No linked distributor has earned a share yet.</p> : (
            <ul className="plain-list">
              {list.filter((r) => r.approval_status === 'approved').map((r) => (
                <li key={r.distributor_id}>
                  <Link className="row-link" to={`/supermarkets/payouts/${r.distributor_id}`}>
                    <strong>{r.business_name}</strong>
                    <span>Due {money(r.due_kobo)} · Pending {money(r.pending_kobo)} · Adjustments {money(r.adjustments_kobo)} · <strong>Payable now {money(r.payable_kobo)}</strong></span>
                    <span className="muted">{r.last_paid_on === null ? 'No payout yet' : `Last payout ${shortDate(r.last_paid_on)}`}</span>
                    {changed(r).map((w) => <span key={w} className="badge">{w}</span>)}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Load>
      </Work>
      <PayoutCheck />
    </Page>
  )
}

const changed = (r: SmPayoutRow): readonly string[] => {
  const since = r.last_recorded_at ?? ''
  return [
    ...(r.account_changed_at !== null && r.account_changed_at > since ? [`Payout account changed ${lagosDay(r.account_changed_at)}`] : []),
    ...(r.phone_changed_at !== null && r.phone_changed_at > since ? [`Phone changed ${lagosDay(r.phone_changed_at)}`] : []),
  ]
}

const TrustPhone = ({ row }: Readonly<{ row: SmPayoutRow }>): ReactElement => {
  const [phone, setPhone] = useState('')
  const [how, setHow] = useState('')
  const [reason, setReason] = useState('')
  const run = useRun('Number trusted. We\'ve emailed them.')
  return (
    <details className="action">
      <summary>{row.trusted_phone === null ? 'Trust number' : 'Trust new number'}</summary>
      <div className="form">
        <TextInput label="Number" type="tel" value={phone} change={setPhone} error={fieldError(run.errors, 'phone')} />
        <SelectInput label="How it was checked" value={how} change={setHow} options={[['', 'Choose how'], ['called_trusted', 'Called the trusted number'], ['in_person', 'In person'], ['video', 'By video']]} error={fieldError(run.errors, 'check_method')} />
        <TextInput label="Reason" value={reason} change={setReason} error={fieldError(run.errors, 'reason')} />
        {run.panel}
        <Confirm action="Trust this number" confirm="Yes, trust it" busy={run.busy} check={() => true}
          run={() => { run.go(() => send('trust_distributor_phone', { distributor_id: row.distributor_id, phone, check_method: how, reason, expected_version: row.distributor_version })) }}>
          <p>We'll email them that Charis will now call this number.</p>
        </Confirm>
      </div>
    </details>
  )
}

type Pick = Readonly<Record<string, boolean>>
type PayoutRequest = { distributor_id: string; lines: { order_id: string; amount: number }[]; phone_called: string | null; phone_confirmed: boolean; account_version_paid: number | null; account_typed: { bank_name: string; account_name: string; account_number: string } | null; paid_on: string; method: string; reference: string | null }

const unpaid = (o: SmOrder, closed: boolean): number => (o.share_owed_kobo > 0 ? o.share_owed_kobo : closed && o.share_status === 'forfeited' && o.written_off_at === null && o.received_kobo >= o.invoice_total_kobo ? Math.max(o.share_kobo - o.paid_out_kobo - o.settled_kobo, 0) : 0)

export const RecordPayout = ({ distributor, row, orders, closed = false }: Readonly<{ distributor: string; row: SmPayoutRow | null; orders: readonly SmOrder[]; closed?: boolean }>): ReactElement => {
  const account = useSmPayoutAccount(distributor)
  const due = orders.filter((o) => unpaid(o, closed) > 0)
  const allAdjustments = orders.filter((o) => o.share_owed_kobo < 0)
  const [picked, setPicked] = useState<Pick>({})
  const [held, setHeld] = useState<Pick>({})
  const adjustments = allAdjustments.filter((o) => held[o.id] !== true)
  const [on, setOn] = useState(today())
  const [method, setMethod] = useState('transfer')
  const [reference, setReference] = useState('')
  const [called, setCalled] = useState('')
  const [ticked, setTicked] = useState(false)
  const [typed, setTyped] = useState({ bank_name: '', account_name: '', account_number: '' })
  const run = useRun('Payout recorded. We\'ve emailed the distributor.')
  const chosen = due.filter((o) => picked[o.id] !== false)
  const shares = chosen.reduce((sum, o) => sum + unpaid(o, closed), 0)
  const less = adjustments.reduce((sum, o) => sum + o.share_owed_kobo, 0)
  const total = shares + less
  const tooBig = allAdjustments.length > 0 && shares + allAdjustments.reduce((sum, o) => sum + o.share_owed_kobo, 0) <= 0
  const live = account.data ?? null
  const [pinned, setPinned] = useState<SmPayoutAccount | 'typed' | null>(null)
  const [other, setOther] = useState(false)
  const known = pinned === 'typed' ? (other ? live : null) : pinned ?? live
  const saved = other ? null : known
  const [snap, setSnap] = useState<Readonly<{ request: PayoutRequest; bank: string; lastFour: string }> | null>(null)
  const [calledMissing, setCalledMissing] = useState(false)
  const [tickMissing, setTickMissing] = useState(false)
  const [nothing, setNothing] = useState(false)
  const clearCall = (): void => { setTicked(false); setPinned(null) }
  const changeAccount = (v: boolean): void => { setOther(v); clearCall() }
  const changeTyped = (field: keyof typeof typed, value: string): void => {
    setTyped({ ...typed, [field]: value })
    if (live !== null) setOther(true)
    clearCall()
  }
  const request = (): PayoutRequest => ({
    distributor_id: distributor, lines: [...chosen.map((o) => ({ order_id: o.id, amount: unpaid(o, closed) })), ...adjustments.map((o) => ({ order_id: o.id, amount: o.share_owed_kobo }))],
    phone_called: called === '' ? null : called, phone_confirmed: ticked, account_version_paid: saved?.version ?? null, account_typed: saved === null ? { ...typed } : null, paid_on: on, method, reference: reference === '' ? null : reference,
  })
  const checkedAccount = saved ?? typed
  return (
    <div className="stack">
      <Work title="Payout account">
        {!account.isSuccess && pinned !== 'typed' ? <p className={account.isError ? 'panel panel-error' : 'muted'} role="status">{account.isError ? 'We couldn\'t load the payout account. Reload the page before recording.' : 'Loading the payout account…'}</p> : saved === null ? <>
          {known === null ? <p className="panel panel-waiting">{row?.business_name ?? 'This distributor'} hasn't added a payout account. They add it in the portal under Profile. If you have already paid, type the account you sent it to.</p>
            : <Tick checked={other} change={changeAccount}>I paid a different account from the one saved ({known.bank_name} ••••{known.account_number.slice(-4)})</Tick>}
          {known !== null && <p className="muted">Type the account the money actually went to.</p>}
          <TextInput label="Bank" value={typed.bank_name} change={(v) => { changeTyped('bank_name', v) }} error={fieldError(run.errors, 'account_typed.bank_name')} />
          <TextInput label="Account name" value={typed.account_name} change={(v) => { changeTyped('account_name', v) }} error={fieldError(run.errors, 'account_typed.account_name')} />
          <TextInput label="Account number" mode="numeric" value={typed.account_number} change={(v) => { changeTyped('account_number', v) }} error={fieldError(run.errors, 'account_typed.account_number')} />
        </> : <>
          <CopyButton label={`Copy bank: ${saved.bank_name}`} value={saved.bank_name} />
          <CopyButton label={`Copy account name: ${saved.account_name}`} value={saved.account_name} />
          <CopyButton label={`Copy account number: ${saved.account_number}`} value={saved.account_number} />
          <p className="muted">Entered by the distributor on {lagosDay(saved.changed_at)}</p>
          {row !== null && (row.last_recorded_at === null || saved.changed_at > row.last_recorded_at) && <p className="panel panel-waiting">This account was changed on {lagosDay(saved.changed_at)}. Confirm the new one by phone before paying.</p>}
          <Tick checked={other} change={changeAccount}>I paid a different account</Tick>
        </>}
      </Work>
      <Work title="Shares due">
        {due.length === 0 ? <p className="muted">Nothing is due.</p> : due.map((o) => (
          <Tick key={o.id} checked={picked[o.id] !== false} change={(v) => { setPicked({ ...picked, [o.id]: v }) }}>{o.invoice_number} · {o.account_name} · invoice {money(o.invoice_total_kobo)} · share {money(unpaid(o, closed))}</Tick>
        ))}
        {allAdjustments.length > 0 && <>
          <h3>Adjustments (come off this payout)</h3>
          {tooBig && <p className="panel panel-waiting" role="status">The adjustments are larger than the shares due, so nothing is paid until more shares are due.</p>}
          <p className="muted">Untick an adjustment only if the money was already sent without it. It then waits for a later payout.</p>
          {allAdjustments.map((o) => <Tick key={o.id} checked={held[o.id] !== true} change={(v) => { setHeld({ ...held, [o.id]: !v }) }}>Take off {o.invoice_number}: {money(o.share_owed_kobo)}{o.distributor_reason === null ? '' : ` · ${o.distributor_reason}`}</Tick>)}
          <p className="muted">Settled one outside the site? Open its order and use Settle outside the site: {allAdjustments.map((o, n) => <span key={o.id}>{n > 0 ? ', ' : ''}<Link to={`/supermarkets/orders/${o.id}`}>{o.invoice_number}</Link></span>)}.</p>
        </>}
        <p aria-live="polite"><strong>Payout: {money(shares)}{less < 0 ? ` − ${money(-less)}` : ''} = {money(Math.max(total, 0))}</strong></p>
        {total > 0 && <CopyButton label={`Copy amount: ${money(total)}`} value={(total / 100).toFixed(2)} />}
      </Work>
      <Work title="Record payout">
        <p>Pay from the bank first, then record exactly what you sent.</p>
        {row !== null && row.last_paid_on !== null && <p className="panel panel-waiting">Last recorded payout to {row.business_name}: {shortDate(row.last_paid_on)}, {money(row.last_total_kobo ?? 0)}. Check the bank before sending again.</p>}
        {row !== null && (row.trusted_phone === null
          ? <p className="panel panel-waiting">Charis hasn't confirmed a number for {row.business_name} yet. Check their number another way and use Trust number. A payout already sent can still be recorded.</p>
          : <p>Call {row.trusted_phone} (the number Charis trusts).{row.phone !== row.trusted_phone ? ` Their phone was changed to ${row.phone}. Call the trusted number, not the new one. If they really have a new phone, check it another way and use Trust new number.` : ''}</p>)}
        {row !== null && <TrustPhone row={row} />}
        <DateInput label="Date paid" max={today()} value={on} change={setOn} error={fieldError(run.errors, 'paid_on')} />
        <SelectInput label="Method" value={method} change={setMethod} options={[['transfer', 'Bank transfer'], ['cash', 'Cash'], ['cheque', 'Cheque']]} />
        <TextInput label="Bank reference" value={reference} change={setReference} />
        <TextInput label="Number you called" type="tel" value={called} change={(v) => { setCalled(v); setCalledMissing(false); clearCall() }} error={calledMissing ? 'Enter the number you called.' : undefined} />
        {(account.isSuccess || pinned !== null) && <Tick checked={ticked} change={(v) => { setTicked(v); setTickMissing(false); setPinned(v ? saved ?? 'typed' : null) }} error={tickMissing ? 'Phone them and tick this before recording.' : undefined}>I phoned {row?.business_name ?? 'the distributor'} on {called === '' ? '…' : called} and confirmed this account</Tick>}
        {pinned !== null && pinned !== 'typed' && live !== null && live.version !== pinned.version && <p className="panel panel-waiting" role="status">The distributor changed their payout account after you phoned them. You are recording the payout to {pinned.bank_name} ••••{pinned.account_number.slice(-4)}, the one you phoned about.</p>}
        {fieldError(run.errors, 'lines') !== undefined && <p className="field-error">{fieldError(run.errors, 'lines')}</p>}
        {nothing && total <= 0 && <p className="panel panel-error" role="alert">There is nothing to pay: tick at least one due share. Adjustments alone are never paid.</p>}
        {run.panel}
        <Confirm action={`Record payout of ${money(Math.max(total, 0))}`} confirm="Yes, record it" busy={run.busy} check={() => { setCalledMissing(called.trim() === ''); setTickMissing(!ticked); setNothing(total <= 0); return total > 0 && called.trim() !== '' && ticked && (account.isSuccess || pinned === 'typed') }}
          onOpen={(open) => { setSnap(open ? { request: request(), bank: checkedAccount.bank_name, lastFour: checkedAccount.account_number.slice(-4) } : null) }}
          run={() => {
            if (snap === null) return
            const args = snap.request
            run.go(async () => {
              const outcome = await send('record_payout', { idem_key: await keyFor('sm-payout', args), ...args })
              if (readBack(outcome.kind)) await forgetKey('sm-payout', args)
              return outcome
            }, () => { setPicked({}); setHeld({}); setReference(''); setCalled(''); setTicked(false); setPinned(null); setOther(false); setTyped({ bank_name: '', account_name: '', account_number: '' }) })
          }}>
          {snap !== null && <p>{money(snap.request.lines.reduce((sum, l) => sum + l.amount, 0))} sent on {shortDate(snap.request.paid_on)} to {snap.bank} ••••{snap.lastFour}. You phoned {snap.request.phone_called ?? ''} and confirmed the account.</p>}
        </Confirm>
      </Work>
    </div>
  )
}

const correctionWords: Readonly<Record<string, string>> = {
  above_share: 'A line is more than that share still unpaid. A share is paid only once.',
  above_adjustment: 'An adjustment line is larger than what is owed back, or is not an adjustment.',
  total_not_positive: 'The corrected payout must be above ₦0.',
  no_shares: 'No share is left on this payout. To take the whole payout off, void it instead (below).',
}

const settledWords = 'An order in this payout has a settlement outside the site, so this payout cannot be corrected or voided. To change it, first undo the settlement on the order page:'

const methodWords = (p: SmPayout): string => (p.method === 'transfer' ? `Bank transfer to ${p.account_snapshot.bank_name} ••••${p.account_snapshot.account_number.slice(-4)}` : p.method === 'cash' ? 'Cash' : 'Cheque')

const PayoutRow = ({ p, orders, correction, name }: Readonly<{ p: SmPayout; orders: readonly SmOrder[]; correction: SmPayout | undefined; name: string }>): ReactElement => {
  const [amounts, setAmounts] = useState<Readonly<Record<string, string>>>(Object.fromEntries(p.lines.map((l) => [l.order_id, String(l.amount_kobo / 100)])))
  const [on, setOn] = useState(p.paid_on)
  const [method, setMethod] = useState<string>(p.method)
  const [reference, setReference] = useState(p.reference ?? '')
  const [reason, setReason] = useState('')
  const [voidReason, setVoidReason] = useState('')
  const [outcome, setOutcome] = useState<'' | 'not_received' | 'received'>('')
  const [noOutcome, setNoOutcome] = useState(false)
  const group = useId()
  const fix = useRun('Payout corrected.')
  const drop = useRun('Payout voided.')
  const amount = (text: string): number => { const negative = text.trim().startsWith('-'); const v = kobo(text.replace('-', '')) ?? 0; return negative ? -v : v }
  const unreadable = (text: string): boolean => text.trim() === '' || text.replace(/^\s*-/, '').includes('-') || (!/^[\s₦]*-?0+(?:\.0+)?\s*$/.test(text) && kobo(text.replace('-', '')) === null)
  const anyBad = p.lines.some((l) => unreadable(amounts[l.order_id] ?? ''))
  const kept = p.lines.map((l) => ({ ...l, amount: amount(amounts[l.order_id] ?? '0') })).filter((l) => l.amount !== 0)
  const removed = p.lines.filter((l) => !kept.some((k) => k.order_id === l.order_id))
  const newTotal = kept.reduce((sum, l) => sum + l.amount, 0)
  const noShares = !anyBad && !kept.some((l) => l.amount > 0)
  return (
    <li className="credit">
      <span><strong>{money(p.total_kobo)}</strong> · {shortDate(p.paid_on)} · {p.reference ?? 'no reference'} · {methodWords(p)}{p.corrects !== null ? ' · Correction' : ''}</span>
      {p.voided_at !== null && <span>{correction !== undefined ? <><Badge words="Corrected" look="cancelled" /> {correction.correct_reason ?? ''}</> : p.kept_money ? <><Badge words={p.kept_part_undone ? 'Voided: they kept part of it' : 'Voided: they kept the money'} look="cancelled" /> {p.void_reason ?? ''} ({p.kept_part_undone ? 'some shares are still settled outside the site, the rest are due again' : 'the shares are settled outside the site'}; see each order)</> : <><Badge words="Voided" look="cancelled" /> {p.void_reason ?? ''} (the distributor sees this reason)</>}</span>}
      <span className="muted">{p.lines.map((l) => `${l.invoice_number} ${money(l.amount_kobo)}${l.amount_kobo < 0 && l.reason !== null ? ` (${l.reason})` : ''}`).join(' · ')}{p.phone_number_called === null ? '' : ` · called ${p.phone_number_called}`}{p.account_changed_after_call ? ' · Account changed after the call' : ''}</span>
      {p.voided_at === null && p.has_settlement && <p className="panel panel-waiting" role="status">{settledWords} {p.lines.map((l, n) => <span key={l.order_id}>{n > 0 ? ', ' : ''}<Link to={`/supermarkets/orders/${l.order_id}`}>{l.invoice_number}</Link></span>)}.</p>}
      {p.voided_at === null && !p.has_settlement && <>
        <details className="action"><summary>Correct</summary><div className="form">
          <p className="muted">To take a share off this payout, set its amount to 0. It becomes due again.</p>
          {p.lines.map((l) => <MoneyInput key={l.order_id} label={`${orders.find((o) => o.id === l.order_id)?.invoice_number ?? l.invoice_number} amount`} value={amounts[l.order_id] ?? ''} change={(v) => { setAmounts({ ...amounts, [l.order_id]: v }) }} error={unreadable(amounts[l.order_id] ?? '') ? 'Check this: enter an amount in naira, for example 20000, or 0 to take this share off.' : noShares && l.amount_kobo > 0 ? correctionWords['no_shares'] : undefined} />)}
          <DateInput label="Date paid" max={today()} value={on} change={setOn} />
          <SelectInput label="Method" value={method} change={setMethod} options={[['transfer', 'Bank transfer'], ['cash', 'Cash'], ['cheque', 'Cheque']]} />
          <TextInput label="Bank reference" value={reference} change={setReference} />
          <TextInput label="Reason" value={reason} change={setReason} error={fieldError(fix.errors, 'reason')} />
          {fieldError(fix.errors, 'lines') !== undefined && <p className="field-error">{correctionWords[fix.errors['lines'] ?? ''] ?? 'Check the amounts.'}</p>}
          {fix.panel}
          <Confirm action="Correct payout" confirm="Yes, correct it" busy={fix.busy} check={() => !anyBad && !noShares}
            run={() => { if (anyBad || noShares) return; fix.go(() => send('correct_payout', { id: p.id, expected_version: p.version, lines: kept.map((l) => ({ order_id: l.order_id, amount: l.amount })), paid_on: on, method, reference: reference === '' ? null : reference, reason })) }}>
            <p>New total {money(newTotal)}.{removed.filter((l) => l.amount_kobo > 0).length > 0 ? ` Taken off: ${removed.filter((l) => l.amount_kobo > 0).map((l) => l.invoice_number).join(', ')} (due again).` : ''}{removed.some((l) => l.amount_kobo < 0) ? ` Adjustments left out stay owed and come off a later payout: ${removed.filter((l) => l.amount_kobo < 0).map((l) => l.invoice_number).join(', ')}.` : ''} The original stays listed as corrected.</p>
          </Confirm>
        </div></details>
        <details className="action"><summary>Void</summary><div className="form">
          <p>Void takes this payout record off. Choose what happened to this money.</p>
          <p className="muted">If an order is in two payouts, void the one {name} did not get before the one they got.</p>
          <fieldset className="field">
            <legend>What happened to this money?</legend>
            <label className="check"><input type="radio" name={group} checked={outcome === 'not_received'} aria-invalid={noOutcome && outcome === '' ? true : undefined} onChange={() => { setOutcome('not_received'); setNoOutcome(false) }} /><span>{name} did not get this money</span></label>
            <p className="muted">It never went out, or it went to someone else (recover that outside the site). Their shares become due again and can go in a later payout. We'll email them.</p>
            <label className="check"><input type="radio" name={group} checked={outcome === 'received'} aria-invalid={noOutcome && outcome === '' ? true : undefined} onChange={() => { setOutcome('received'); setNoOutcome(false) }} /><span>{name} got this money; the record was wrong</span></label>
            <p className="muted">For example the payout was recorded twice. The payout record is removed, and its shares stay settled outside the site, so they are never owed again. No email is sent.</p>
            {(noOutcome || fieldError(drop.errors, 'outcome') !== undefined) && outcome === '' && <span className="field-error">Choose what happened to this money.</span>}
          </fieldset>
          <TextInput label="Reason (the distributor sees this)" value={voidReason} change={setVoidReason} error={fieldError(drop.errors, 'reason')} />
          {drop.panel}
          <Confirm action="Void payout" confirm="Yes, void it" destructive busy={drop.busy} check={() => { setNoOutcome(outcome === ''); return outcome !== '' }}
            run={() => { if (outcome === '') return; drop.go(() => send('void_payout_outcome', { id: p.id, expected_version: p.version, reason: voidReason, outcome })) }}>
            <p>{outcome === 'received' ? `The payout record of ${money(p.total_kobo)} is removed. ${name} got this money, so its shares stay settled outside the site and are never owed again. Each order shows the settlement, which can be undone there. No email is sent.` : `It stays listed as voided, with your reason. Its shares become due again and can go in a later payout. Shares of a closed or unlinked distributor stay forfeited. We'll email ${name}.`}</p>
          </Confirm>
        </div></details>
      </>}
    </li>
  )
}

export const PayoutHistory = ({ distributor, orders, name }: Readonly<{ distributor: string; orders: readonly SmOrder[]; name: string }>): ReactElement => {
  const payouts = useSmPayouts(distributor)
  return <Work title="Earlier payouts"><Load query={payouts}>{(list) => list.length === 0 ? <p className="muted">No payouts yet.</p> : <ul className="plain-list">{list.map((p) => <PayoutRow key={p.id} p={p} orders={orders} correction={list.find((x) => x.corrects === p.id)} name={name} />)}</ul>}</Load></Work>
}

export const PayoutPage = (): ReactElement => {
  const { distributorId = '' } = useParams()
  const row = useSmPayoutRow(distributorId)
  const orders = useSmDistributorOrders(distributorId)
  return (
    <Page title="Pay a distributor">
      <SmNav />
      <Load query={row}>{(r) => <Load query={orders}>{(list) => <>
        <h2>{r?.business_name ?? 'Distributor'}</h2>
        <RecordPayout distributor={distributorId} row={r} orders={list} />
        <PayoutHistory distributor={distributorId} orders={list} name={r?.business_name ?? 'The distributor'} />
      </>}</Load>}</Load>
    </Page>
  )
}

const CloseRestore = ({ distributor, close }: Readonly<{ distributor: string; close: SmClose }>): ReactElement => {
  const branches = useSmDistributorBranches(distributor)
  const unassigned = useSmUnassigned((branches.data ?? []).map((b) => b.outlet_id))
  const candidates = useSmRestoreCandidates(close.event_id)
  const ready = branches.isSuccess && unassigned.isSuccess && candidates.isSuccess
  const ids = candidates.data ?? []
  const meanwhile = (unassigned.data ?? []).filter((o) => ids.includes(o.id))
  const missing = ready && meanwhile.length !== ids.length
  const [reason, setReason] = useState('')
  const [parts, setParts] = useState<Readonly<Record<string, string>>>({})
  const [draft, setDraft] = useState<Readonly<{ reason: string; orders: readonly Readonly<{ id: string; invoice: string; part: number }>[] }> | null>(null)
  const [tried, setTried] = useState(false)
  const run = useRun('Shares restored.')
  const partOf = (o: SmOrder): string => parts[o.id] ?? ''
  const zero = (text: string): boolean => /^[\s₦]*0+(?:\.0+)?\s*$/.test(text)
  const partBad = (o: SmOrder): boolean => partOf(o).trim() === '' || (!zero(partOf(o)) && kobo(partOf(o)) === null)
  return (
    <div className="credit">
      <p>Shares forfeited when this account closed on {lagosDay(close.at)}: {close.forfeited_count}, {money(close.forfeited_kobo)}; and {close.orders_meanwhile} orders entered while it was closed.</p>
      {!ready && <p className="muted" role="status">Loading the orders entered while it was closed…</p>}
      {missing && <p className="panel panel-waiting" role="status">The orders entered while it was closed are changing. Reload the page before restoring.</p>}
      {meanwhile.map((o) => <MoneyInput key={o.id} label={`Their part of delivery: ${o.invoice_number}`} value={partOf(o)} change={(v) => { setParts({ ...parts, [o.id]: v }) }} help={`Charge ${money(o.delivery_charge_kobo)}; margin ${money(o.margin_kobo)}. Enter 0 if they carry none.`}
        error={tried && partBad(o) ? 'Enter their part in naira, for example 5000, or 0.' : fieldError(run.errors, `parts.${o.id}`)} />)}
      <TextInput label="Reason" value={reason} change={setReason} error={fieldError(run.errors, 'reason')} />
      {run.panel}
      <Confirm action="Restore shares" confirm="Yes, restore" busy={run.busy} disabled={!ready || missing} check={() => { setTried(true); return ready && !missing && !meanwhile.some(partBad) }}
        onOpen={(open) => { setDraft(open ? { reason, orders: meanwhile.map((o) => ({ id: o.id, invoice: o.invoice_number, part: zero(partOf(o)) ? 0 : kobo(partOf(o)) ?? 0 })) } : null) }}
        run={() => { if (draft !== null) run.go(() => send('restore_forfeited_shares', { distributor_id: distributor, close_event_id: close.event_id, parts: Object.fromEntries(draft.orders.map((o) => [o.id, o.part])), reason: draft.reason, shown_orders: draft.orders.map((o) => o.id) })) }}>
        {draft !== null && <p>The distributor will be paid these shares once each supermarket has paid.{draft.orders.length > 0 ? ` ${String(draft.orders.length)} ${draft.orders.length === 1 ? 'order is' : 'orders are'} given to them: ${draft.orders.map((o) => `${o.invoice} (their part ${money(o.part)})`).join(', ')}.` : ' No other order is given to them.'}</p>}
      </Confirm>
    </div>
  )
}

const Restore = ({ distributor }: Readonly<{ distributor: string }>): ReactElement | null => {
  const closes = useSmCloses(distributor)
  const list = (closes.data ?? []).filter((c) => c.forfeited_count > 0 || c.orders_meanwhile > 0)
  if (list.length === 0) return null
  return <Work title="Restore shares">{list.map((c) => <CloseRestore key={c.event_id} distributor={distributor} close={c} />)}</Work>
}

export const DistributorSupermarkets = ({ distributor, open }: Readonly<{ distributor: string; open: boolean }>): ReactElement => {
  const orders = useSmDistributorOrders(distributor)
  const account = useSmPayoutAccount(distributor)
  const row = useSmPayoutRow(distributor)
  const branches = useSmDistributorBranches(distributor)
  return (
    <Load query={orders}>
      {(list) => (
        <div className="stack">
          <Work title="Supermarkets">
            {(branches.data ?? []).length > 0 && <p>Linked branches: {(branches.data ?? []).map((b) => branchName(b.name, b.branch_label)).join(', ')}</p>}
            {account.data !== undefined && <p>Payout account: {account.data === null ? 'not added yet' : `${account.data.bank_name} ••••${account.data.account_number.slice(-4)}, last changed ${lagosDay(account.data.changed_at)}`}</p>}
            {list.length === 0 ? <p className="muted">No supermarket orders earn for this distributor.</p> : (
              <ul className="plain-list">{list.map((o) => <li key={o.id}><Link to={`/supermarkets/orders/${o.id}`}>{o.invoice_number}</Link> · {o.account_name} · share {money(o.share_kobo)} · {shareLabel(o).words}{o.share_status === 'forfeited' && o.forfeit_cause !== null ? ` (${causeWords[o.forfeit_cause]})` : ''}</li>)}</ul>
            )}
            {open && <Link className="button button-secondary" to={`/supermarkets/payouts/${distributor}`}>Pay this distributor</Link>}
          </Work>
          {open && <Restore distributor={distributor} />}
          {!open && list.length > 0 && <details className="action"><summary>Record a payout already sent</summary><RecordPayout distributor={distributor} row={row.data ?? null} orders={list} closed /></details>}
          <PayoutHistory distributor={distributor} orders={list} name={row.data?.business_name ?? 'The distributor'} />
        </div>
      )}
    </Load>
  )
}
