import { Badge } from '@charis/shared/components/Badge'
import { Confirm } from '@charis/shared/components/Confirm'
import { Field, type FieldSize } from '@charis/shared/components/Field'
import { lagosTime, today } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import type { Look } from '@charis/shared/lib/status'
import { useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useAccount } from '../auth/account'
import { openFile, saveBlob } from '../files'
import { AreaInput } from '../ui/Inputs'
import { Page } from '../ui/Page'
import { methodSchema, uploadRecordFile, useMonths, useSettings, type Reply, type History, type LoanStatus, type MonthStatus, type RecordFile } from './data'
import type { Sender } from './requests'
import { lockedWords, methodWords, monthWords, replyPanel, sayWhy, sendAgainWords, staleWords, tooLong, type Context } from './words'

const sections = [
  ['/records', 'Monthly report'], ['/records/entries', 'Entries'], ['/records/salaries', 'Salaries'], ['/records/loans', 'Loans'],
  ['/records/reports', 'Reports'], ['/records/months', 'Months'], ['/records/settings', 'Categories and payees'],
] as const

const SectionNav = (): ReactElement => {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const current = [...sections].reverse().find(([to]) => to === '/records' ? pathname === '/records' : pathname.startsWith(to))?.[0] ?? '/records'
  const id = useId()
  return (
    <>
      <nav className="side records-side" aria-label="Business records">{sections.map(([to, words]) => <NavLink key={to} to={to} end={to === '/records'} aria-current={current === to ? 'page' : undefined}>{words}</NavLink>)}</nav>
      <div className="field records-pick">
        <label htmlFor={id}>Business records</label>
        <select id={id} value={current} onChange={(event) => { void navigate(event.target.value) }}>{sections.map(([to, words]) => <option key={to} value={to}>{words}</option>)}</select>
      </div>
    </>
  )
}

const arrivedSchema = z.object({ notice: z.object({ look: z.enum(['success', 'waiting']), words: z.string() }) })
export type Arrived = z.infer<typeof arrivedSchema>
export const arriveWith = (look: 'success' | 'waiting', words: string): Arrived => ({ notice: { look, words } })

export const RecordsPage = ({ title, heading, back, action, children }: Readonly<{ title: string; heading?: ReactNode; back?: Readonly<{ to: string; words: string }>; action?: ReactNode; children: ReactNode }>): ReactElement => {
  const location = useLocation()
  const state: unknown = location.state
  const arrived = arrivedSchema.safeParse(state)
  return (
    <Page title={title} heading={heading ?? title} {...(back === undefined ? {} : { back })} {...(action === undefined ? {} : { action })}>
      <div className="settings records">
        <SectionNav />
        <div className="stack">
          {arrived.success && <div className={`panel panel-${arrived.data.notice.look}`} role="status">{arrived.data.notice.words}</div>}
          {children}
        </div>
      </div>
    </Page>
  )
}

export const thisMonth = (): string => today().slice(0, 7)
export const addMonths = (month: string, n: number): string => {
  const [y, m] = [Number(month.slice(0, 4)), Number(month.slice(5, 7))]
  const index = y * 12 + (m - 1) + n
  return `${String(Math.floor(index / 12))}-${String((index % 12) + 1).padStart(2, '0')}`
}
export const lastFullMonth = (): string => addMonths(thisMonth(), -1)
export const firstDay = (month: string): string => `${month.slice(0, 7)}-01`
export const lastDay = (month: string): string => {
  const [y, m] = [Number(month.slice(0, 4)), Number(month.slice(5, 7))]
  return `${month.slice(0, 7)}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, '0')}`
}
const monthCount = (first: string): number => {
  const [y, m] = [Number(first.slice(0, 4)), Number(first.slice(5, 7))]
  const [ny, nm] = [Number(thisMonth().slice(0, 4)), Number(thisMonth().slice(5, 7))]
  return Math.max(1, (ny - y) * 12 + (nm - m) + 1)
}
export const monthOptions = (first = addMonths(thisMonth(), -35), extra: string | null = null): readonly (readonly [string, string])[] => {
  const from = extra !== null && extra < first ? extra : first
  return Array.from({ length: monthCount(from) }, (_, n) => addMonths(thisMonth(), -n)).map((m) => [m, monthWords(m)] as const)
}
export const useFirstMonth = (): string => {
  const months = useMonths()
  const oldest = months.data?.rows.at(-1)?.month
  const floor = addMonths(thisMonth(), -35)
  return oldest !== undefined && oldest < floor ? oldest : floor
}
export const isMonth = (value: string | null): value is string => value !== null && /^\d{4}-(0[1-9]|1[0-2])$/.test(value)

