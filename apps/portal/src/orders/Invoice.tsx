import { CopyButton } from '@charis/shared/components/CopyButton'
import { Badge } from '@charis/shared/components/Badge'
import { lagosDay } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import { invoiceWords } from '@charis/shared/lib/status'
import type { ReactElement } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useInstructions, type FullOrder } from '../data/data'
import { Load } from '../data/Load'
import { ContactCharis, Download, Message, OrderScreen, Retry } from './parts'
import { Amounts } from './OrderDetail'
import { next } from './words'

const HowToPay = ({ order: o }: Readonly<{ order: FullOrder }>): ReactElement => {
  const pay = useInstructions(o.id, `${o.wording}-${String(o.invoice.version_no)}-${String(o.due_kobo)}`)
  return (
    <section className="card stack">
      <h2>How to pay</h2>
      <Load query={pay}>
        {({ account, amount_kobo: amount }) => account === undefined ? <p>The account is not shown now. Check this page again before paying.</p> : (
          <>
            <dl className="facts">
              <dt>{o.wording === 'short_payment' ? 'Pending amount' : 'Amount to pay'}</dt><dd><strong className="big">{money(amount)}</strong><CopyButton label={o.wording === 'short_payment' ? 'Copy pending amount' : 'Copy amount to pay'} value={(amount / 100).toFixed(2)} /></dd>
              <dt>Bank</dt><dd>{account.bank_name}</dd>
              <dt>Account name</dt><dd>{account.account_name}</dd>
              <dt>Account number</dt><dd><strong className="big">{account.account_number}</strong><CopyButton label="Copy account number" value={account.account_number} /></dd>
              <dt>Transfer narration</dt><dd><strong>{o.buyer_snapshot.dealer_ref} {o.invoice_number}</strong><CopyButton label="Copy dealer reference" value={o.buyer_snapshot.dealer_ref} /><CopyButton label="Copy invoice number" value={o.invoice_number} /></dd>
            </dl>
            <p>Put both numbers in the narration so we can match your payment.</p>
            {o.wording === 'awaiting_payment' && <p>One transfer for each invoice is easiest. If one transfer covers several invoices, say so in the note. Ordered by mistake? Contact Charis before paying.</p>}
            <p className="muted">Your delivery date will be at least {o.lead_time_snapshot.days} days after Charis confirms the money in its bank, not from when you upload the receipt.</p>
          </>
        )}
      </Load>
    </section>
  )
}

export const Invoice = (): ReactElement => {
  const [search] = useSearchParams()
  return (
    <OrderScreen title={(o) => `Invoice ${o.invoice_number}`}>
      {(o) => {
        const step = next(o, true)
        const payable = o.wording === 'awaiting_payment' || o.wording === 'no_payment_found' || o.wording === 'short_payment'
        return (
          <>
            {search.get('placed') !== null && <div className="panel panel-neutral" role="status">Order placed. {o.invoice.pdf_status === 'ready' ? `Invoice ${o.invoice_number} is ready. Download it before you pay.` : 'Your invoice is being prepared.'}</div>}
            <p className="muted">Order <Link to={`/orders/${o.id}`}>{o.order_number}</Link> · version {o.invoice.version_no} · issued {lagosDay(o.invoice.issued_at)}</p>
            <div className="badges"><Badge {...invoiceWords(o.wording)} /></div>
            <Message order={o} full>
              {o.wording === 'preparing' && <><p className="plain">Your order is saved. The account to pay appears here as soon as your PDF invoice is ready.</p><Retry order={o} /></>}
              {o.wording === 'overdue' && <ContactCharis />}
              {!payable && step !== null && <Link className="button button-secondary button-start" to={step.to}>{step.label}</Link>}
            </Message>
            <Download order={o} />
            {payable && <HowToPay order={o} />}
            {payable && step !== null && <Link className="button button-large button-start" to={step.to}>{step.label}</Link>}
            <section className="card stack">
              <h2>Invoice</h2>
              <dl className="facts">
                <dt>Dealer reference</dt><dd>{o.buyer_snapshot.dealer_ref}</dd>
                <dt>From</dt><dd>{o.seller_snapshot.legal_name}, {o.seller_snapshot.rc_number}, {o.seller_snapshot.address}, {o.seller_snapshot.phone}, {o.seller_snapshot.email}</dd>
                <dt>To</dt><dd>{o.buyer_snapshot.business_name}, {o.buyer_snapshot.contact_name}, {o.buyer_snapshot.phone}, {o.buyer_snapshot.email}</dd>
                <dt>Deliver to</dt><dd>{o.delivery_address_snapshot.delivery_address}, {o.delivery_address_snapshot.city_lga}, {o.delivery_address_snapshot.state}</dd>
              </dl>
              <Amounts order={o} />
              <dl className="facts"><dt>Received</dt><dd>{money(o.received_kobo)}</dd><dt>Amount due</dt><dd><strong>{money(Math.max(o.due_kobo, 0))}</strong></dd></dl>
              <p className="muted">Delivery is at least {o.lead_time_snapshot.days} days after Charis confirms payment. The lead time in force when payment is confirmed applies.</p>
            </section>
          </>
        )
      }}
    </OrderScreen>
  )
}
