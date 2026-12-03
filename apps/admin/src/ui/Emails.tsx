import { Badge } from '@charis/shared/components/Badge'
import { noConnection } from '@charis/shared/auth/messages'
import { age, lagosTime } from '@charis/shared/lib/dates'
import type { Badge as Words } from '@charis/shared/lib/status'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type ReactElement } from 'react'
import { resend, type Job, type Resent } from '../data'

const templates: Readonly<Record<string, string>> = {
  new_application: 'New application', owner_notice: 'Owner notice', application_approved: 'Application approved', application_declined: 'Application declined', account_closed: 'Account closed', account_reopened: 'Account reopened', test: 'Test email',
  invoice_ready: 'Invoice ready', invoice_settled: 'New invoice, nothing to pay', do_not_pay: 'Do not pay yet', payment_submitted: 'Payment submitted', cancelled_receipt: 'Receipt for a cancelled order', receipt_requested: 'Receipt requested', money_requested: 'Money requested',
  balance_pending: 'Balance pending', payment_corrected: 'Payment corrected', payment_confirmed: 'Payment confirmed', confirmation_withdrawn: 'Confirmation withdrawn', refund_recorded: 'Refund recorded', delivery_date: 'Delivery date', delivered: 'Delivered', delivery_corrected: 'Delivery corrected',
  order_cancelled: 'Order cancelled', order_refunded: 'Order cancelled and refunded', order_reopened: 'Order reopened',
}

const minutes = (iso: string | null): number => (iso === null ? 0 : (Date.now() - new Date(iso).getTime()) / 60_000)

const state = (job: Job): Words => {
  if (!job.can_resend && job.replaced_by === null && job.status !== 'sent' && job.status !== 'skipped') return { words: `${job.status === 'failed' ? 'Failed' : 'Not sent'}. The order has moved on, so it is not sent`, look: 'awaiting' }
  switch (job.status) {
    case 'pending': return minutes(job.created_at) > 5 ? { words: `Waiting, ${age(job.created_at).words}`, look: 'attention' } : { words: 'Waiting', look: 'review' }
    case 'sending': return minutes(job.claimed_at) > 10 ? { words: `Sending, ${age(job.claimed_at ?? job.created_at).words}`, look: 'attention' } : { words: 'Sending', look: 'review' }
    case 'sent': return { words: 'Accepted by the email provider', look: 'awaiting' }
    case 'failed': return { words: 'Failed', look: 'attention' }
    case 'unknown': return { words: 'May have been sent', look: 'attention' }
    case 'skipped': return { words: `Skipped: ${job.last_error ?? 'no longer true'}`, look: 'awaiting' }
  }
}

const plain = (job: Job): string => (job.status === 'pending' ? 'Waiting' : job.status === 'sending' ? 'Sending' : state(job).words)

const answer: Readonly<Record<Exclude<Resent['result'], 'confirm'>, string>> = {
  done: 'Queued to send again. The list shows when the email provider accepts it.', replaced: 'A newer email has replaced this one.', skipped: 'This email is no longer true, so it was not sent.',
  out_of_date: 'A newer email or a later change has replaced this one. The portal shows the current position.',
  in_progress: 'This email is still being sent. Wait a few minutes.', no_recipient: 'There is nobody to send it to. Set the notification recipients first.',
}

const Row = ({ job }: Readonly<{ job: Job }>): ReactElement => {
  const client = useQueryClient()
  const [ask, setAsk] = useState(false)
  const again = useMutation({
    mutationFn: (sure: boolean) => resend(job.id, sure),
    onSuccess: async ({ result }) => {
      setAsk(result === 'confirm')
      if (result === 'done') await client.invalidateQueries()
    },
  })
  const name = templates[job.template] ?? job.template
  return (
    <li className="email">
      <div className="email-words">
        <strong>{name}</strong>
        <span className="muted">{job.recipient === '' ? 'No recipient' : job.recipient} · {lagosTime(job.created_at)}</span>
        {job.replaced_by === null ? <Badge {...state(job)} /> : <span>{job.status === 'skipped' ? null : `${plain(job)}. `}<a href={`#email-${job.replaced_by}`}>{job.status === 'skipped' ? 'Replaced by a newer email' : 'See the newer email'}</a></span>}
        {job.last_error !== null && job.status !== 'skipped' && <span className="muted">{job.last_error}</span>}
      </div>
      <span id={`email-${job.id}`} />
      {job.can_resend && !ask && <button type="button" className="button button-secondary" aria-label={`Resend ${name} to ${job.recipient}`} disabled={again.isPending} onClick={() => { again.mutate(false) }}>Resend</button>}
      {ask && (
        <div className="confirm">
          <p>The first email may have arrived. Send it again?</p>
          <div className="actions">
            <button type="button" className="button" disabled={again.isPending} onClick={() => { again.mutate(true) }}>Yes, send again</button>
            <button type="button" className="button button-secondary" onClick={() => { setAsk(false); again.reset() }}>Go back</button>
          </div>
        </div>
      )}
      {again.data !== undefined && again.data.result !== 'confirm' && <div className="panel panel-neutral" role="status">{answer[again.data.result]}</div>}
      {again.isError && <div className="panel panel-error" role="alert">{noConnection}</div>}
    </li>
  )
}

export const Emails = ({ jobs }: Readonly<{ jobs: readonly Job[] }>): ReactElement => (jobs.length === 0 ? <p className="muted">Nothing here yet.</p> : <ul className="plain-list">{jobs.map((job) => <Row key={job.id} job={job} />)}</ul>)
