import { CopyButton } from '@charis/shared/components/CopyButton'
import { submittedBefore, Timeline } from '@charis/shared/components/Timeline'
import { dateWords, lagosTime, shortDate } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import { unitWords } from '@charis/shared/lib/status'
import type { ReactElement } from 'react'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import type { FullOrder } from '../data/data'
import { ContactCharis, Download, Message, OrderScreen, Receipt, Retry } from './parts'
import { next } from './words'

const titles: Readonly<Record<string, string>> = {
  order_placed: 'Order placed', invoice_ready: 'Invoice ready', payment_submitted: 'Receipt sent', payment_confirmed: 'Payment confirmed', payment_flagged: 'Payment needs attention', balance_pending: 'Balance pending', more_money: 'More money recorded', went_ahead: 'Charis went ahead',
  confirmation_withdrawn: 'Charis is checking the payment again', correction_message: 'Payment corrected', cancelled: 'Cancelled', refund_recorded: 'Refund recorded', cancelled_refunded: 'Cancelled and refunded', reopened: 'Reopened', new_invoice: 'New invoice', invoice_revised: 'Invoice revised', delivery_scheduled: 'Delivery date set',
  delivery_rescheduled: 'Delivery date changed', delivered: 'Delivered', delivery_reopened: 'Delivery record corrected',
}
const dataSchema = z.object({ message: z.string(), date: z.iso.date(), amount_kobo: z.number() }).partial()

export const Amounts = ({ order: o }: Readonly<{ order: FullOrder }>): ReactElement => (
  <div className="table-box" tabIndex={0} role="region" aria-label="Items and amounts">
    <table className="table">
      <caption>Items</caption>
      <thead><tr><th scope="col">Item</th><th scope="col" className="wide-only">Quantity</th><th scope="col" className="amount wide-only">Unit price</th><th scope="col" className="amount">Line total</th></tr></thead>
      <tbody>
        {o.order_items.map((i) => <tr key={i.id}><td><strong>{i.product_name}</strong>, {i.variant_label}<br /><span className="muted">{unitWords(i.ordering_unit, i.units_per_ordering_unit)}</span><span className="muted phone-only">{i.qty} × {money(i.unit_price_kobo)}</span></td><td className="wide-only">{i.qty}</td><td className="amount wide-only">{money(i.unit_price_kobo)}</td><td className="amount">{money(i.line_total_kobo)}</td></tr>)}
        <tr><th scope="row">Subtotal</th><td className="wide-only" /><td className="wide-only" /><td className="amount">{money(o.subtotal_kobo)}</td></tr>
        <tr><th scope="row">Delivery ({o.delivery_address_snapshot.state})</th><td className="wide-only" /><td className="wide-only" /><td className="amount">{money(o.delivery_charge_kobo)}</td></tr>
        {o.invoice.adjustment_kobo !== 0 && <tr><th scope="row">Agreed adjustment: {o.invoice.adjustment_reason}</th><td className="wide-only" /><td className="wide-only" /><td className="amount">{money(o.invoice.adjustment_kobo)}</td></tr>}
        <tr><th scope="row">Invoice total (NGN)</th><td className="wide-only" /><td className="wide-only" /><td className="amount"><strong>{money(o.invoice.total_kobo)}</strong></td></tr>
      </tbody>
    </table>
  </div>
)

export const OrderDetail = (): ReactElement => (
  <OrderScreen title={(o) => `Order ${o.order_number}`}>
    {(o) => {
      const step = next(o, false)
      return (
        <>
          <Link to="/orders">← All orders</Link>
          <Message order={o} full={false}>
            {o.wording === 'preparing' && <Retry order={o} />}
            {o.wording === 'overdue' && <ContactCharis />}
            {step !== null && <Link className="button button-secondary button-start" to={step.to}>{step.label}</Link>}
          </Message>
          <Timeline status={o.status} submitted={submittedBefore(o.payment_submissions.map((x) => x.submitted_at), o.closure?.at ?? null)} confirmed={o.closure === null ? o.payment_confirmed_at !== null : o.closure.confirmed} />
          <div className="order-columns">
            <section className="card stack">
              <h2>Timeline</h2>
              <ul className="plain-list">
                {o.events.map((e) => {
                  const data = dataSchema.safeParse(e.data).data ?? {}
                  return <li key={e.id} className="event"><strong>{titles[e.type] ?? 'Updated'}</strong><span className="muted">{e.actor} · {lagosTime(e.at)}</span>{data.date !== undefined && <span>{dateWords(data.date)}</span>}{data.amount_kobo !== undefined && <span>{money(data.amount_kobo)}</span>}{data.message !== undefined && <span>{data.message}</span>}</li>
                })}
              </ul>
            </section>
            <div className="stack">
              <section className="card stack">
                <h2>Summary</h2>
                <Amounts order={o} />
                <CopyButton label="Copy invoice number" value={o.invoice_number} />
                <Link to={`/orders/${o.id}/invoice`}>View invoice</Link>
                <Download order={o} />
              </section>
              <section className="card stack">
                <h2>Your payment submissions</h2>
                {o.payment_submissions.length === 0 ? <p className="muted">Nothing here yet.</p> : (
                  <ul className="plain-list">
                    {[...o.payment_submissions].sort((a, b) => b.submitted_at.localeCompare(a.submitted_at)).map((s) => (
                      <li key={s.id} className="event"><strong>{lagosTime(s.submitted_at)}</strong><span>Reported {money(s.reported_amount_kobo)} · paid {shortDate(s.payment_date)} · {s.payer_name}</span>{s.submission_files.map((f) => <Receipt key={f.id} id={f.id} type={f.mime_type} />)}</li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>
        </>
      )
    }}
  </OrderScreen>
)
