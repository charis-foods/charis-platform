import { contactUrl, noConnection } from '@charis/shared/auth/messages'
import { money } from '@charis/shared/lib/money'
import { unitsOf, unitWords } from '@charis/shared/lib/status'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useState, type ReactElement } from 'react'
import { BiRightArrowAlt } from 'react-icons/bi'
import { Link, useNavigate } from 'react-router-dom'
import { useAccount } from '../auth/account'
import { attempts } from '../data/attempts'
import { myAttempt, placeOrder, setCartQty, useCartChange, useQuote, type Line, type Quote } from '../data/data'
import { Load } from '../data/Load'
import { Page } from '../layout/Page'
import { Photo } from '../catalogue/Photo'
import { Quantity, validQty } from '../catalogue/Quantity'

const problem = (l: Line): string | null => {
  switch (l.problem) {
    case 'unavailable': return `${l.product_name} is not available now. Remove it to continue.`
    case 'restricted': return `${l.product_name} can't be delivered to your area. Remove it to continue.`
    case 'quantity': return `Order ${String(l.min_qty ?? 1)} or more${(l.qty_increment ?? 1) > 1 ? `, in steps of ${String(l.qty_increment)}` : ''}`
    case null: return null
  }
}

type Edit = Readonly<{ state: 'invalid' }> | Readonly<{ state: 'unsaved'; qty: number }>
type Report = (variantId: string, edit: Edit | null) => void

const Row = ({ line: l, locked, report }: Readonly<{ line: Line; locked: boolean; report: Report }>): ReactElement => {
  const change = useCartChange()
  const [qty, setQty] = useState(String(l.qty))
  const [shown, setShown] = useState(l.qty)
  if (shown !== l.qty) {
    setShown(l.qty)
    if (qty === String(shown)) setQty(String(l.qty))
  }
  const min = l.min_qty ?? 1
  const step = l.qty_increment ?? 1
  const name = `${l.product_name}, ${l.variant_label}`
  const good = validQty(qty, min, step)
  const save = (value: string): void => { if (validQty(value, min, step) && Number(value) !== l.qty) change.mutate({ variantId: l.variant_id, qty: Number(value) }) }
  const words = problem(l)
  const state = l.problem === 'unavailable' ? null : !good ? 'invalid' : Number(qty) !== l.qty ? 'unsaved' : null
  const amount = Number(qty)
  useEffect(() => {
    report(l.variant_id, state === null ? null : state === 'invalid' ? { state } : { state, qty: amount })
    return () => { report(l.variant_id, null) }
  }, [report, l.variant_id, state, amount])
  return (
    <li className="cart-line">
      <Photo name={l.product_name} path={l.image_path} className="cart-photo" />
      <div className="order-words">
        <strong className="cart-name">{l.product_name}</strong>
        <span className="muted">{l.variant_label}{l.ordering_unit !== null && l.units_per_ordering_unit !== null ? `, ${unitWords(l.ordering_unit, l.units_per_ordering_unit)}` : ''}</span>
        <span className="muted">{l.unit_price_kobo === null ? '' : `${money(l.unit_price_kobo)} per ${l.ordering_unit ?? ''} · `}{`min ${String(min)}${step > 1 ? `, steps of ${String(step)}` : ''}`}</span>
        {words !== null && <span className="field-error" role="alert">{words}</span>}
      </div>
      {l.problem !== 'unavailable' && <Quantity name={name} value={qty} min={min} step={step} disabled={locked} error={good ? undefined : `Order ${String(min)} or more${step > 1 ? `, in steps of ${String(step)}` : ''}`}
        change={(value) => { const button = validQty(value, min, step) && Math.abs(Number(value) - Number(qty)) >= step && validQty(qty, min, step); setQty(value); if (button) save(value) }} commit={() => { save(qty) }} />}
      <div className="cart-end">
        {l.line_total_kobo !== null && <strong className="amount">{money(l.line_total_kobo)}</strong>}
        <button type="button" className="button-link" aria-label={`Remove ${name}`} disabled={locked || change.isPending} onClick={() => { change.mutate({ variantId: l.variant_id, qty: 0 }) }}>Remove</button>
      </div>
      {change.isError && (change.variables.qty === 0
        ? <span className="field-error" role="alert">This product was not removed. {noConnection}</span>
        : state === 'unsaved' && <span className="field-error" role="alert">This quantity was not saved. {noConnection}</span>)}
    </li>
  )
}

