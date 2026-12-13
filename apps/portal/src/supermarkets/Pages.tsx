import { noConnection, tooMany, tooManyTries } from '@charis/shared/auth/messages'
import { Badge } from '@charis/shared/components/Badge'
import { Field } from '@charis/shared/components/Field'
import { call, NotAllowed, Refused } from '@charis/shared/lib/call'
import { isAuthApiError } from '@supabase/supabase-js'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState, type ReactElement, type SubmitEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { z } from 'zod'
import { db } from '../auth/client'
import { useResetLink } from '../auth/resetLink'
import { Load } from '../data/Load'
import { Page } from '../layout/Page'
import { paidBy, short, shareWords, useBranches, useLinked, usePayoutAccount, usePayoutLines, usePayouts, usePhoneUnconfirmed, shortAt, useSettlements, useShares, useVoidedPayouts, type PayoutAccount } from './data'
import { payoutDraftLifetimeMs, removePayoutDraft, restorePayoutDraft, savePayoutDraft } from './draft'
import { counted, dueDetail, dueOf, howCharisPays, naira, netOf, placeName } from './words'

const PhoneWaiting = (): ReactElement | null => {
  const unconfirmed = usePhoneUnconfirmed()
  const shares = useShares()
  const due = (shares.data ?? []).some((s) => s.share_status === 'due')
  if (unconfirmed.data !== true || !due) return null
  return <div className="panel panel-waiting" role="status">Charis will keep calling your previous number until our team has checked your new one. We'll email you when it's confirmed.</div>
}

const NoAccount = (): ReactElement | null => {
  const account = usePayoutAccount()
  const shares = useShares()
  if (account.data !== null || shares.data === undefined || netOf(dueOf(shares.data)) <= 0) return null
  return <div className="panel panel-waiting" role="status">Add your payout account under <Link to="/profile">Profile</Link> so Charis can pay you.</div>
}

const Failed = ({ retry }: Readonly<{ retry: () => void }>): ReactElement => (
  <div className="panel panel-error" role="alert">{noConnection} <button type="button" className="button button-secondary" onClick={retry}>Try again</button></div>
)

