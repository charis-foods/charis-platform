import { Badge } from '@charis/shared/components/Badge'
import logo from '@charis/shared/assets/CharisLogo.svg'
import { lagosDay } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import { invoiceWords } from '@charis/shared/lib/status'
import type { ReactElement } from 'react'
import { BiCheck } from 'react-icons/bi'
import { Link, useSearchParams } from 'react-router-dom'
import type { FullOrder } from '../data/data'
import { HowToPay, payable } from './HowToPay'
import { ContactCharis, Download, Message, OrderScreen, Retry } from './parts'
import { Amounts } from './OrderDetail'
import { next, orderDue } from './words'

const InvoiceView = ({ order: o }: Readonly<{ order: FullOrder }>): ReactElement => {
  const { seller_snapshot: seller, buyer_snapshot: buyer, delivery_address_snapshot: to } = o
  return (
    <article className="card invoice-card" aria-label={`Invoice ${o.invoice_number}`}>
      <div className="invoice-top">
        <img src={logo} alt="Charis Foods" className="invoice-logo" />
        <div className="invoice-word"><h2>Invoice</h2><span className="muted">Status: <strong>{invoiceWords(o.wording).words}</strong></span></div>
      </div>
      <div className="invoice-facts">
        <p><strong>Invoice</strong> {o.invoice_number}<br /><strong>Order</strong> {o.order_number}<br /><strong>Dealer ref</strong> {buyer.dealer_ref}<br /><strong>Issued</strong> {lagosDay(o.invoice.issued_at)}</p>
        <p><strong>From</strong><br />{seller.legal_name}, {seller.rc_number}<br />{seller.address}<br />{seller.phone} · {seller.email}</p>
        <p className="invoice-to"><strong>Bill &amp; deliver to</strong><br />{buyer.business_name}, {buyer.contact_name} · {buyer.phone} · {buyer.email}<br />{to.delivery_address}, {to.city_lga}, {to.state}</p>
      </div>
      <Amounts order={o} />
      <dl className="money-lines invoice-due">
        <div><dt>Received</dt><dd>{money(o.received_kobo)}</dd></div>
        <div className="money-total"><dt>Amount due</dt><dd>{money(Math.max(orderDue(o), 0))}</dd></div>
      </dl>
      <p className="muted invoice-foot">Delivery is at least {o.lead_time_snapshot.days} days after Charis confirms payment. The lead time in force when payment is confirmed applies.</p>
    </article>
  )
}

const Placed = ({ order: o }: Readonly<{ order: FullOrder }>): ReactElement | null => {
  if (o.wording === 'preparing') return <div className="panel panel-neutral" role="status">Order placed. Your invoice is being prepared.</div>
  if (o.wording !== 'awaiting_payment') return null
  return <div className="panel panel-success placed" role="status"><BiCheck size={22} aria-hidden />Order placed. Invoice {o.invoice_number} is ready. Download it before you pay.</div>
}

export const Invoice = (): ReactElement => {
  const [search] = useSearchParams()
  return (
    <OrderScreen
      title={(o) => `Invoice ${o.invoice_number}`}
      head={(o) => (
        <>
          {search.get('placed') !== null && <Placed order={o} />}
          <div className="title-row title-end">
            <div className="title-words">
              <div className="badges"><Badge {...invoiceWords(o.wording)} /></div>
              <h1>Invoice {o.invoice_number}</h1>
              <p className="muted">Order <Link to={`/orders/${o.id}`}>{o.order_number}</Link> · version {o.invoice.version_no} · issued {lagosDay(o.invoice.issued_at)}</p>
            </div>
            <Download order={o} />
          </div>
        </>
      )}
    >
      {(o) => {
        const step = next(o, true)
        return (
          <div className="split invoice-split">
            <div className="stack">
              <Message order={o} full>
                {o.wording === 'preparing' && <><p className="plain">Your order is saved. The account to pay appears here as soon as your PDF invoice is ready.</p><Retry order={o} /></>}
                {o.wording === 'overdue' && <ContactCharis />}
                {!payable(o) && step !== null && <Link className="button button-secondary button-start" to={step.to}>{step.label}</Link>}
              </Message>
              {payable(o) && <HowToPay order={o} step={step} />}
            </div>
            <InvoiceView order={o} />
          </div>
        )
      }}
    </OrderScreen>
  )
}
