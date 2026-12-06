import { contactUrl, noConnection } from '@charis/shared/auth/messages'
import { Panel } from '@charis/shared/components/Panel'
import { saveBlob } from '@charis/shared/lib/files'
import { wordingPanel } from '@charis/shared/lib/status'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type ReactElement, type ReactNode } from 'react'
import { BiDownload } from 'react-icons/bi'
import { useParams } from 'react-router-dom'
import { makePdf, openFile, useOrder, type FullOrder } from '../data/data'
import { Load } from '../data/Load'
import { Page } from '../layout/Page'
import { WithContact } from './contact'
import { balance, OrderBadges, words } from './words'

export const Download = ({ order: o }: Readonly<{ order: FullOrder }>): ReactElement => {
  const get = useMutation({ mutationFn: () => openFile('invoice-pdf', { id: o.invoice.id, action: 'download' }), onSuccess: (blob) => { saveBlob(blob, `${o.invoice_number}.pdf`) } })
  if (!o.invoice.can_download) return <span className="muted">Invoice not available to download</span>
  return (
    <div className="stack">
      <button type="button" className="button button-secondary button-start" disabled={get.isPending} onClick={() => { get.mutate() }}><BiDownload size={18} aria-hidden />Download invoice (PDF)</button>
      {get.isError && <div className="panel panel-error" role="alert">{noConnection}</div>}
    </div>
  )
}

export const Retry = ({ order: o }: Readonly<{ order: FullOrder }>): ReactElement => {
  const client = useQueryClient()
  const retry = useMutation({ mutationFn: () => makePdf(o.invoice.id), onSettled: () => client.invalidateQueries() })
  return (
    <>
      <button type="button" className="button button-secondary button-start" disabled={retry.isPending} onClick={() => { retry.mutate() }}>Retry</button>
      {retry.isError && <span className="plain">{noConnection}</span>}
    </>
  )
}

export const Receipt = ({ id, type }: Readonly<{ id: string; type: string }>): ReactElement => {
  const [url, setUrl] = useState<string>()
  const open = useMutation({ mutationFn: () => openFile('get-receipt', { id }), onSuccess: (blob) => { setUrl(URL.createObjectURL(blob)) } })
  const label = type === 'application/pdf' ? 'PDF' : 'picture'
  if (url !== undefined) return type === 'application/pdf' ? <a href={url} target="_blank" rel="noopener">Open the PDF in a new tab</a> : <img className="receipt-image" src={url} alt="Your receipt" />
  return (
    <>
      <button type="button" className="button button-secondary button-start" disabled={open.isPending} onClick={() => { open.mutate() }}>Open receipt ({label})</button>
      {open.isError && <div className="panel panel-error" role="alert">{noConnection}</div>}
    </>
  )
}

export const Message = ({ order: o, full, children }: Readonly<{ order: FullOrder; full: boolean; children?: ReactNode }>): ReactElement => {
  const said = o.closure?.customer_message ?? o.attention_message
  const owes = balance(o)
  return (
    <>
      <Panel look={wordingPanel[o.wording]} large>
        <strong className="message"><WithContact text={words(o, full)} /></strong>
        {said !== null && <p className="plain">From Charis: {said}</p>}
        {o.wording === 'refunded' && o.closure?.receipt_since === true && <p className="plain">Receipt received.</p>}
        {o.delivery_note !== null && (o.wording === 'ready' || o.wording === 'overdue') && <p className="plain">From Charis: {o.delivery_note}</p>}
        {children}
      </Panel>
      {owes !== null && <Panel look="waiting"><strong><WithContact text={owes} /></strong></Panel>}
    </>
  )
}

export const ContactCharis = (): ReactElement => <a href={contactUrl}>Contact Charis</a>

export const OrderScreen = ({ title, head, children }: Readonly<{ title: (o: FullOrder) => string; head?: (o: FullOrder) => ReactNode; children: (o: FullOrder) => ReactNode }>): ReactElement => {
  const order = useOrder(useParams()['id'] ?? '')
  const o = order.data ?? null
  return (
    <Page title={o === null ? 'Order' : title(o)}>
      <Load query={order}>
        {(found) => found === null
          ? <><h1>Order not found</h1><p>Check the address, or open it from your orders.</p></>
          : <>{head === undefined ? <div className="title-row"><h1>{title(found)}</h1><OrderBadges order={found} /></div> : head(found)}{children(found)}</>}
      </Load>
    </Page>
  )
}
