import { money } from '@charis/shared/lib/money'
import { useState, type ReactElement, type SubmitEvent } from 'react'
import { Load } from '../ui/Load'
import { SelectInput, TextInput } from '../ui/Inputs'
import { useHistory, useSettings, type Category, type Group, type Payee, type PayeeKind } from './data'
import { HistoryList, historyRows, OnBadge, StaleNotice, useBase, RecordsPage, ReplyPanel, SendAgain, useNames } from './parts'
import { useSender } from './requests'
import { tooLong, typeName } from './words'

const kindWords: Readonly<Record<PayeeKind, string>> = { supplier: 'Supplier', lender: 'Lender', other: 'Other', staff: 'Staff' }
const editableKinds = [['supplier', 'Supplier'], ['lender', 'Lender'], ['other', 'Other']] as const

const History = ({ table, id }: Readonly<{ table: 'br_categories' | 'br_payees'; id: string }>): ReactElement => {
  const history = useHistory(table, id)
  const names = useNames()
  return <Load query={history}>{(h) => <HistoryList rows={historyRows(h, names)} />}</Load>
}

const nameError = (name: string, max: number): string | undefined => (name.trim() === '' ? typeName : name.trim().length > max ? tooLong(max) : undefined)

const CategoryRow = ({ c }: Readonly<{ c: Category }>): ReactElement => {
  const sender = useSender('category', c.id)
  const base = useBase(c.version)
  const [renaming, setRenaming] = useState(false)
  const [name, setName] = useState(c.name)
  const [error, setError] = useState<string | undefined>(undefined)
  const [history, setHistory] = useState(false)
  const save = (changes: Readonly<{ name?: string; active?: boolean }>): void => {
    void sender.send('br_save_category', crypto.randomUUID(), { category_id: c.id, group_id: null, name: changes.name ?? c.name, active: changes.active ?? null, expected_version: base.version }).then((r) => {
      base.answer(r)
      if (r?.result === 'done') setRenaming(false)
      if (r?.result === 'duplicate') setError(`"${changes.name ?? c.name}" is already there.`)
    })
  }
  if (sender.waiting !== null && sender.reply === null) {
    const { name: pendingName, active } = sender.waiting.args
    const action = active === true ? 'Switch on' : active === false ? 'Switch off' : 'Save category name'
    return <li className="setting-row"><SendAgain sender={sender} onAnswer={(r) => { base.answer(r); if (r?.result === 'done') setRenaming(false) }} words={<p>{action} {typeof pendingName === 'string' ? pendingName : c.name}</p>} /></li>
  }
  return (
    <li className="setting-row">
      <div className="records-head">
        <strong>{c.name}</strong><span className="muted">{c.entries} {c.entries === 1 ? 'entry' : 'entries'}</span>
        {c.system === null ? <OnBadge on={c.active} /> : <span className="muted">Always on</span>}
      </div>
      <ReplyPanel sender={sender} context={{ locked: 'entry' }} />
      {sender.reply?.result !== 'stale' && <StaleNotice stale={base.stale} />}
      <div className="actions">
        <button type="button" className="button button-secondary" onClick={() => { setRenaming(!renaming) }}>Rename</button>
        {c.system === null && <button type="button" className="button button-secondary" disabled={sender.busy || base.stale} onClick={() => { save({ active: !c.active }) }}>{c.active ? 'Switch off' : 'Switch on'}</button>}
        <button type="button" className="link-button" onClick={() => { setHistory(!history) }}>History</button>
      </div>
      {renaming && (
        <form className="inline-add" noValidate onSubmit={(event: SubmitEvent<HTMLFormElement>) => { event.preventDefault(); const e = nameError(name, 80); setError(e); if (e === undefined) save({ name: name.trim() }) }}>
          <TextInput label="New name" value={name} change={setName} error={error} />
          <button data-bottom-cta type="submit" className="button" disabled={sender.busy}>Save name</button>
        </form>
      )}
      {history && <History table="br_categories" id={c.id} />}
    </li>
  )
}

