import { Badge } from '@charis/shared/components/Badge'
import { noConnection } from '@charis/shared/auth/messages'
import { age, lagosTime } from '@charis/shared/lib/dates'
import type { Badge as Words } from '@charis/shared/lib/status'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type ReactElement } from 'react'
import { Link } from 'react-router-dom'
import { resend, useEmailWho, type EmailWho, type Job, type Resent } from '../data'
import { useNotice } from './notice'
import { RowActions } from '@charis/shared/components/Layout'

const templates: Readonly<Record<string, string>> = {
  new_application: 'New application', owner_notice: 'Owner notice', application_approved: 'Application approved', application_declined: 'Application declined', account_closed: 'Account closed', account_reopened: 'Account reopened', test: 'Test email',
  invoice_ready: 'Invoice ready', invoice_settled: 'New invoice, nothing to pay', do_not_pay: 'Do not pay yet', payment_submitted: 'Payment submitted', cancelled_receipt: 'Receipt for a cancelled order', receipt_requested: 'Receipt requested', money_requested: 'Money requested',
  balance_pending: 'Balance pending', payment_corrected: 'Payment corrected', payment_confirmed: 'Payment confirmed', confirmation_withdrawn: 'Confirmation withdrawn', refund_recorded: 'Refund recorded', delivery_date: 'Delivery date', delivered: 'Delivered', delivery_corrected: 'Delivery corrected',
  order_cancelled: 'Order cancelled', order_refunded: 'Order cancelled and refunded', order_reopened: 'Order reopened',
  payout_recorded: 'Payout recorded', payout_voided: 'Payout voided', payout_corrected: 'Payout corrected', payout_account_changed: 'Payout account changed',
  phone_changed: 'Phone number changed', phone_trusted: 'Phone number trusted', branch_linked: 'Supermarket branch linked', share_due: 'Money due from supermarkets', help_reply: 'Ask Charis reply',
}

const page = 25

const minutes = (iso: string | null): number => (iso === null ? 0 : (Date.now() - new Date(iso).getTime()) / 60_000)

const state = (job: Job): Words => {
  switch (job.status) {
    case 'pending': return minutes(job.created_at) > 5 ? { words: `Waiting, ${age(job.created_at).words}`, look: 'attention' } : { words: 'Waiting', look: 'review' }
    case 'sending': return minutes(job.claimed_at) > 10 ? { words: `Sending, ${age(job.claimed_at ?? job.created_at).words}`, look: 'attention' } : { words: 'Sending', look: 'review' }
    case 'sent': return { words: 'Accepted by the email provider', look: 'awaiting' }
    case 'failed': return { words: 'Failed', look: 'attention' }
    case 'unknown': return { words: 'May have been sent', look: 'attention' }
    case 'skipped': return { words: `Skipped: ${job.last_error ?? 'no longer true'}`, look: 'awaiting' }
  }
}

const answer: Readonly<Record<Exclude<Resent['result'], 'confirm'>, string>> = {
  done: 'Queued to send again. The list shows when the email provider accepts it.', replaced: 'A newer email has replaced this one.', skipped: 'This email is no longer true, so it was not sent.', sent: 'This email was sent. Sent emails are kept as a record and are not sent again.',
  out_of_date: 'A newer email or a later change has replaced this one. The portal shows the current position.',
  in_progress: 'This email is still being sent. Wait a few minutes.', no_recipient: 'There is nobody to send it to. Set the notification recipients first.',
}

