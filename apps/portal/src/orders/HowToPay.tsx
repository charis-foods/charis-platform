import { CopyButton } from '@charis/shared/components/CopyButton'
import { money } from '@charis/shared/lib/money'
import type { ReactElement, ReactNode } from 'react'
import { BiHash, BiMoney, BiReceipt, BiSolidBank, BiUpload, BiUser } from 'react-icons/bi'
import { Link } from 'react-router-dom'
import { useInstructions, type FullOrder, type Order } from '../data/data'
import { Load } from '../data/Load'
import type { Next } from './words'

const Row = ({ icon, label, value, big = false, children }: Readonly<{ icon: ReactElement; label: string; value: ReactNode; big?: boolean; children?: ReactNode }>): ReactElement => (
  <div className="pay-row">
    <dt><span className="step-number pay-chip" aria-hidden>{icon}</span>{label}</dt>
    <dd><strong className={big ? 'pay-amount' : 'pay-value'}>{value}</strong>{children !== undefined && <span className="pay-copies">{children}</span>}</dd>
  </div>
)

export const payable = (o: Order): boolean => ['awaiting_payment', 'no_payment_found', 'short_payment'].includes(o.wording)

export const HowToPay = ({ order: o, step }: Readonly<{ order: FullOrder; step: Next | null }>): ReactElement => {
  const pay = useInstructions(o.id, `${o.wording}-${String(o.invoice.version_no)}-${String(o.due_kobo)}`)
  const short = o.wording === 'short_payment'
  return (
    <section className="pay-panel" aria-labelledby="how-to-pay">
      <h2 id="how-to-pay">How to pay</h2>
      <Load query={pay}>
        {({ account, amount_kobo: amount }) => account === undefined ? <p>The account is not shown now. Check this page again before paying.</p> : (
          <>
            <dl className="pay-rows">
              <Row icon={<BiMoney size={18} />} label={short ? 'Pending amount' : 'Amount to pay'} value={money(amount)} big><CopyButton label={short ? 'Copy pending amount' : 'Copy amount to pay'} value={(amount / 100).toFixed(2)} /></Row>
              <Row icon={<BiSolidBank size={18} />} label="Bank" value={account.bank_name} />
              <Row icon={<BiUser size={18} />} label="Account name" value={account.account_name} />
              <Row icon={<BiHash size={18} />} label="Account number" value={account.account_number}><CopyButton label="Copy account number" value={account.account_number} /></Row>
              <Row icon={<BiReceipt size={18} />} label="Transfer narration" value={`${o.buyer_snapshot.dealer_ref} ${o.invoice_number}`}><CopyButton label="Copy dealer reference" value={o.buyer_snapshot.dealer_ref} /><CopyButton label="Copy invoice number" value={o.invoice_number} /></Row>
            </dl>
            <div className="pay-know">
              <strong>Good to know</strong>
              <p>Put both numbers in the narration so we can match your payment.</p>
              {o.wording === 'awaiting_payment' && <p>One transfer for each invoice is easiest. If one transfer covers several invoices, say so in the note. Ordered by mistake? Contact Charis before paying.</p>}
              <p>Your delivery date will be at least {o.lead_time_snapshot.days} days after Charis confirms the money in its bank, not from when you upload the receipt.</p>
            </div>
          </>
        )}
      </Load>
      {step !== null && <Link className="pill pill-big" to={step.to}><span className="pill-dot"><BiUpload size={26} aria-hidden /></span>{step.label}</Link>}
    </section>
  )
}