const GroupBox = ({ g }: Readonly<{ g: Group }>): ReactElement => {
  const sender = useSender('category-new', g.id)
  const pendingName = sender.waiting?.args['name']
  const [name, setName] = useState('')
  const [error, setError] = useState<string | undefined>(undefined)
  const add = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault()
    const e = nameError(name, 80)
    setError(e)
    if (e !== undefined) return
    void sender.send('br_save_category', crypto.randomUUID(), { category_id: null, group_id: g.id, name: name.trim(), active: true, expected_version: null }).then((r) => {
      if (r?.result === 'done') setName('')
      if (r?.result === 'duplicate') setError(`"${name.trim()}" is already there.`)
    })
  }
  return (
    <section className="work-panel">
      <h2>{g.name}</h2>
      <ul className="plain-list">{g.categories.map((c) => <CategoryRow key={c.id} c={c} />)}</ul>
      {sender.waiting !== null && sender.reply === null
        ? <SendAgain sender={sender} onAnswer={(r) => { const sent = typeof pendingName === 'string' ? pendingName : name; if (r?.result === 'done') setName(''); if (r?.result === 'duplicate') { setName(sent); setError(`"${sent}" is already there.`) } }} words={<p>Add {typeof pendingName === 'string' ? pendingName : name} to {g.name}</p>} />
        : (
          <form className="inline-add" noValidate onSubmit={add}>
            <TextInput label={`Add a category to ${g.name}`} value={name} change={setName} error={error} />
            <button type="submit" className="button button-secondary" disabled={sender.busy}>Add</button>
          </form>
        )}
    </section>
  )
}

const PayeeRow = ({ p }: Readonly<{ p: Payee }>): ReactElement => {
  const sender = useSender('payee', p.id)
  const base = useBase(p.version)
  const [renaming, setRenaming] = useState(false)
  const [name, setName] = useState(p.name)
  const [error, setError] = useState<string | undefined>(undefined)
  const [history, setHistory] = useState(false)
  const save = (changes: Readonly<{ name?: string; kind?: PayeeKind; active?: boolean }>): void => {
    void sender.send('br_save_payee', crypto.randomUUID(), { payee_id: p.id, name: changes.name ?? p.name, kind: changes.kind ?? p.kind, note: p.note, active: changes.active ?? null, expected_version: base.version }).then((r) => {
      base.answer(r)
      if (r?.result === 'done') setRenaming(false)
      if (r?.result === 'duplicate') setError(`"${changes.name ?? p.name}" is already there.`)
    })
  }
  if (sender.waiting !== null && sender.reply === null) {
    const { name: pendingName, kind: pendingKind, active, note } = sender.waiting.args
    const action = active === true ? 'Switch on' : active === false ? 'Switch off' : 'Save payee'
    const kind = editableKinds.find(([value]) => value === pendingKind)?.[1]
    return <tr className="wide-row"><td colSpan={7} className="wide"><SendAgain sender={sender} onAnswer={(r) => { base.answer(r); if (r?.result === 'done') setRenaming(false) }} words={<>
      <p>{action} {typeof pendingName === 'string' ? pendingName : p.name}{kind === undefined ? '' : ` (${kind})`}</p>
      {typeof note === 'string' && note !== '' && <p>Note {note}</p>}
    </>} /></td></tr>
  }
  return (
    <tr>
      <td data-label="Payee">
        <strong>{p.name}</strong>
        <ReplyPanel sender={sender} context={{ locked: 'entry' }} />
        {sender.reply?.result !== 'stale' && <StaleNotice stale={base.stale} />}
        {renaming && (
          <form className="inline-add" noValidate onSubmit={(event: SubmitEvent<HTMLFormElement>) => { event.preventDefault(); const e = nameError(name, 120); setError(e); if (e === undefined) save({ name: name.trim() }) }}>
            <TextInput label="New name" value={name} change={setName} error={error} />
            <button data-bottom-cta type="submit" className="button" disabled={sender.busy}>Save name</button>
          </form>
        )}
        {history && <History table="br_payees" id={p.id} />}
      </td>
      <td data-label="Kind">{p.kind === 'staff' ? 'Staff' : <SelectInput label={`Kind of ${p.name}`} value={p.kind} options={editableKinds} change={(k) => { save({ kind: k === 'lender' ? 'lender' : k === 'other' ? 'other' : 'supplier' }) }} disabled={sender.busy} />}</td>
      <td data-label="Entries">{p.entries}</td>
      <td data-label="Out this year" className="amount">{money(p.out_this_year_kobo)}</td>
      <td data-label="In this year" className="amount">{money(p.in_this_year_kobo)}</td>
      <td data-label="Status">{p.kind === 'staff' ? <span className="muted">Managed on Salaries</span> : <OnBadge on={p.active} />}</td>
      <td data-label="Actions">
        {p.kind !== 'staff' && (
          <div className="actions">
            <button type="button" className="button button-secondary" onClick={() => { setRenaming(!renaming) }}>Rename</button>
            <button type="button" className="button button-secondary" disabled={sender.busy || base.stale} onClick={() => { save({ active: !p.active }) }}>{p.active ? 'Switch off' : 'Switch on'}</button>
          </div>
        )}
        <button type="button" className="link-button" onClick={() => { setHistory(!history) }}>History</button>
      </td>
    </tr>
  )
}

