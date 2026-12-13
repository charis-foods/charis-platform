import { noConnection } from '@charis/shared/auth/messages'
import { Badge } from '@charis/shared/components/Badge'
import { lagosTime, shortDate } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import { statusBadge, unitWords } from '@charis/shared/lib/status'
import { useMutation } from '@tanstack/react-query'
import { useEffect, useState, type ReactElement, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useOrder, type Order } from '../data'
import { openFile, saveBlob } from '../files'
import { Facts } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { Page, Work } from '../ui/Page'

export const net = (o: Order): number => o.received_kobo - o.refunded_kobo
export const due = (o: Pick<Order, 'status' | 'total_kobo' | 'received_kobo' | 'refunded_kobo'>): number => o.status === 'cancelled' ? Math.min(0, -(o.received_kobo - o.refunded_kobo)) : o.total_kobo - (o.received_kobo - o.refunded_kobo)

export const reportedWords = (reported: number, owed: number): string => reported === owed ? 'Reported amount matches invoice' : `Reported ${reported < owed ? 'less' : 'more'} than is due`

export const Balance = ({ order: o }: Readonly<{ order: Order }>): ReactElement => {
  if (due(o) === 0) return <span>Nothing owed</span>
  return <strong>{due(o) > 0 ? `Customer owes ${money(due(o))}` : `Charis owes the customer ${money(-due(o))}`}</strong>
}

export const OrderBadges = ({ order: o }: Readonly<{ order: Order }>): ReactElement => (
  <span className="badges"><Badge {...statusBadge(o.status, o.closure_kind === 'refunded')} />{o.overdue && <Badge words="Overdue" look="overdue" />}</span>
)

export const OrderFacts = ({ order: o }: Readonly<{ order: Order }>): ReactElement => (
  <Facts rows={[
    ['Dealer', <strong key="d">{o.dealer_ref}</strong>], ['Distributor', <Link key="l" to={`/distributors/${o.distributor_id}`}>{o.business_name}</Link>], ['Contact', `${o.buyer_snapshot.contact_name}, ${o.buyer_snapshot.phone}`],
    ['Order / invoice', `${o.order_number} / ${o.invoice_number} v${String(o.version_no)}`], ['Issued', lagosTime(o.issued_at)], ['Invoice total', <strong key="t">{money(o.total_kobo)}</strong>],
    ['Received · refunded', `${money(o.received_kobo)} · ${money(o.refunded_kobo)}`], ['Balance', <Balance key="b" order={o} />],
    ['Items', o.order_items.map((i) => `${i.product_name}, ${i.variant_label} × ${String(i.qty)} (${unitWords(i.ordering_unit, i.units_per_ordering_unit)})`).join(' · ')],
    ['Delivery', `${o.delivery_address_snapshot.delivery_address}, ${o.delivery_address_snapshot.city_lga}, ${o.delivery_address_snapshot.state} · ${money(o.delivery_charge_kobo)}`],
  ]} />
)

const fileName: Readonly<Record<string, string>> = { 'application/pdf': 'PDF', 'image/jpeg': 'JPG', 'image/png': 'PNG' }

const Receipt = ({ id, type, size }: Readonly<{ id: string; type: string; size: number }>): ReactElement => {
  const [url, setUrl] = useState<string>()
  const open = useMutation({ mutationFn: () => openFile('get-receipt', { id }), onSuccess: (blob) => { setUrl(URL.createObjectURL(blob)) } })
  useEffect(() => () => { if (url !== undefined) URL.revokeObjectURL(url) }, [url])
  const label = `${fileName[type] ?? 'File'}, ${String(Math.max(1, Math.round(size / 1024)))} KB`
  return (
    <div className="receipt-box">
      {url === undefined && <button type="button" className="button-link" disabled={open.isPending} onClick={() => { open.mutate() }}>Open receipt ({label})</button>}
      {open.isError && <div className="panel panel-error" role="alert">The receipt could not be opened. Accept nothing on a receipt you have not seen. Try again.</div>}
      {url !== undefined && (type === 'application/pdf' ? <iframe className="receipt" src={url} title={`Receipt, ${label}`} /> : <img className="receipt-image" src={url} alt={`Receipt, ${label}`} />)}
    </div>
  )
}

export const Submissions = ({ order: o }: Readonly<{ order: Order }>): ReactElement => {
  const list = [...o.payment_submissions].sort((a, b) => b.submitted_at.localeCompare(a.submitted_at))
  if (list.length === 0) return <p className="muted">Nothing here yet.</p>
  return (
    <>
      {list.map((s, index) => (
        <article key={s.id} className="submission">
          <h3>Submission {list.length - index}, {lagosTime(s.submitted_at)}{index === 0 && list.length > 1 ? ' (latest)' : ''}</h3>
          <Facts rows={[['Reported amount', money(s.reported_amount_kobo)], ['Payment date', shortDate(s.payment_date)], ['Payer', s.payer_name], ['Bank reference', s.bank_txn_ref ?? 'None'], ['Note', s.note ?? 'None']]} />
          {index === 0 && o.status === 'payment_under_review' && <Badge words={reportedWords(s.reported_amount_kobo, due(o))} look="awaiting" />}
          {s.submission_files.map((f) => <Receipt key={f.id} id={f.id} type={f.mime_type} size={f.size_bytes} />)}
        </article>
      ))}
    </>
  )
}

export const PdfButton = ({ id, number, version }: Readonly<{ id: string; number: string; version: number }>): ReactElement => {
  const get = useMutation({ mutationFn: () => openFile('invoice-pdf', { id, action: 'download' }), onSuccess: (blob) => { saveBlob(blob, `${number}-v${String(version)}.pdf`) } })
  return (
    <>
      <button type="button" className="button-link" disabled={get.isPending} onClick={() => { get.mutate() }}>Download PDF, version {version}</button>
      {get.isError && <div className="panel panel-error" role="alert">{noConnection}</div>}
    </>
  )
}

type Back = Readonly<{ to: string; words: string }>

export const OrderPage = ({ title, back, action, children }: Readonly<{ title: (order: Order) => string; back?: (order: Order) => Back; action?: (order: Order) => ReactNode; children: (order: Order) => ReactNode }>): ReactElement => {
  const id = useParams()['id'] ?? ''
  const order = useOrder(id)
  const o = order.data ?? null
  return (
    <Page title={o === null ? 'Order' : title(o)} back={o === null ? undefined : back?.(o)} status={o === null ? undefined : <OrderBadges order={o} />} action={o === null ? undefined : action?.(o)}>
      <Load query={order}>{(found) => found === null ? <Work><p>There is no such order.</p></Work> : children(found)}</Load>
    </Page>
  )
}