const monthLook: Readonly<Record<MonthStatus, readonly [string, Look]>> = { open: ['Open', 'awaiting'], locked: ['Locked', 'delivered'], reopened: ['Reopened', 'review'] }
export const MonthBadge = ({ status }: Readonly<{ status: MonthStatus }>): ReactElement => <Badge words={monthLook[status][0]} look={monthLook[status][1]} />
const loanLook: Readonly<Record<LoanStatus, readonly [string, Look]>> = { voided: ['Voided', 'cancelled'], paid_off: ['Paid off', 'confirmed'], not_repaid: ['Not repaid yet', 'awaiting'], being_repaid: ['Being repaid', 'awaiting'] }
export const loanWords: Readonly<Record<LoanStatus, string>> = { voided: 'Voided', paid_off: 'Paid off', not_repaid: 'Not repaid yet', being_repaid: 'Being repaid' }
export const monthStatusWords: Readonly<Record<MonthStatus, string>> = { open: 'Open', locked: 'Locked', reopened: 'Reopened' }
export const LoanBadge = ({ status }: Readonly<{ status: LoanStatus }>): ReactElement => <Badge words={loanLook[status][0]} look={loanLook[status][1]} />
export const VoidedBadge = (): ReactElement => <Badge words="Voided" look="cancelled" />
export const OnBadge = ({ on }: Readonly<{ on: boolean }>): ReactElement => <Badge words={on ? 'On' : 'Switched off'} look={on ? 'confirmed' : 'awaiting'} />

export const Amount = ({ kobo, voided = false }: Readonly<{ kobo: number; voided?: boolean }>): ReactElement => voided ? <s className="muted">{money(kobo)}</s> : <>{money(kobo)}</>

export const Pills = <T extends string>({ label, options, value, change, error, help, disabled = false }: Readonly<{ label: string; options: readonly (readonly [T, string])[]; value: T | ''; change: (value: T) => void; error?: string | undefined; help?: string | undefined; disabled?: boolean }>): ReactElement => {
  const id = useId()
  return (
    <fieldset className="field pills" aria-describedby={error === undefined ? undefined : `${id}-error`}>
      <legend>{label}</legend>
      <div className="tabs">{options.map(([key, words]) => <button key={key} type="button" className="chip" aria-pressed={value === key} disabled={disabled} onClick={() => { change(key) }}>{words}</button>)}</div>
      {help !== undefined && <span className="field-help">{help}</span>}
      {error !== undefined && <span id={`${id}-error`} className="field-error">{error}</span>}
    </fieldset>
  )
}

export const LockedPanel = ({ month, what }: Readonly<{ month: string; what: 'entry' | 'loan' | 'new' | 'salary' }>): ReactElement => (
  <div className="panel panel-waiting" role="status">{lockedWords(month, what)} <Link to="/records/months">Go to Months</Link></div>
)

export const ReplyPanel = ({ sender, context, children }: Readonly<{ sender: Sender; context: Context; children?: ReactNode }>): ReactElement | null => {
  const box = useRef<HTMLDivElement>(null)
  const shown = replyPanel(sender.reply, sender.offline, context)
  useEffect(() => { if (shown !== null) box.current?.scrollIntoView({ block: 'nearest' }) }, [shown])
  if (shown === null) return null
  return <div ref={box} className={`panel panel-${shown.look}`} role={shown.look === 'error' ? 'alert' : 'status'}>{shown.words}{children}</div>
}