const Payees = ({ payees }: Readonly<{ payees: readonly Payee[] }>): ReactElement => {
  const sender = useSender('payee-new')
  const pendingName = sender.waiting?.args['name']
  const pendingKind = editableKinds.find(([value]) => value === sender.waiting?.args['kind'])?.[1]
  const [name, setName] = useState('')
  const [kind, setKind] = useState<'supplier' | 'lender' | 'other'>('supplier')
  const [error, setError] = useState<string | undefined>(undefined)
  const add = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault()
    const e = nameError(name, 120)
    setError(e)
    if (e !== undefined) return
    void sender.send('br_save_payee', crypto.randomUUID(), { payee_id: null, name: name.trim(), kind, note: null, active: true, expected_version: null }).then((r) => {
      if (r?.result === 'done') setName('')
      if (r?.result === 'duplicate') setError(`"${name.trim()}" is already there.`)
    })
  }
  return (
    <section className="work-panel">
      {sender.waiting !== null && sender.reply === null
        ? <SendAgain sender={sender} onAnswer={(r) => { const sent = typeof pendingName === 'string' ? pendingName : name; if (r?.result === 'done') setName(''); if (r?.result === 'duplicate') { setName(sent); setError(`"${sent}" is already there.`) } }} words={<p>Add {typeof pendingName === 'string' ? pendingName : name}{pendingKind === undefined ? '' : ` (${pendingKind})`}</p>} />
        : (
          <form className="inline-add" noValidate onSubmit={add}>
            <TextInput label="Add a payee" value={name} change={setName} error={error} />
            <SelectInput label="Kind" value={kind} options={editableKinds} change={(k) => { setKind(k === 'lender' ? 'lender' : k === 'other' ? 'other' : 'supplier') }} />
            <button type="submit" className="button button-secondary" disabled={sender.busy}>Add</button>
          </form>
        )}
      <ReplyPanel sender={sender} context={{ locked: 'entry' }} />
      <p className="muted">Staff are added on Salaries. A payee can also be added while recording an entry.</p>
      <table className="table sm-table">
        <thead><tr><th>Payee</th><th>Kind</th><th>Entries</th><th className="amount">Out this year</th><th className="amount">In this year</th><th>Status</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
        <tbody>{payees.map((p) => <PayeeRow key={p.id} p={p} />)}</tbody>
      </table>
    </section>
  )
}

export const RecordSettingsPage = (): ReactElement => {
  const settings = useSettings()
  const [tab, setTab] = useState<'categories' | 'payees'>('categories')
  return (
    <RecordsPage title="Categories and payees">
      <div className="tabs" role="group" aria-label="Show">
        <button type="button" className="chip" aria-pressed={tab === 'categories'} onClick={() => { setTab('categories') }}>Categories</button>
        <button type="button" className="chip" aria-pressed={tab === 'payees'} onClick={() => { setTab('payees') }}>Payees</button>
      </div>
      <Load query={settings}>{(s) => (tab === 'categories'
        ? <>{s.groups.map((g) => <GroupBox key={g.id} g={g} />)}<p className="muted">Loan interest is not a category. Nothing is deleted.</p></>
        : <Payees payees={s.payees} />)}</Load>
    </RecordsPage>
  )
}

export { kindWords as payeeKindWords }
