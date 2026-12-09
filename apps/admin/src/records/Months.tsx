import { Confirm } from '@charis/shared/components/Confirm'
import { lagosTime } from '@charis/shared/lib/dates'
import { useState, type ReactElement } from 'react'
import { Load } from '../ui/Load'
import { useMonths, type MonthRow } from './data'
import { downloadCsv, firstDay, StaleNotice, useBase, MonthBadge, monthStatusWords, Reason, RecordsPage, ReplyPanel, reasonError, SendAgain, thisMonth } from './parts'
import { ChangedPanel } from './Report'
import { useSender } from './requests'
import { monthWords } from './words'

const eventLine = (e: MonthRow['events'][number]): string => `${e.action === 'locked' ? 'Locked' : 'Reopened'} by ${e.by}, ${lagosTime(e.at)}${e.reason === null ? '' : `: “${e.reason}”`}`

const MonthCard = ({ row }: Readonly<{ row: MonthRow }>): ReactElement => {
  const sender = useSender('month', row.month)
  const base = useBase(row.version)
  const [reason, setReason] = useState('')
  const [reasonErr, setReasonErr] = useState<string | undefined>(undefined)
  const [all, setAll] = useState(false)
  const [saved, setSaved] = useState<string | null>(null)
  const reopens = row.events.filter((e) => e.action === 'reopened').length
  const future = row.month > thisMonth()
  const done = (what: 'locked' | 'reopened'): void => { setSaved(`Saved. ${monthWords(row.month)} is ${what}. Download the Months CSV and keep it with your records.`) }
  const lock = (): void => { void sender.send('br_lock_month', base.key, { month: firstDay(row.month), expected_version: base.version }).then((r) => { base.answer(r); if (r?.result === 'done') done('locked') }) }
  const reopen = (): void => { void sender.send('br_reopen_month', base.key, { month: firstDay(row.month), expected_version: base.version, reason: reason.trim() }).then((r) => { base.answer(r); if (r?.result === 'done') { setReason(''); done('reopened') } }) }
  const waiting = sender.waiting !== null && sender.reply === null
  const action = sender.waiting?.name === 'br_reopen_month' ? 'reopened' : 'locked'
  const events = all ? row.events : row.events.slice(-3)
  return (
    <li className="work-panel month-card">
      <div className="records-head">
        <h2>{monthWords(row.month)}</h2>
        <MonthBadge status={row.status} />
        {row.locked_by !== null && row.locked_at !== null && <span className="muted">Last locked by {row.locked_by}, {lagosTime(row.locked_at)}</span>}
      </div>
      {saved !== null && <div className="panel panel-success" role="status">{saved}</div>}
      {waiting && <SendAgain sender={sender} onAnswer={(r) => { base.answer(r); if (r?.result === 'done') done(action) }} words={<p>{action === 'reopened' ? 'Reopen' : 'Lock'} {monthWords(row.month)}</p>} />}
      <ReplyPanel sender={sender} context={{ locked: 'entry' }} />
      {sender.reply?.result !== 'stale' && <StaleNotice stale={base.stale} last={row.events.at(-1) ?? null} />}
      <ChangedPanel month={row.month} changed={row.changed} />
      {row.events.length > 0 && (
        <>
          <ol className="plain-list">{events.map((e) => <li key={e.at}>{eventLine(e)}</li>)}</ol>
          {reopens > 0 && !all && row.events.length > 3 && <button type="button" className="link-button" onClick={() => { setAll(true) }}>Reopened {reopens} {reopens === 1 ? 'time' : 'times'}: show all</button>}
        </>
      )}
      {!waiting && (row.status === 'locked'
        ? (
          <>
            <Reason label="Why reopen it? (needed)" value={reason} change={setReason} error={reasonErr} />
            <Confirm action="Reopen" confirm={`Yes, reopen ${monthWords(row.month)}`} busy={sender.busy} disabled={base.stale} check={() => { const e = reasonError(reason); setReasonErr(e); return e === undefined }} run={reopen}>
              <p>Reopen {monthWords(row.month)}? Records dated in it can then be changed.</p>
            </Confirm>
          </>
        )
        : (
          <Confirm action={row.status === 'reopened' ? 'Lock again' : 'Lock'} confirm={`Yes, lock ${monthWords(row.month)}`} busy={sender.busy} disabled={future || base.stale} check={() => true} run={lock}>
            <p>Lock {monthWords(row.month)}? Nothing dated in it can then be recorded or changed until it is reopened.</p>
          </Confirm>
        ))}
    </li>
  )
}

export const Months = (): ReactElement => {
  const months = useMonths()
  return (
    <RecordsPage title="Months">
      <Load query={months}>{(m) => (
        <>
          <div className="actions"><button type="button" className="button button-secondary" onClick={() => {
            downloadCsv('months.csv', [['Month', 'Status', 'Locked by', 'Locked at', 'Events', 'Distributor sales changed', 'Supermarket sales changed', 'Payouts changed'],
              ...m.rows.map((r) => [r.month, monthStatusWords[r.status], r.locked_by ?? '', r.locked_at ?? '', r.events.map(eventLine).join(' | '),
                r.changed === null ? '' : { amount: r.changed.sales_distributor }, r.changed === null ? '' : { amount: r.changed.sales_supermarket }, r.changed === null ? '' : { amount: r.changed.payouts }])])
          }}>Download CSV</button></div>
          <ul className="plain-list">{m.rows.map((r) => <MonthCard key={r.month} row={r} />)}</ul>
        </>
      )}</Load>
    </RecordsPage>
  )
}