export const MySupermarkets = (): ReactElement => {
  const linked = useLinked(true)
  const shares = useShares()
  const branches = useBranches()
  const payouts = usePayouts()
  const [shop, setShop] = useState('')
  if (linked.data === false) return <Navigate to="/" replace />
  return (
    <Page title="My supermarkets">
      <h1>My supermarkets</h1>
      <p>Shops Charis supplies through you, and what you earn</p>
      <NoAccount />
      <PhoneWaiting />
      <Load query={shares}>
        {(list) => {
          const waiting = list.filter((s) => s.share_status === 'pending')
          const due = dueOf(list)
          const line = dueDetail(due)
          const outside = list.reduce((sum, s) => sum + s.settled_outside_kobo, 0)
          return (
            <div className="cards">
              <section className="card stack"><h2>Waiting for the supermarket</h2><strong>{naira(waiting.reduce((sum, s) => sum + s.share_kobo, 0))}</strong><span>{counted(waiting.length, 'order')}</span></section>
              <section className="card stack"><h2>Due to you</h2><strong>{naira(netOf(due))}</strong><span>{counted(due.count, 'order')}</span>
                {line !== null && <span>{line}</span>}</section>
              <section className="card stack"><h2>Paid to you</h2>
                <Load query={payouts}>{(paid) => <><strong>{naira(paid.reduce((sum, p) => sum + p.total_kobo, 0))}</strong><span>{counted(paid.length, 'payout')}</span></>}</Load>
                {outside > 0 && <span>Also {naira(outside)} settled outside the site</span>}</section>
            </div>
          )
        }}
      </Load>
      <p className="muted">{howCharisPays}</p>
      <h2>Your shops</h2>
      <Load query={branches}>
        {(list) => list.length === 0 ? <p className="muted">No shop is linked to you.</p> : (
          <div className="tabs shop-filter" role="group" aria-label="Filter by shop">
            <button type="button" aria-pressed={shop === ''} onClick={() => { setShop('') }}>All shops</button>
            {list.map((b) => <button key={b.outlet_id} type="button" aria-pressed={shop === b.outlet_id} onClick={() => { setShop(b.outlet_id) }}>{placeName(b.account_name, b.branch_name, b.branch_label)} · {[b.town, b.state].filter((x) => x !== null).join(', ')} · {counted(b.order_count, 'order')}</button>)}
          </div>
        )}
      </Load>
      <h2>Orders</h2>
      <Load query={shares}>
        {(list) => {
          const shown = list.filter((s) => shop === '' || s.outlet_id === shop)
          const delivery = (x: typeof shown[number]): string => x.delivered_on === null ? (x.delivery_status === 'cancelled' ? 'Cancelled' : x.delivery_date === null ? 'Not delivered yet' : `Delivery ${short(x.delivery_date)}`) : `Delivered ${short(x.delivered_on)}`
          const paid = ({ unpaid: 'Unpaid', part_paid: 'Part paid', paid: 'Paid', written_off: 'Not paid', cancelled: 'Cancelled' } as const)
          return shown.length === 0 ? <p className="muted">No orders yet. Charis will show orders here when it delivers to a shop linked to you.</p> : (
            <section className="card sm-card" aria-label="Orders">
              <table className="table table-cards sm-orders">
                <thead><tr><th scope="col">Order</th><th scope="col" className="card-hide">Delivery</th><th scope="col" className="card-hide">Payment</th><th scope="col" className="num card-hide">Invoice</th><th scope="col" className="num">Your share</th><th scope="col">Status</th></tr></thead>
                <tbody>
                  {shown.map((x) => (
                    <tr key={x.order_id}>
                      <td><strong>{x.invoice_number}</strong><span className="second-line">{placeName(x.account_name, x.branch_name, x.branch_label)}</span><span className="card-line">{delivery(x)} · {paid[x.payment_status]} · invoice {naira(x.invoice_total_kobo)} · your share {naira(x.share_kobo)}</span></td>
                      <td className="card-hide">{delivery(x)}</td>
                      <td className="card-hide">{paid[x.payment_status]}</td>
                      <td className="num card-hide">{naira(x.invoice_total_kobo)}</td>
                      <td className="num"><strong>{naira(x.share_kobo)}</strong><span className="second-line">Margin {naira(x.margin_kobo)} · your part of delivery −{naira(x.delivery_part_kobo)}{x.part_limited ? ' (limited to your margin)' : ''}</span></td>
                      <td className="card-status"><strong>{shareWords(x)}</strong>{x.distributor_reason !== null && (x.share_status === 'adjusted' || x.share_status === 'pending' || x.share_status === 'due') ? <span className="second-line">{x.distributor_reason}</span> : null}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )
        }}
      </Load>
    </Page>
  )
}

export const MyPayouts = (): ReactElement => {
  const linked = useLinked(true)
  const payouts = usePayouts()
  const lines = usePayoutLines()
  const voided = useVoidedPayouts()
  const settled = useSettlements()
  if (linked.data === false) return <Navigate to="/" replace />
  return (
    <Page title="Payouts">
      <h1>Payouts</h1>
      <NoAccount />
      <Load query={payouts}>
        {(list) => list.length === 0 ? <p className="muted">No payouts yet.</p> : (
          <section className="card sm-card" aria-label="Payouts">
            <table className="table table-cards sm-payouts">
              <thead><tr><th scope="col">Paid on</th><th scope="col" className="num">Amount</th><th scope="col" className="card-hide">Reference</th><th scope="col"><span className="visually-hidden">What this covered</span></th></tr></thead>
              <tbody>
                {list.map((p) => (
                  <tr key={p.id} className="payout-row">
                    <td><strong>{short(p.paid_on)}</strong><span className="second-line">{paidBy(p)}</span><span className="card-line">{naira(p.total_kobo)} · {p.reference ?? 'No reference'}</span></td>
                    <td className="num"><strong>{naira(p.total_kobo)}</strong></td>
                    <td className="card-hide">{p.reference ?? 'No reference'}</td>
                    <td className="card-status">
                      <details><summary>What this covered</summary>
                        <Load query={lines}>
                          {(all) => <ul>{all.filter((l) => l.payout_id === p.id).map((l) => <li key={l.order_id}>{l.invoice_number}{l.branch_name === null ? '' : ` (${l.branch_name})`}: {naira(l.amount_kobo)}{l.reason === null ? '' : ` · ${l.reason}`}</li>)}</ul>}
                        </Load>
                      </details>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
      </Load>
      {settled.data === undefined && settled.isError && !settled.isFetching && <><h2>Settled outside the site</h2><Failed retry={() => { void settled.refetch() }} /></>}
      {(settled.data ?? []).length > 0 && <>
        <h2>Settled outside the site</h2>
        <p className="muted">Charis settled these with you another way. They are not due to you, and nothing comes off a payout for them.</p>
        <ul className="card row-list">
          {(settled.data ?? []).map((x) => (
            <li key={x.id} className="row-item">
              <strong>{x.amount_kobo > 0 ? `Share of ${naira(x.amount_kobo)}` : `Adjustment of ${naira(-x.amount_kobo)}`} · {x.invoice_number}{x.branch_name === null ? '' : ` (${x.branch_name})`}</strong>
              <span>Settled outside the site on {shortAt(x.settled_at)}{x.payout_paid_on === null ? '' : `. This was recorded as a payout dated ${short(x.payout_paid_on)}`}</span>
            </li>
          ))}
        </ul>
      </>}
      {voided.data === undefined && voided.isError && !voided.isFetching && <><h2>Voided payouts</h2><Failed retry={() => { void voided.refetch() }} /></>}
      {(voided.data ?? []).length > 0 && <>
        <h2>Voided payouts</h2>
        <p className="muted">Charis withdrew these payouts. The shares they covered are shown again under My supermarkets.</p>
        <ul className="card row-list">
          {(voided.data ?? []).map((p) => (
            <li key={p.id} className="row-item">
              <strong>{p.part_settled ? naira(p.total_kobo) : <s>{naira(p.total_kobo)}</s>} · {short(p.paid_on)} · <Badge words="Voided" look="cancelled" /></strong>
              <span>{p.reference ?? 'No reference'} · {paidBy(p)}</span>
              <span>Reason: {p.void_reason ?? 'Not given'}</span>
              {p.part_settled && <span>{p.settled_kobo > 0 ? `${naira(p.settled_kobo)} of this is` : 'Part of this payout is'} still settled outside the site (listed above), so only the rest is shown again under My supermarkets.</span>}
            </li>
          ))}
        </ul>
      </>}
    </Page>
  )
}

const banks = ['Access Bank', 'Citibank', 'Ecobank', 'Fidelity Bank', 'First Bank', 'FCMB', 'Globus Bank', 'GTBank', 'Jaiz Bank', 'Keystone Bank', 'Kuda', 'Moniepoint', 'OPay', 'PalmPay', 'Polaris Bank', 'Providus Bank', 'Stanbic IBTC', 'Standard Chartered', 'Sterling Bank', 'SunTrust Bank', 'Titan Trust Bank', 'Union Bank', 'UBA', 'Unity Bank', 'Wema Bank', 'Zenith Bank'] as const

const resultSchema = z.object({ result: z.string(), version: z.number().nullable().optional() })

export const PayoutAccountCard = ({ email }: Readonly<{ email: string }>): ReactElement => {
  const client = useQueryClient()
  const account = usePayoutAccount()
  const [restored] = useState(() => restorePayoutDraft(email))
  const kept = restored?.entries ?? null
  const draftStart = useRef(restored?.savedAt ?? null)
  const [bank, setBank] = useState(kept?.bank ?? '')
  const [otherBank, setOtherBank] = useState(kept?.otherBank ?? '')
  const bankName = bank === 'other' ? otherBank.trim() : bank
  const [name, setName] = useState(kept?.name ?? '')
  const [number, setNumber] = useState(kept?.number ?? '')
  const [password, setPassword] = useState('')
  const [asking, setAsking] = useState(kept?.confirming === true)
  useEffect(() => {
    if (bank === '' && otherBank === '' && name === '' && number === '' && !asking) {
      draftStart.current = null
      removePayoutDraft(email)
      return
    }
    const now = Date.now()
    draftStart.current ??= now
    const age = now - draftStart.current
    if (age < 0 || age >= payoutDraftLifetimeMs) {
      if (restorePayoutDraft(email) === null) removePayoutDraft(email)
      return
    }
    savePayoutDraft(email, { bank, otherBank, name, number, confirming: asking }, draftStart.current)
  }, [asking, email, bank, otherBank, name, number])
  const reset = useResetLink(email)
  const [changing, setChanging] = useState(kept !== null)
  const [errors, setErrors] = useState<Readonly<Record<string, string>>>({})
  const saved: PayoutAccount | null = account.data ?? null
  const save = useMutation({
    mutationFn: async () => {
      const signed = await db.auth.signInWithPassword({ email, password })
      if (signed.error !== null) { if (isAuthApiError(signed.error) && signed.error.code === 'invalid_credentials') return 'wrong_password'; throw signed.error }
      const reply = await call(db, resultSchema, 'set_payout_account', { bank: bankName, name, number, expected_version: saved?.version ?? null })
      return reply.result
    },
    onSuccess: async (result) => {
      if (result === 'wrong_password') { setErrors({ password: 'That is not your password.' }); return }
      setPassword('')
      setAsking(false)
      if (result === 'done') { removePayoutDraft(email); setBank(''); setOtherBank(''); setName(''); setNumber(''); setChanging(false) }
      await client.invalidateQueries()
    },
    onError: (error) => { if (error instanceof Refused) setErrors(Object.fromEntries(Object.entries(error.fields).map(([field, code]) => [field === 'bank' && bank === 'other' ? 'other' : field, code === 'too_long' ? 'This is too long. Shorten it.' : code === 'required' ? 'Fill this in.' : code === 'invalid' ? 'Check this.' : code]))) },
  })
  const check = (): boolean => {
    const bad = { ...(bank === '' ? { bank: 'Choose your bank.' } : bank === 'other' && otherBank.trim() === '' ? { other: 'Type your bank\'s name.' } : {}), ...(name.trim() === '' ? { name: 'Enter the account name.' } : {}), ...(/^\d{10}$/.test(number.replace(/\s/g, '')) ? {} : { number: 'Enter the 10-digit account number.' }) }
    setErrors(bad)
    return Object.keys(bad).length === 0
  }
  return (
    <section className="card stack">
      <h2>Payout account</h2>
      <p className="muted">Charis pays your earnings into this account. Before paying, Charis phones you on the number you gave when you joined (or the one you've confirmed with Charis since) to check it.</p>
      <Load query={account}>
        {(a) => a === null ? <p>No payout account yet.</p> : <><p><strong>{a.bank_name}</strong> · {a.account_name} · ••••{a.account_number.slice(-4)}</p><p className="muted">Last changed {new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(a.changed_at))}</p>
          {a.phone_unconfirmed && <div className="panel panel-waiting" role="status">Charis will keep calling your previous number until our team has checked your new one. We'll email you when it's confirmed.</div>}</>}
      </Load>
      {account.data !== undefined && saved !== null && !changing && <button type="button" className="button button-secondary button-start" onClick={() => { save.reset(); setChanging(true) }}>Change payout account</button>}
      {account.data !== undefined && (saved === null || changing) && <form className="form" noValidate onSubmit={(event: SubmitEvent) => { event.preventDefault(); if (check()) setAsking(true) }}>
        <Field label="Bank" size="m" error={errors['bank']}>{(props) => <select {...props} value={bank} onChange={(event) => { setBank(event.target.value) }}><option value="">Choose your bank</option>{banks.map((b) => <option key={b} value={b}>{b}</option>)}<option value="other">Another bank (type its name)</option></select>}</Field>
        {bank === 'other' && <Field label="Bank name" size="m" error={errors['other']}>{(props) => <input {...props} autoComplete="off" value={otherBank} onChange={(event) => { setOtherBank(event.target.value) }} />}</Field>}
        <Field label="Account name" error={errors['name']}>{(props) => <input {...props} autoComplete="off" value={name} onChange={(event) => { setName(event.target.value) }} />}</Field>
        <Field label="Account number (10 digits)" size="s" error={errors['number']}>{(props) => <input {...props} inputMode="numeric" autoComplete="off" value={number} onChange={(event) => { setNumber(event.target.value) }} />}</Field>
        {kept !== null && <p className="panel panel-neutral" role="status">We kept the payout account you were typing on this device. Check it, then save it.</p>}
        <p className="muted">Charis will phone you to confirm this account before paying.</p>
        {!asking && <button data-bottom-cta type="submit" className="button">{saved === null ? 'Save payout account' : 'Change payout account'}</button>}
        {asking && (
          <div className="confirm" role="group" aria-label="Confirm your payout account">
            <p>Save {bankName}, {name}, account number ending {number.replace(/\s/g, '').slice(-4)}? To protect your money, sign in again first.</p>
            <p><button type="button" className="button-link" disabled={reset.isPending} onClick={() => { reset.mutate() }}>Forgot it? Email me a reset link</button></p>
            {reset.isSuccess && <p className="panel panel-neutral" role="status">We've emailed a reset link to {email}. Open it on this device and set a new password: what you typed here is kept for up to 1 hour from when you started typing.</p>}
            {reset.isError && <p className="panel panel-error" role="alert">{tooManyTries(reset.error) ? tooMany : noConnection} What you typed is kept.</p>}
            <Field label="Your password" size="m" error={errors['password']}>{(props) => <input {...props} type="password" autoComplete="current-password" value={password} onChange={(event) => { setPassword(event.target.value) }} />}</Field>
            <div className="actions">
              <button type="button" className="button" disabled={save.isPending || password === ''} onClick={() => { setErrors({}); save.mutate() }}>Yes, save</button>
              <button type="button" className="button button-secondary" disabled={save.isPending} onClick={() => { removePayoutDraft(email); setBank(''); setOtherBank(''); setName(''); setNumber(''); setAsking(false); setChanging(false) }}>Go back</button>
            </div>
          </div>
        )}
        {save.data === 'stale' && <div className="panel panel-waiting" role="status">Your payout account was already changed. Check the details above. Nothing was saved.</div>}
        {save.isError && save.error instanceof NotAllowed && <div className="panel panel-error" role="alert">Sign in again to save this. What you typed is kept.</div>}
        {save.isError && !(save.error instanceof NotAllowed) && !(save.error instanceof Refused) && <div className="panel panel-error" role="alert">{tooManyTries(save.error) ? tooMany : isAuthApiError(save.error) ? 'We couldn\'t sign you in just now. Try again in a few minutes, or reset your password.' : noConnection} What you typed is kept.</div>}
      </form>}
      {save.data === 'done' && !changing && <div className="panel panel-success" role="status">Payout account saved. We've emailed you to confirm the change.</div>}
    </section>
  )
}