export const SendAgain = ({ sender, words, onAnswer }: Readonly<{ sender: Sender; words: ReactNode; onAnswer?: (reply: Reply | null) => void }>): ReactElement => (
  <div className="panel panel-waiting" role="status">
    <p>{sendAgainWords}</p>
    {words}
    <div className="actions"><button type="button" className="button" disabled={sender.busy} onClick={() => { void sender.again().then((reply) => { onAnswer?.(reply) }) }}>Send it again</button></div>
  </div>
)

export type Base = Readonly<{ version: number; key: string; stale: boolean; answer: (reply: Reply | null) => void; expect: () => void }>
export const useBase = (current: number): Base => {
  const [version, setVersion] = useState(current)
  const [after, setAfter] = useState<number | null>(null)
  const [stale, setStale] = useState(false)
  const [key, setKey] = useState(() => crypto.randomUUID())
  useEffect(() => {
    if (after === null || current <= after) return
    if (current === after + 1) setVersion(current)
    else setStale(true)
    setAfter(null)
  }, [current, after])
  return {
    version, key, stale,
    answer: (reply) => {
      if (reply === null) return
      setKey(crypto.randomUUID())
      if (reply.result === 'done' || reply.result === 'already_recorded') setAfter(version)
      if (reply.result === 'stale') setStale(true)
    },
    expect: () => { setAfter(version) },
  }
}

export const StaleNotice = ({ stale, last = null }: Readonly<{ stale: boolean; last?: Readonly<{ by: string; at: string }> | null }>): ReactElement | null =>
  stale ? <div className="panel panel-waiting" role="status">{staleWords(last ?? { by: null, at: null })}</div> : null

export const Reason = ({ label, value, change, error }: Readonly<{ label: string; value: string; change: (value: string) => void; error: string | undefined }>): ReactElement => (
  <AreaInput label={label} value={value} change={change} error={error} />
)
export const reasonError = (text: string): string | undefined => (text.trim() === '' ? sayWhy : text.trim().length > 500 ? tooLong(500) : undefined)

export type HistoryRow = Readonly<{ key: string; action: string; by: string; at: string; reason: string | null; detail?: ReactNode }>
const actionWords: Readonly<Record<string, string>> = {
  recorded: 'Recorded', created: 'Added', edited: 'Changed', voided: 'Voided', switched_off: 'Switched off', switched_on: 'Switched on', file_added: 'Receipt added', file_removed: 'Receipt removed',
}
export const HistoryList = ({ rows, title = 'History', inline = false }: Readonly<{ rows: readonly HistoryRow[]; title?: string; inline?: boolean }>): ReactElement => (
  <section className={inline ? 'stack records-history' : 'work-panel panel-form'}>
    {inline ? <h3>{title}</h3> : <h2>{title}</h2>}
    {rows.length === 0 ? <p className="muted">Nothing changed yet.</p> : (
      <ol className="plain-list">
        {rows.map((r) => <li key={r.key}><strong>{actionWords[r.action] ?? r.action}</strong> by {r.by}, {lagosTime(r.at)}{r.reason !== null && r.reason !== '' && <>: “{r.reason}”</>}{r.detail}</li>)}
      </ol>
    )}
  </section>
)