const Blocks = ({ quote: q }: Readonly<{ quote: Quote }>): ReactElement | null => {
  const words: ReactElement[] = []
  if (q.blocks.includes('not_approved')) words.push(<p key="a">Charis is reviewing your application. You can order once it is approved.</p>)
  if (q.blocks.includes('no_delivery')) words.push(<p key="d">We can't deliver to your area yet. <a href={contactUrl}>Contact Charis</a>.</p>)
  if (q.blocks.includes('lines')) words.push(<p key="l">Fix the marked products above to continue.</p>)
  if (q.blocks.includes('paused')) words.push(<p key="p">Ordering is paused for a short time. Please try again later or <a href={contactUrl}>contact Charis</a>.</p>)
  return words.length === 0 ? null : <div className="panel panel-waiting" role="status">{words}</div>
}

const Checkout = ({ quote: q, userId, edits }: Readonly<{ quote: Quote; userId: string; edits: Readonly<Record<string, Edit>> }>): ReactElement => {
  const client = useQueryClient()
  const navigate = useNavigate()
  const [saved] = useState(() => attempts.order(userId))
  const asked = useQuery({ queryKey: ['mine', userId, 'attempt', 'order', saved?.key ?? ''], queryFn: () => myAttempt('order', null, saved?.key ?? ''), enabled: saved !== null, staleTime: Infinity })
  const open = async (id: string): Promise<void> => {
    attempts.clearOrder(userId)
    await client.invalidateQueries()
    void navigate(`/orders/${id}/invoice?placed=1`)
  }
  const saveFirst = useMutation({
    mutationFn: async (pending: readonly (readonly [string, number])[]) => {
      for (const [variantId, qty] of pending) await setCartQty({ variantId, qty })
    },
    onSettled: () => client.invalidateQueries({ queryKey: ['mine'] }),
  })
  const place = useMutation({
    mutationFn: (hash: string) => {
      const key = attempts.order(userId)?.key ?? crypto.randomUUID()
      attempts.saveOrder(userId, { key, hash })
      return placeOrder(key, hash)
    },
    onSuccess: async (placed) => {
      if (placed.result === 'placed') {
        await open(placed.order_id)
        return
      }
      attempts.clearOrder(userId)
      await client.invalidateQueries()
    },
  })
  if (saved !== null && asked.data === undefined) {
    if (asked.isError && !asked.isFetching) return <div className="panel panel-error" role="alert">{noConnection} <button type="button" className="button button-secondary" onClick={() => { void asked.refetch() }}>Try again</button></div>
    return <p role="status">Loading…</p>
  }
  const before = asked.data
  if (before?.found === true && before.order_id !== null) {
    const id = before.order_id
    return <div className="panel panel-neutral" role="status"><p>Your order was placed.</p><button type="button" className="button" onClick={() => { void open(id) }}>View invoice</button></div>
  }
  const result = place.data
  const hash = q.quote_hash
  const list = Object.entries(edits)
  const invalid = list.some(([, edit]) => edit.state === 'invalid')
  const pending = list.flatMap(([variantId, edit]) => (edit.state === 'unsaved' ? [[variantId, edit.qty] as const] : []))
  const blocked = q.blocks.length > 0 || hash === undefined || invalid
  const press = (): void => {
    if (pending.length > 0) { saveFirst.mutate(pending); return }
    if (hash !== undefined) place.mutate(hash)
  }
  return (
    <>
      {before?.found === false && place.isIdle && <div className="panel panel-waiting" role="status">Your last try did not reach Charis, and nothing was ordered. Check the total, then place the order again.</div>}
      {result?.result === 'changed' && <div className="panel panel-waiting" role="status">Something changed since you last saw this total. Check the details below, then place the order again.</div>}
      {result?.result === 'different' && <div className="panel panel-waiting" role="status">An order was already placed. <Link to={`/orders/${result.order_id}`}>View order</Link></div>}
      {place.isError && <div className="panel panel-error" role="alert">{noConnection} Nothing is shown as ordered until Charis has it.</div>}
      <Blocks quote={q} />
      {saveFirst.isSuccess && pending.length === 0 && place.isIdle && <div className="panel panel-waiting" role="status">Your new quantity is saved. Check the total, then press Place order.</div>}
      {saveFirst.isError && <div className="panel panel-error" role="alert">Your new quantity was not saved, so nothing was ordered. {noConnection}</div>}
      {invalid && q.blocks.length === 0 && <p className="muted" role="status">Fix the quantity marked above before you place the order.</p>}
      <button data-bottom-cta type="button" className="pill pill-big" disabled={blocked || place.isPending || saveFirst.isPending} onClick={press}><span className="pill-dot"><BiRightArrowAlt size={28} aria-hidden /></span>Place order</button>
    </>
  )
}

export const Cart = (): ReactElement => {
  const account = useAccount()
  const quote = useQuote()
  const [edits, setEdits] = useState<Readonly<Record<string, Edit>>>({})
  const report = useCallback<Report>((variantId, edit) => {
    setEdits((now) => {
      const before = now[variantId]
      if (before === undefined && edit === null) return now
      if (before !== undefined && edit !== null && JSON.stringify(before) === JSON.stringify(edit)) return now
      const next = { ...now }
      if (edit === null) Reflect.deleteProperty(next, variantId)
      else next[variantId] = edit
      return next
    })
  }, [])
  return (
    <Page title="Cart">
      <h1>Your cart</h1>
      <Load query={quote}>
        {(q) => {
          const units = q.lines.reduce((sum, l) => sum + l.qty, 0)
          const unit = new Set(q.lines.map((l) => l.ordering_unit)).size === 1 ? q.lines[0]?.ordering_unit ?? null : null
          const empty = q.lines.length === 0
          return (
            <div className="split">
              <div className="stack split-main">
                <section className="card cart-card" aria-label="Items">
                  {empty
                    ? <p>Nothing here yet. <Link to="/products">Browse products</Link></p>
                    : <ul className="cart-lines" aria-label="Cart">{q.lines.map((l) => <Row key={l.variant_id} line={l} locked={false} report={report} />)}</ul>}
                  {!empty && <Link className="back" to="/products">+ Add more products</Link>}
                </section>
                {q.deliver_to !== undefined && !empty && (
                  <section className="card cart-to">
                    <div className="stack"><h2>Deliver to</h2><p>{q.deliver_to.business_name}, {q.deliver_to.contact_name}, {q.deliver_to.phone}<br /><span className="muted">{q.deliver_to.delivery_address}, {q.deliver_to.city_lga}, {q.deliver_to.state}</span></p></div>
                    <Link className="button button-secondary" to="/profile">Change address</Link>
                  </section>
                )}
              </div>
              <section className="card stack cart-summary">
                <h2>Order summary</h2>
                {q.approved && !empty && (
                  <dl className="money-lines">
                    <div><dt>Items ({unit === null ? String(units) : unitsOf(unit, units)})</dt><dd>{q.subtotal_kobo === null || q.subtotal_kobo === undefined ? 'Not available' : money(q.subtotal_kobo)}</dd></div>
                    <div><dt>Delivery{q.deliver_to === undefined ? '' : `, ${q.deliver_to.state}`}</dt><dd>{q.delivery_charge_kobo === null || q.delivery_charge_kobo === undefined ? 'Not available' : money(q.delivery_charge_kobo)}</dd></div>
                    <div className="money-total"><dt>Total to pay</dt><dd>{q.total_kobo === null || q.total_kobo === undefined ? 'Not available' : money(q.total_kobo)}</dd></div>
                  </dl>
                )}
                {!empty && q.approved && <p className="muted">Prices, availability and delivery are re-checked by Charis when you place the order.</p>}
                {account.state === 'member' && <Checkout quote={q} userId={account.userId} edits={edits} />}
                {q.approved && <p className="muted">You'll get a PDF invoice with the bank account to pay. Pay by transfer, then upload your receipt. Your order isn't paid until Charis confirms the money in its bank.{q.lead_time_days === undefined ? '' : ` Delivery is at least ${String(q.lead_time_days)} days after Charis confirms payment.`}</p>}
              </section>
            </div>
          )
        }}
      </Load>
    </Page>
  )
}