const Row = ({ job, canResend, who }: Readonly<{ job: Job; canResend: boolean; who: EmailWho | undefined }>): ReactElement => {
  const client = useQueryClient()
  const { show } = useNotice()
  const [ask, setAsk] = useState(false)
  const [reading, setReading] = useState(false)
  const again = useMutation({
    mutationFn: (sure: boolean) => resend(job.id, sure),
    onMutate: () => { show(null) },
    onSuccess: async ({ result }) => {
      setAsk(result === 'confirm')
      if (result === 'confirm') return
      show({ look: result === 'done' ? 'success' : 'waiting', words: answer[result] })
      if (result !== 'no_recipient') await client.invalidateQueries()
    },
  })
  const name = templates[job.template] ?? job.template
  const more = ask || again.isError
  const body = job.payload.text !== undefined && job.payload.text !== ''
  return (
    <>
      <tr className="email-row">
        <td>
          <strong>{name}</strong>
          <span className="second-line">{job.payload.subject}</span>
        </td>
        <td className="cell-sum">
          {who === undefined && job.order_id === null ? <span className="muted">None</span> : (
            <span className="email-links">
              {who !== undefined && <Link to={`/distributors/${who.id}`}>{who.business_name} ({who.dealer_ref})</Link>}
              {job.order_id !== null && <Link to={`/orders/${job.order_id}`}>Open the order</Link>}
            </span>
          )}
        </td>
        <td className="cell-sum">{job.recipient === '' ? 'No recipient' : job.recipient}<span className="second-line">{lagosTime(job.created_at)}</span></td>
        <td className="cell-end"><Badge {...state(job)} />{job.last_error !== null && job.status !== 'sent' && <span className="second-line">{job.last_error}</span>}</td>
        <RowActions>
          {body && <button type="button" className="button-link" aria-expanded={reading} onClick={() => { setReading(!reading) }}>{reading ? 'Hide the email' : 'Show the email'}</button>}
          {canResend && !ask && <button type="button" className="button-link" aria-label={`Resend ${name} to ${job.recipient}`} disabled={again.isPending} onClick={() => { again.mutate(false) }}>Resend</button>}
        </RowActions>
      </tr>
      {body && reading && <tr className="row-note"><td colSpan={5}><p className="email-body">{job.payload.text}</p></td></tr>}
      {more && (
        <tr className="row-note">
          <td colSpan={5}>
            {ask && (
              <div className="confirm">
                <p>The first email may have arrived. Send it again?</p>
                <div className="actions">
                  <button type="button" className="button" disabled={again.isPending} onClick={() => { again.mutate(true) }}>Yes, send again</button>
                  <button type="button" className="button-link" disabled={again.isPending} onClick={() => { setAsk(false); again.reset() }}>Go back</button>
                </div>
              </div>
            )}
            {again.isError && <div className="panel panel-error" role="alert">{noConnection}</div>}
          </td>
        </tr>
      )}
    </>
  )
}

export const Emails = ({ jobs, canResend = false, label = 'Emails' }: Readonly<{ jobs: readonly Job[]; canResend?: boolean; label?: string }>): ReactElement => {
  const ids = [...new Set(jobs.flatMap((j) => (j.distributor_id === null ? [] : [j.distributor_id])))]
  const who = useEmailWho(ids)
  const [more, setMore] = useState(page)
  const limit = canResend ? jobs.length : more
  if (jobs.length === 0) return <p className="muted">Nothing here yet.</p>
  const table = (
    <div className="table-scope"><table className="table table-compact table-wide emails" aria-label={label}>
      <thead><tr><th scope="col">Email</th><th scope="col">Distributor and order</th><th scope="col">To</th><th scope="col">Status</th><th scope="col" className="row-actions"><span className="visually-hidden">Actions</span></th></tr></thead>
      <tbody>{jobs.slice(0, limit).map((job) => <Row key={job.id} job={job} canResend={canResend} who={job.distributor_id === null ? undefined : who.data?.get(job.distributor_id)} />)}</tbody>
    </table></div>
  )
  return (
    <>
      {table}
      <div className="table-foot"><span>{jobs.length > limit ? `Showing ${String(limit)} of ${String(jobs.length)} emails` : jobs.length === 1 ? '1 email' : `${String(jobs.length)} emails`}</span>{jobs.length > limit && <button type="button" className="button-link" onClick={() => { setMore(limit + page) }}>Show {Math.min(page, jobs.length - limit)} more</button>}</div>
    </>
  )
}