const fieldNames: Readonly<Record<string, string>> = {
  name: 'Name', kind: 'Kind', paid_on: 'Date', amount_kobo: 'Amount', interest_kobo: 'Interest part', category_id: 'Category', payee_id: 'Paid to or from', method: 'Method', reference: 'Reference', note: 'Note',
  active: 'On', role_title: 'Role', usual_pay_kobo: 'Usual pay', started_on: 'Started', left_on: 'Left', received_on: 'Date received', terms_note: 'Terms', lender_payee_id: 'Lender',
}
export type Names = Readonly<Record<string, string>>
const show = (key: string, value: unknown, names: Names): string => {
  if (value === null || value === undefined) return 'None'
  if (key.endsWith('_kobo') && typeof value === 'number') return money(value)
  if (key.endsWith('_id') && typeof value === 'string') return names[value] ?? 'Another one'
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  const method = methodSchema.safeParse(value)
  if (key === 'method' && method.success) return methodWords[method.data]
  return typeof value === 'string' || typeof value === 'number' ? String(value) : 'Changed'
}
export const changes = (before: Readonly<Record<string, unknown>> | null, after: Readonly<Record<string, unknown>> | null, names: Names = {}): ReactNode => {
  if (before === null || after === null) return null
  const lines = Object.keys(fieldNames).filter((k) => k in after && JSON.stringify(before[k]) !== JSON.stringify(after[k]))
  return lines.length === 0 ? null : <ul className="changes">{lines.map((k) => <li key={k}>{fieldNames[k]}: {show(k, before[k], names)} to {show(k, after[k], names)}</li>)}</ul>
}
export const historyRows = (list: readonly History[], names: Names = {}): readonly HistoryRow[] => list.map((h, n) => ({ key: `${h.at}-${String(n)}`, action: h.action, by: h.by, at: h.at, reason: h.reason, detail: changes(h.before, h.after, names) }))
export const useNames = (): Names => {
  const settings = useSettings()
  const s = settings.data
  if (s === undefined) return {}
  return Object.fromEntries([...s.payees.map((p) => [p.id, p.name] as const), ...s.groups.flatMap((g) => g.categories.map((c) => [c.id, `${g.name} › ${c.name}`] as const))])
}

const csvCell = (value: string): string => `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replace(/"/g, '""')}"`
export const nairaCell = (kobo: number): string => (kobo / 100).toFixed(2)
export type Cell = string | Readonly<{ amount: number }>
export const downloadCsv = (name: string, rows: readonly (readonly Cell[])[]): void => {
  const text = rows.map((row) => row.map((cell) => (typeof cell === 'string' ? csvCell(cell) : nairaCell(cell.amount))).join(',')).join('\r\n')
  saveBlob(new Blob([`\uFEFF${text}`], { type: 'text/csv;charset=utf-8' }), name)
}

const types = ['application/pdf', 'image/jpeg', 'image/png']
const limit = 10 * 1024 * 1024
export type Receipt = Readonly<{ id: string; name: string; size: number; file: File; state: 'waiting' | 'uploading' | 'uploaded' | 'error'; error?: string | undefined; path?: string | undefined; key?: string | undefined }>
const size = (bytes: number): string => (bytes < 1024 * 1024 ? `${String(Math.max(1, Math.round(bytes / 1024)))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`)

export type Receipts = Readonly<{ items: readonly Receipt[]; refused: readonly string[]; choose: (files: FileList | null) => void; remove: (id: string) => void; paths: readonly string[]; uploading: boolean; failed: boolean; reset: () => void }>

