import { Confirm } from '@charis/shared/components/Confirm'
import { lagosTime } from '@charis/shared/lib/dates'
import { RowActionGap, RowActions } from '@charis/shared/components/Layout'
import { useEffect, useRef, useState, type ReactElement } from 'react'
import { Load } from '../ui/Load'
import { useMonths, type MonthRow } from './data'
import { downloadCsv, firstDay, StaleNotice, useBase, MonthBadge, monthStatusWords, Reason, RecordsPage, ReplyPanel, reasonError, RowNote, SendAgain, thisMonth } from './parts'
import { ChangedPanel } from './Report'
import { useSender } from './requests'
import { monthWords, replyPanel } from './words'

const eventLine = (e: MonthRow['events'][number]): string => `${e.action === 'locked' ? 'Locked' : 'Reopened'} by ${e.by}, ${lagosTime(e.at)}${e.reason === null ? '' : `: “${e.reason}”`}`

const LockAsk = ({ month, busy, run, close }: Readonly<{ month: string; busy: boolean; run: () => void; close: () => void }>): ReactElement => {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { box.current?.focus() }, [])
  return (
    <div ref={box} className="confirm" role="group" aria-label="Confirm: Lock" tabIndex={-1} onKeyDown={(event) => { if (event.key === 'Escape') close() }}>
      <p>Lock {monthWords(month)}? Nothing dated in it can then be recorded or changed until it is reopened.</p>
      <div className="actions">
        <button type="button" className="button" disabled={busy} onClick={() => { run(); close() }}>Yes, lock {monthWords(month)}</button>
        <button type="button" className="button-link" disabled={busy} onClick={close}>Go back</button>
      </div>
    </div>
  )
}

