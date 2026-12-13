import { noConnection } from '@charis/shared/auth/messages'
import { useFocusError } from '@charis/shared/auth/useFocusError'
import { Field } from '@charis/shared/components/Field'
import { FormRow } from '@charis/shared/components/Layout'
import { Refused } from '@charis/shared/lib/call'
import { addDays, dateWords, lagosDate, today } from '@charis/shared/lib/dates'
import { money, parseNaira } from '@charis/shared/lib/money'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useId, useState, type ReactElement, type SubmitEvent } from 'react'
import { BiCheck, BiFile, BiUpload } from 'react-icons/bi'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useAccount } from '../auth/account'
import { db } from '../auth/client'
import { attempts, type PaymentAttempt } from '../data/attempts'
import { myAttempt, submitPayment, type FullOrder } from '../data/data'
import { HowToPay, payable } from '../orders/HowToPay'
import { Message, OrderScreen, Retry } from '../orders/parts'
import { WithContact } from '../orders/contact'
import { orderDue, words } from '../orders/words'

const types = ['application/pdf', 'image/jpeg', 'image/png']
const limit = 10 * 1024 * 1024
type Item = Readonly<{ key: string; name: string; size: number; state: 'uploading' | 'uploaded' | 'failed'; path?: string; file?: File }>

const size = (bytes: number): string => (bytes < 1024 * 1024 ? `${String(Math.max(1, Math.round(bytes / 1024)))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`)
const stateWords = { uploading: 'Uploading…', uploaded: 'Uploaded', failed: 'Not uploaded. Try again.' } as const
const errorWords: Readonly<Record<string, string>> = {
  amount: 'Enter the amount you paid, in naira', payment_date: 'Enter the date you paid, not in the future', payer: 'Enter the name on the account that sent the money', bank_ref: 'Use at most 60 characters', note: 'Use at most 500 characters', files: 'Add 1 to 3 files, and wait until each is uploaded',
}

const empty = (): PaymentAttempt => ({ key: crypto.randomUUID(), sent: false, amount: '', date: '', payer: '', ref: '', note: '', files: [] })