export const useReceipts = (requestKey: string, room = 3): Receipts => {
  const account = useAccount()
  const userId = account.state === 'staff' ? account.userId : ''
  const [items, setItems] = useState<readonly Receipt[]>([])
  const [refused, setRefused] = useState<readonly string[]>([])
  const update = (id: string, change: Partial<Receipt>): void => { setItems((now) => now.map((i) => (i.id === id ? { ...i, ...change } : i))) }
  const start = (item: Receipt, key: string): void => {
    const path = `${userId}/${key}/${crypto.randomUUID()}`
    update(item.id, { state: 'uploading', key, path: undefined })
    uploadRecordFile(path, item.file).then(() => { update(item.id, { state: 'uploaded', path, key }) }, () => { update(item.id, { state: 'error', error: `${item.name} couldn't be added. Try again, or choose another file.` }) })
  }
  useEffect(() => {
    items.filter((i) => i.key !== requestKey && i.state !== 'uploading' && i.state !== 'error').forEach((i) => { start(i, requestKey) })
  }, [requestKey])
  const choose = (files: FileList | null): void => {
    const bad: string[] = []
    const good: Receipt[] = []
    for (const file of Array.from(files ?? [])) {
      if (!types.includes(file.type)) bad.push(`${file.name} couldn't be added. Use PDF, JPG or PNG. On an iPhone, take a screenshot of the receipt and choose that.`)
      else if (file.size > limit || file.size === 0) bad.push(`${file.name} couldn't be added. Use a file up to 10 MB.`)
      else if (items.length + good.length >= room) bad.push('Up to 3 files. Remove one to add another.')
      else good.push({ id: crypto.randomUUID(), name: file.name, size: file.size, file, state: 'waiting' })
    }
    setRefused(bad)
    setItems((now) => [...now, ...good])
    good.forEach((g) => { start(g, requestKey) })
  }
  return {
    items, refused, choose, remove: (id) => { setItems((now) => now.filter((i) => i.id !== id)) },
    paths: items.flatMap((i) => (i.state === 'uploaded' && i.key === requestKey && i.path !== undefined ? [i.path] : [])),
    uploading: items.some((i) => i.state === 'waiting' || i.state === 'uploading' || i.key !== requestKey), failed: items.some((i) => i.state === 'error'),
    reset: () => { setItems([]); setRefused([]) },
  }
}

const stateWords = { waiting: 'Waiting', uploading: 'Uploading…', uploaded: 'Uploaded', error: '' } as const