const MonthRows = ({ row }: Readonly<{ row: MonthRow }>): ReactElement => {
  const sender = useSender('month', row.month)
  const base = useBase(row.version)
  const [reason, setReason] = useState('')
  const [reasonErr, setReasonErr] = useState<string | undefined>(undefined)
  const [all, setAll] = useState(false)
  const [saved, setSaved] = useState<string | null>(null)
  const [open, setOpen] = useState<'lock' | 'reopen' | 'history' | null>(null)
  const opener = useRef<HTMLButtonElement | null>(null)
  const reopens = row.events.filter((e) => e.action === 'reopened').length
  const future = row.month > thisMonth()
  const name = monthWords(row.month)
  const done = (what: 'locked' | 'reopened'): void => { setSaved(`Saved. ${name} is ${what}. Download the Months CSV and keep it with your records.`) }
  const lock = (): void => { void sender.send('br_lock_month', base.key, { month: firstDay(row.month), expected_version: base.version }).then((r) => { base.answer(r); if (r?.result === 'done') done('locked') }) }
  const reopen = (): void => { void sender.send('br_reopen_month', base.key, { month: firstDay(row.month), expected_version: base.version, reason: reason.trim() }).then((r) => { base.answer(r); if (r?.result === 'done') { setReason(''); setOpen(null); done('reopened') } }) }
  const waiting = sender.waiting !== null && sender.reply === null
  const action = sender.waiting?.name === 'br_reopen_month' ? 'reopened' : 'locked'
  const events = all ? row.events : row.events.slice(-3)
  const toggle = (what: 'lock' | 'reopen' | 'history', target: HTMLButtonElement): void => { opener.current = target; setOpen(open === what ? null : what) }
  const close = (): void => { setOpen(null); opener.current?.focus() }
  const lockWords = row.status === 'reopened' ? 'Lock again' : 'Lock'
  const stale = sender.reply?.result !== 'stale' && base.stale
  const notes = saved !== null || waiting || replyPanel(sender.reply, sender.offline, { locked: 'entry' }) !== null || stale || row.changed !== null
  return (
    <tbody className="month-rows">
      <tr>
        <td><strong className="name">{name}</strong>{row.locked_by !== null && row.locked_at !== null && <span className="second-line">Last locked by {row.locked_by}, {lagosTime(row.locked_at)}</span>}</td>
        <td className="card-first"><MonthBadge status={row.status} /></td>
        <RowActions>
          {!waiting && (row.status === 'locked'
            ? <button type="button" className="button-link" aria-expanded={open === 'reopen'} aria-label={`Reopen ${name}`} disabled={base.stale} onClick={(event) => { toggle('reopen', event.currentTarget) }}>Reopen</button>
            : <button type="button" className="button-link" aria-expanded={open === 'lock'} aria-label={`${lockWords} ${name}`} disabled={future || base.stale} onClick={(event) => { toggle('lock', event.currentTarget) }}>{lockWords}</button>)}
          {row.events.length > 0 ? <button type="button" className="button-link" aria-expanded={open === 'history'} aria-label={`History for ${name}`} onClick={(event) => { toggle('history', event.currentTarget) }}>History</button> : <RowActionGap words="History" />}
        </RowActions>
      </tr>
      {notes && (
        <RowNote span={3}>
          {saved !== null && <div className="panel panel-success" role="status">{saved}</div>}
          {waiting && <SendAgain sender={sender} onAnswer={(r) => { base.answer(r); if (r?.result === 'done') done(action) }} words={<p>{action === 'reopened' ? 'Reopen' : 'Lock'} {name}</p>} />}
          <ReplyPanel sender={sender} context={{ locked: 'entry' }} />
          {sender.reply?.result !== 'stale' && <StaleNotice stale={base.stale} last={row.events.at(-1) ?? null} />}
          <ChangedPanel month={row.month} changed={row.changed} />
        </RowNote>
      )}
      {open === 'lock' && !waiting && row.status !== 'locked' && <RowNote span={3}><LockAsk month={row.month} busy={sender.busy} run={lock} close={close} /></RowNote>}
      {open === 'reopen' && !waiting && row.status === 'locked' && (
        <tr className="row-editing">
          <td colSpan={3}>
            <div className="form">
              <Reason label="Why reopen it? (needed)" value={reason} change={setReason} error={reasonErr} />
              <div className="actions">
                <Confirm action="Reopen" confirm={`Yes, reopen ${name}`} busy={sender.busy} disabled={base.stale} check={() => { const e = reasonError(reason); setReasonErr(e); return e === undefined }} run={reopen}>
                  <p>Reopen {name}? Records dated in it can then be changed.</p>
                </Confirm>
                <button type="button" className="button-link" onClick={close}>Cancel</button>
              </div>
            </div>
          </td>
        </tr>
      )}
      {open === 'history' && (
        <RowNote span={3}>
          <ol className="plain-list records-events">{events.map((e) => <li key={e.at}>{eventLine(e)}</li>)}</ol>
          {reopens > 0 && !all && row.events.length > 3 && <button type="button" className="button-link" onClick={() => { setAll(true) }}>Reopened {reopens} {reopens === 1 ? 'time' : 'times'}: show all</button>}
        </RowNote>
      )}
    </tbody>
  )
}

export const Months = (): ReactElement => {
  const months = useMonths()
  return (
    <RecordsPage title="Months">
      <p className="lead">Lock a month once its records are checked. Nothing dated in a locked month can be recorded or changed until it is reopened.</p>
      <Load query={months}>{(m) => (
        <section className="work-panel panel-fit panel-m" aria-labelledby="months-title">
          <div className="panel-head">
            <h2 id="months-title">Months</h2>
            <button type="button" className="button-link" onClick={() => {
              downloadCsv('months.csv', [['Month', 'Status', 'Locked by', 'Locked at', 'Events', 'Distributor sales changed', 'Supermarket sales changed', 'Payouts changed'],
                ...m.rows.map((r) => [r.month, monthStatusWords[r.status], r.locked_by ?? '', r.locked_at ?? '', r.events.map(eventLine).join(' | '),
                  r.changed === null ? '' : { amount: r.changed.sales_distributor }, r.changed === null ? '' : { amount: r.changed.sales_supermarket }, r.changed === null ? '' : { amount: r.changed.payouts }])])
            }}>Download CSV</button>
          </div>
          <table className="table table-compact">
            <thead><tr><th>Month</th><th>Status</th><th className="row-actions"><span className="visually-hidden">Actions</span></th></tr></thead>
            {m.rows.map((r) => <MonthRows key={r.month} row={r} />)}
          </table>
        </section>
      )}</Load>
    </RecordsPage>
  )
}