const Form = ({ order: o, userId, saved, wasSent }: Readonly<{ order: FullOrder; userId: string; saved: PaymentAttempt; wasSent: boolean }>): ReactElement => {
  const client = useQueryClient()
  const navigate = useNavigate()
  const [entries, setEntries] = useState(saved)
  const [items, setItems] = useState<readonly Item[]>(() => saved.files.map((f) => ({ key: f.path, name: f.name, size: f.size, state: 'uploaded', path: f.path })))
  const [refusedFiles, setRefusedFiles] = useState<readonly string[]>([])
  const [errors, setErrors] = useState<Readonly<Record<string, string>>>({})
  const [attempt, setAttempt] = useState(0)
  const [earlier, setEarlier] = useState<Readonly<{ amount: number; date: string }> | null>(null)
  const form = useFocusError(attempt)
  const fileId = useId()

  const keep = (next: PaymentAttempt): void => {
    setEntries(next)
    if (earlier === null) attempts.savePayment(userId, o.id, next)
  }
  const set = (changes: Partial<PaymentAttempt>): void => { keep({ ...entries, ...changes }) }
  const uploadedOf = (list: readonly Item[]): PaymentAttempt['files'] => list.flatMap((i) => (i.state === 'uploaded' && i.path !== undefined ? [{ path: i.path, name: i.name, size: i.size }] : []))

  const upload = async (item: Item): Promise<void> => {
    if (item.file === undefined) return
    const folder = z.uuid().parse((await db.rpc('approved_distributor_id').throwOnError()).data)
    const path = `${folder}/${entries.key}/${crypto.randomUUID()}`
    const { error } = await db.storage.from('receipts').upload(path, item.file, { contentType: item.file.type, upsert: false })
    if (error !== null) throw error
    setItems((now) => {
      const next = now.map((i): Item => (i.key === item.key ? { ...i, state: 'uploaded', path } : i))
      setEntries((current) => {
        const changed = { ...current, files: uploadedOf(next) }
        attempts.savePayment(userId, o.id, changed)
        return changed
      })
      return next
    })
  }
  const begin = (item: Item): void => {
    setItems((now) => now.map((i): Item => (i.key === item.key ? { ...i, state: 'uploading' } : i)))
    upload(item).catch(() => { setItems((now) => now.map((i): Item => (i.key === item.key ? { ...i, state: 'failed' } : i))) })
  }
  const choose = (files: FileList | null): void => {
    const bad: string[] = []
    const good: Item[] = []
    for (const file of Array.from(files ?? [])) {
      if (!types.includes(file.type)) bad.push(`${file.name} couldn't be added. Use PDF, JPG or PNG. On an iPhone, take a screenshot of the receipt and choose that.`)
      else if (file.size > limit || file.size === 0) bad.push(`${file.name} couldn't be added. Each file can be up to 10 MB and cannot be empty.`)
      else if (items.length + good.length >= 3) bad.push(`${file.name} couldn't be added. You can send up to 3 files.`)
      else good.push({ key: crypto.randomUUID(), name: file.name, size: file.size, state: 'uploading', file })
    }
    setRefusedFiles(bad)
    setItems((now) => [...now, ...good])
    good.forEach(begin)
  }
  const remove = (key: string): void => {
    const next = items.filter((i) => i.key !== key)
    setItems(next)
    set({ files: uploadedOf(next) })
  }

  const send = useMutation({
    mutationFn: () => {
      const now = { ...entries, sent: true, files: uploadedOf(items) }
      keep(now)
      return submitPayment({ orderId: o.id, key: now.key, amount: parseNaira(now.amount) ?? 0, date: now.date, payer: now.payer, ref: now.ref, note: now.note, paths: now.files.map(({ path }) => path) })
    },
    onSuccess: async (reply) => {
      if (reply.result === 'different') {
        attempts.clearPayment(userId, o.id)
        setEarlier({ amount: reply.reported_amount_kobo ?? 0, date: reply.payment_date ?? '' })
        return
      }
      attempts.clearPayment(userId, o.id)
      await client.invalidateQueries()
      if (reply.result !== 'not_now') void navigate(`/orders/${o.id}`, { replace: true, state: { sent: true } })
    },
    onError: (error) => {
      if (error instanceof Refused) {
        keep({ ...entries, sent: false })
        setErrors(error.fields)
      }
      setAttempt((count) => count + 1)
    },
  })
  const earliest = addDays(lagosDate(o.issued_at), -90)
  const check = (): boolean => {
    const found: Record<string, string> = {}
    const amount = parseNaira(entries.amount)
    if (amount === null || amount === 0 || amount > o.invoice_total_kobo * 10) found['amount'] = 'invalid'
    if (entries.date === '' || entries.date > today() || entries.date < earliest) found['payment_date'] = 'invalid'
    if (!/[\p{L}\p{N}]/u.test(entries.payer) || entries.payer.trim().length > 120) found['payer'] = 'invalid'
    if (entries.ref.trim().length > 60) found['bank_ref'] = 'invalid'
    if (entries.note.trim().length > 500) found['note'] = 'invalid'
    if (items.length === 0 || items.some(({ state }) => state !== 'uploaded')) found['files'] = 'invalid'
    setErrors(found)
    setAttempt((count) => count + 1)
    return Object.keys(found).length === 0
  }
  const bad = (field: string): string | undefined => (errors[field] === undefined ? undefined : errorWords[field])
  const waiting = items.some(({ state }) => state === 'uploading')
  const failed = items.filter(({ state }) => state === 'failed')
  const busy = send.isPending || earlier !== null
  const amount = parseNaira(entries.amount)
  const due = Math.max(orderDue(o), 0)
  const showError = send.error !== null && !(send.error instanceof Refused)

  return (
    <form ref={form} className="form" noValidate onSubmit={(event: SubmitEvent) => { event.preventDefault(); if (check()) send.mutate() }}>
      {earlier !== null && <div className="panel panel-waiting" role="status">Charis already has your earlier report for this payment: {money(earlier.amount)}, paid on {dateWords(earlier.date)}. The changes below were not sent. If those details are wrong, contact Charis. <Link to={`/orders/${o.id}`}>View the order</Link></div>}
      {wasSent && earlier === null && !showError && <div className="panel panel-waiting" role="status">Your last try did not reach Charis. Your details and files are below. Press Submit payment to send them.</div>}
      <div className="field">
        <span className="label-like" id={`${fileId}-label`}>Receipt or proof of transfer</span>
        <span className="muted">PDF, JPG or PNG, up to 3 files, 10 MB each. On an iPhone, a screenshot works best.</span>
        <label className="picker" htmlFor={fileId} onDragOver={(event) => { event.preventDefault() }} onDrop={(event) => { event.preventDefault(); if (!busy) choose(event.dataTransfer.files) }}>
          <BiUpload size={28} aria-hidden />
          <span>Choose files or take a photo</span>
          <span className="muted picker-hint">or drag them here</span>
          <input id={fileId} type="file" multiple accept={types.join(',')} disabled={busy} aria-labelledby={`${fileId}-label`} aria-invalid={errors['files'] === undefined ? undefined : true} aria-describedby={errors['files'] === undefined ? undefined : `${fileId}-error`} onChange={(event) => { choose(event.target.files); event.target.value = '' }} />
        </label>
        {errors['files'] !== undefined && <span id={`${fileId}-error`} className="field-error">{bad('files')}</span>}
        {refusedFiles.map((text) => <span key={text} className="field-error" role="alert">{text}</span>)}
        <ul className="plain-list" aria-label="Your files">
          {items.map((i) => (
            <li key={i.key} className="file-row"><BiFile size={20} aria-hidden /><span className="file-name">{i.name} · {size(i.size)}</span><span role="status" className="file-state">{stateWords[i.state]}</span>
              <span className="actions">
                {i.state === 'failed' && <button type="button" className="button button-secondary" aria-label={`Try ${i.name} again`} onClick={() => { begin(i) }}>Try again</button>}
                <button type="button" className="button-link" aria-label={`Remove ${i.name}`} disabled={busy || i.state === 'uploading'} onClick={() => { remove(i.key) }}>Remove</button>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <FormRow>
        <Field label="Amount you paid (₦)" size="s" error={bad('amount')} help={amount === null || amount === 0 || o.status === 'cancelled' ? undefined : amount === due ? 'The same as the amount due' : `The amount due is ${money(due)}`}>
          {(props) => <input {...props} className="num" inputMode="decimal" autoComplete="off" disabled={busy} value={entries.amount} onChange={(event) => { set({ amount: event.target.value }) }} />}
        </Field>
        <Field label="Date of payment" size="s" error={bad('payment_date')}>
          {(props) => <input {...props} type="date" min={earliest} max={today()} disabled={busy} value={entries.date} onChange={(event) => { set({ date: event.target.value }) }} />}
        </Field>
      </FormRow>
      <FormRow>
        <Field label="Payer name" size="m" error={bad('payer')} help="Name on the account that sent the money">
          {(props) => <input {...props} autoComplete="off" disabled={busy} value={entries.payer} onChange={(event) => { set({ payer: event.target.value }) }} />}
        </Field>
        <Field label="Bank reference (optional)" size="s" error={bad('bank_ref')} help="The transaction reference">
          {(props) => <input {...props} autoComplete="off" disabled={busy} value={entries.ref} onChange={(event) => { set({ ref: event.target.value }) }} />}
        </Field>
      </FormRow>
      <Field label="Note for Charis (optional)" error={bad('note')}>
        {(props) => <textarea {...props} rows={2} disabled={busy} value={entries.note} onChange={(event) => { set({ note: event.target.value }) }} />}
      </Field>
      {failed.length > 0 && <div className="panel panel-error" role="alert">{failed.length === 1 ? 'A file was' : 'Some files were'} not uploaded, so nothing is submitted. Try again or remove {failed.length === 1 ? 'it' : 'them'}.</div>}
      {showError && <div className="panel panel-error" role="alert">{noConnection} Nothing is shown as submitted until Charis has it.</div>}
      {send.data?.result === 'not_now' && <div className="panel panel-waiting" role="status">This order changed, so no receipt is needed now. <Link to={`/orders/${o.id}`}>View order</Link></div>}
      <div className="pill-row">
        <button data-bottom-cta type="submit" className="pill pill-big" disabled={busy || waiting}><span className="pill-dot"><BiCheck size={28} aria-hidden /></span>Submit payment</button>
        <Link to={`/orders/${o.id}/invoice`}>Cancel</Link>
      </div>
      {waiting && <span className="muted">Wait until every file is uploaded.</span>}
      <p className="muted">If your connection drops, nothing is marked as paid. Just try again.</p>
    </form>
  )
}

const Resume = ({ order: o, userId }: Readonly<{ order: FullOrder; userId: string }>): ReactElement => {
  const [saved] = useState(() => attempts.payment(userId, o.id))
  const [fresh] = useState(empty)
  const client = useQueryClient()
  const found = useQuery({
    queryKey: ['mine', userId, 'attempt', o.id, saved?.key ?? ''],
    queryFn: async () => {
      const result = await myAttempt('payment', o.id, saved?.key ?? '')
      if (result.found) {
        attempts.clearPayment(userId, o.id)
        await client.invalidateQueries({ queryKey: ['mine', userId, 'order', o.id] })
      }
      return result.found
    },
    enabled: saved?.sent === true,
    staleTime: Infinity,
  })
  if (saved?.sent === true) {
    if (found.isError && !found.isFetching) return <div className="panel panel-error" role="alert">{noConnection} <button type="button" className="button button-secondary" onClick={() => { void found.refetch() }}>Try again</button></div>
    if (found.data === undefined) return <p role="status">Loading…</p>
    if (found.data) return <div className="panel panel-waiting" role="status">Charis has your receipt. <Link to={`/orders/${o.id}`}>View order</Link></div>
  }
  return <Form order={o} userId={userId} saved={saved ?? fresh} wasSent={saved?.sent === true} />
}

const Summary = ({ order: o }: Readonly<{ order: FullOrder }>): ReactElement => (
  <dl className="pay-summary" aria-label="Order being paid">
    {[['Order', o.order_number], ['Invoice', o.invoice_number], ['Amount due', money(Math.max(orderDue(o), 0))], ['Narration', `${o.buyer_snapshot.dealer_ref} ${o.invoice_number}`]].map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
  </dl>
)

const NextSteps = ({ days }: Readonly<{ days: number }>): ReactElement => (
  <aside className="next-steps" aria-labelledby="next-steps">
    <h2 id="next-steps">What happens next</h2>
    <ol>
      {[['Payment under review', 'Charis checks the money has arrived in its bank account.'], ['Payment confirmed', "You get an email. If something doesn't match, we'll contact you."], ['Delivery date set', `At least ${String(days)} days after confirmation. You'll see it on your order.`]].map(([name, text], n) => (
        <li key={name}><span className="step-number" aria-hidden>{n + 1}</span><span><strong>{name}</strong>{text}</span></li>
      ))}
    </ol>
  </aside>
)

export const Pay = (): ReactElement => {
  const account = useAccount()
  return (
    <OrderScreen title={() => "Tell us you've paid"} head={(o) => <div className="title-words"><Link className="back" to={`/orders/${o.id}/invoice`}>← Back to payment details</Link><h1>Tell us you&apos;ve paid</h1></div>}>
      {(o) => {
        const open = o.may_report && ['awaiting_payment', 'payment_needs_attention', 'cancelled'].includes(o.status)
        const resuming = account.state === 'member' && attempts.payment(account.userId, o.id)?.sent === true
        return (
          <>
            {account.state === 'member' && (open || resuming)
              ? (
                <>
                  <Message order={o} full>{o.wording === 'preparing' && <Retry order={o} />}</Message>
                  <Summary order={o} />
                  <div className={o.status === 'cancelled' ? undefined : 'pay-grid'}>
                    {payable(o) && <HowToPay order={o} step={null} />}
                    <section className="card pay-form"><Resume key={o.id} order={o} userId={account.userId} /></section>
                    {o.status !== 'cancelled' && <NextSteps days={o.lead_time_snapshot.days} />}
                  </div>
                </>
              )
              : <div className="panel panel-waiting" role="status">{o.may_report ? <WithContact text={words(o, false)} /> : 'Preparing your invoice. You can report a payment once it is ready.'} <Link to={`/orders/${o.id}`}>View order</Link></div>}
          </>
        )
      }}
    </OrderScreen>
  )
}