export const ReceiptPicker = ({ receipts, disabled = false, label = 'Receipts', help = 'Up to 3 files, PDF, JPG or PNG, 10 MB each.' }: Readonly<{ receipts: Receipts; disabled?: boolean; label?: string; help?: string }>): ReactElement => {
  const id = useId()
  return (
    <div className="field">
      <span className="field-label" id={`${id}-label`}>{label}</span>
      <label className="picker" htmlFor={id}>
        <span>Choose files or take a photo</span>
        <input id={id} type="file" multiple accept="image/jpeg,image/png,application/pdf" disabled={disabled || receipts.items.length >= 3} aria-labelledby={`${id}-label`} aria-describedby={`${id}-help`} onChange={(event) => { receipts.choose(event.target.files); event.target.value = '' }} />
      </label>
      <span className="field-help" id={`${id}-help`}>{help}</span>
      {receipts.refused.map((words) => <span key={words} className="field-error">{words}</span>)}
      {receipts.items.length > 0 && (
        <ul className="plain-list files">
          {receipts.items.map((i) => (
            <li key={i.id} className="file-row">
              <span className="file-name">{i.name}</span><span className="muted">{size(i.size)}</span>
              <span className={i.state === 'error' ? 'field-error' : 'muted'}>{i.state === 'error' ? i.error : stateWords[i.state]}</span>
              <button type="button" className="button-link" aria-label={`Remove ${i.name}`} onClick={() => { receipts.remove(i.id) }}>Remove</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export const saveBlocked = (receipts: Receipts): string | undefined => (receipts.failed ? 'Remove the file that couldn\'t be added, or choose another.' : receipts.uploading ? 'Wait for the receipts to upload.' : undefined)

const fileName = (f: RecordFile, n: number): string => `Receipt ${String(n + 1)} (${f.mime_type === 'application/pdf' ? 'PDF' : f.mime_type === 'image/png' ? 'PNG' : 'JPG'}, ${size(f.size_bytes)})`

export const SavedFiles = ({ files, blocked, onRemove, busy }: Readonly<{ files: readonly RecordFile[]; blocked: boolean; onRemove: (file: RecordFile, reason: string) => void; busy: boolean }>): ReactElement => {
  const [opening, setOpening] = useState<string | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  const [shown, setShown] = useState<Readonly<Record<string, string>>>({})
  const opened = useRef<string[]>([])
  useEffect(() => () => { opened.current.forEach((url) => { URL.revokeObjectURL(url) }) }, [])
  const [reasons, setReasons] = useState<Readonly<Record<string, string>>>({})
  const [errors, setErrors] = useState<Readonly<Record<string, string | undefined>>>({})
  const open = (f: RecordFile): void => {
    setOpening(f.id)
    setFailed(null)
    openFile('get-record-file', { id: f.id }).then((blob) => { const url = URL.createObjectURL(blob); opened.current.push(url); setShown((now) => ({ ...now, [f.id]: url })) }, () => { setFailed(f.id) }).finally(() => { setOpening(null) })
  }
  if (files.length === 0) return <p className="muted">No receipts.</p>
  return (
    <ul className="plain-list files">
      {files.map((f, n) => (
        <li key={f.id} className="file-card">
          <div className="file-row">
            {f.present
              ? <button type="button" className="button-link" disabled={opening === f.id || shown[f.id] !== undefined} onClick={() => { open(f) }}>{fileName(f, n)}</button>
              : <span><span className="field-error">File missing</span> {fileName(f, n)}</span>}
            <span className="muted">Added by {f.added_by}, {lagosTime(f.added_at)}</span>
          </div>
          {failed === f.id && <span className="field-error">The file couldn't be opened. Try again.</span>}
          {shown[f.id] !== undefined && (f.mime_type === 'application/pdf'
            ? <iframe className="receipt" src={shown[f.id]} title={fileName(f, n)} />
            : <img className="receipt-image" src={shown[f.id]} alt={fileName(f, n)} />)}
          {!blocked && (
            <Confirm action="Remove" confirm="Yes, remove it" destructive busy={busy}
              check={() => { const e = reasonError(reasons[f.id] ?? ''); setErrors({ ...errors, [f.id]: e }); return e === undefined }}
              run={() => { onRemove(f, (reasons[f.id] ?? '').trim()) }}>
              <p>Remove {fileName(f, n)}? It leaves the list and is named in the history.</p>
            </Confirm>
          )}
          {!blocked && <Reason label="Why remove it? (needed)" value={reasons[f.id] ?? ''} change={(v) => { setReasons({ ...reasons, [f.id]: v }) }} error={errors[f.id]} />}
        </li>
      ))}
    </ul>
  )
}

export const FieldNote = ({ children }: Readonly<{ children: ReactNode }>): ReactElement => <span className="field-help">{children}</span>

export const SearchPayee = ({ label, value, change, names, error, help, size }: Readonly<{ label: string; value: string; change: (value: string) => void; names: readonly string[]; error?: string | undefined; help?: string; size?: FieldSize }>): ReactElement => {
  const list = useId()
  return (
    <Field label={label} error={error} help={help} size={size}>
      {(props) => (
        <>
          <input {...props} type="text" autoComplete="off" list={list} maxLength={120} value={value} onChange={(event) => { change(event.target.value) }} />
          <datalist id={list}>{names.filter((n) => value.trim() === '' || n.toLowerCase().includes(value.trim().toLowerCase())).slice(0, 30).map((n) => <option key={n} value={n} />)}</datalist>
        </>
      )}
    </Field>
  )
}

export const CardLine = ({ shown = null, phone = [] }: Readonly<{ shown?: ReactNode; phone?: readonly string[] }>): ReactElement | null => {
  const extra = phone.filter((p) => p !== '')
  const has = shown !== null && shown !== '' && shown !== false
  if (!has && extra.length === 0) return null
  return (
    <span className={has ? 'second-line' : 'second-line card-only'}>
      {has && shown}
      {extra.length > 0 && <span className="card-only">{has ? ' · ' : ''}{extra.join(' · ')}</span>}
    </span>
  )
}

export const RowNote = ({ span, children }: Readonly<{ span: number; children: ReactNode }>): ReactElement => (
  <tr className="row-note"><td colSpan={span}><div className="stack">{children}</div></td></tr>
)
