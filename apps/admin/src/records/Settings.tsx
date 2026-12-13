import { RowActionGap, RowActions, Segmented } from '@charis/shared/components/Layout'
import { money } from '@charis/shared/lib/money'
import { useState, type ReactElement, type SubmitEvent } from 'react'
import { Load } from '../ui/Load'
import { SelectInput, TextInput } from '../ui/Inputs'
import { useHistory, useSettings, type Category, type Group, type Payee, type PayeeKind } from './data'
import { CardLine, HistoryList, historyRows, OnBadge, StaleNotice, useBase, RecordsPage, ReplyPanel, RowNote, SendAgain, useNames } from './parts'
import { useSender } from './requests'
import { replyPanel, tooLong, typeName } from './words'

const kindWords: Readonly<Record<PayeeKind, string>> = { supplier: 'Supplier', lender: 'Lender', other: 'Other', staff: 'Staff' }
const editableKinds = [['supplier', 'Supplier'], ['lender', 'Lender'], ['other', 'Other']] as const

const History = ({ table, id }: Readonly<{ table: 'br_categories' | 'br_payees'; id: string }>): ReactElement => {
  const history = useHistory(table, id)
  const names = useNames()
  return <Load query={history}>{(h) => <HistoryList inline rows={historyRows(h, names)} />}</Load>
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
  const cancel = (): void => { setRenaming(false); setName(c.name); setError(undefined) }
  if (sender.waiting !== null && sender.reply === null) {
    const { name: pendingName, active } = sender.waiting.args
    const action = active === true ? 'Switch on' : active === false ? 'Switch off' : 'Save category name'
    return <RowNote span={4}><SendAgain sender={sender} onAnswer={(r) => { base.answer(r); if (r?.result === 'done') setRenaming(false) }} words={<p>{action} {typeof pendingName === 'string' ? pendingName : c.name}</p>} /></RowNote>
  }
  const entries = `${String(c.entries)} ${c.entries === 1 ? 'entry' : 'entries'}`
  const notes = replyPanel(sender.reply, sender.offline, { locked: 'entry' }) !== null || (sender.reply?.result !== 'stale' && base.stale)
  return (
    <>
      {renaming ? (
        <tr className="row-editing">
          <td colSpan={4}>
            <form className="form-row" noValidate onSubmit={(event: SubmitEvent<HTMLFormElement>) => { event.preventDefault(); const e = nameError(name, 80); setError(e); if (e === undefined) save({ name: name.trim() }) }}>
              <TextInput label={`New name for ${c.name}`} size="m" value={name} change={setName} error={error} />
              <button data-bottom-cta type="submit" className="button" disabled={sender.busy}>Save name</button>
              <button type="button" className="button-link" disabled={sender.busy} onClick={cancel}>Cancel</button>
            </form>
          </td>
        </tr>
      ) : (
        <tr className={c.active ? undefined : 'row-muted'}>
          <td><strong>{c.name}</strong><CardLine phone={[entries]} /></td>
          <td className="num card-hide">{c.entries}</td>
          <td className="card-status">{c.system === null ? <OnBadge on={c.active} /> : <span className="muted">Always on</span>}</td>
          <RowActions>
            <button type="button" className="button-link" aria-label={`Rename ${c.name}`} onClick={() => { setRenaming(true) }}>Rename</button>
            {c.system === null
              ? <button type="button" className="button-link" aria-label={`${c.active ? 'Switch off' : 'Switch on'} ${c.name}`} disabled={sender.busy || base.stale} onClick={() => { save({ active: !c.active }) }}>{c.active ? 'Switch off' : 'Switch on'}</button>
              : <RowActionGap words="Switch off" />}
            <button type="button" className="button-link" aria-expanded={history} aria-label={`History for ${c.name}`} onClick={() => { setHistory(!history) }}>History</button>
          </RowActions>
        </tr>
      )}
      {notes && (
        <RowNote span={4}>
          <ReplyPanel sender={sender} context={{ locked: 'entry' }} />
          {sender.reply?.result !== 'stale' && <StaleNotice stale={base.stale} />}
        </RowNote>
      )}
      {history && <RowNote span={4}><History table="br_categories" id={c.id} /></RowNote>}
    </>
  )
}

const PendingAdd = ({ g }: Readonly<{ g: Group }>): ReactElement | null => {
  const sender = useSender('category-new', g.id)
  const [said, setSaid] = useState<string | null>(null)
  const pendingName = sender.waiting?.args['name']
  const named = typeof pendingName === 'string' ? pendingName : 'a category'
  if (said !== null) return <p className="field-error">{said}</p>
  if (sender.waiting === null || sender.reply !== null) return null
  return <SendAgain sender={sender} onAnswer={(r) => { if (r?.result === 'duplicate') setSaid(`"${named}" is already there in ${g.name}.`) }} words={<p>Add {named} to {g.name}</p>} />
}

const AddCategory = ({ g, groups, pick }: Readonly<{ g: Group; groups: readonly Group[]; pick: (id: string) => void }>): ReactElement => {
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
  if (sender.waiting !== null && sender.reply === null) {
    return <SendAgain sender={sender} onAnswer={(r) => { const sent = typeof pendingName === 'string' ? pendingName : name; if (r?.result === 'done') setName(''); if (r?.result === 'duplicate') { setName(sent); setError(`"${sent}" is already there.`) } }} words={<p>Add {typeof pendingName === 'string' ? pendingName : name} to {g.name}</p>} />
  }
  return (
    <form className="form-row" noValidate onSubmit={add}>
      <SelectInput label="Group" size="m" value={g.id} options={groups.map((x) => [x.id, x.name] as const)} change={pick} disabled={sender.busy} />
      <TextInput label="Category name" size="m" value={name} change={setName} error={error} />
      <button type="submit" className="button button-secondary" data-bottom-cta disabled={sender.busy}>Add category</button>
    </form>
  )
}

const Categories = ({ groups }: Readonly<{ groups: readonly Group[] }>): ReactElement => {
  const [picked, setPicked] = useState(groups[0]?.id ?? '')
  const chosen = groups.find((g) => g.id === picked) ?? groups[0]
  const count = groups.reduce((n, g) => n + g.categories.length, 0)
  return (
    <section className="work-panel panel-fit panel-m" aria-labelledby="categories-title">
      <div className="panel-head"><h2 id="categories-title">Categories</h2><span className="muted">{count} in {groups.length} groups</span></div>
      <table className="table table-cards">
        <thead><tr><th>Category</th><th className="num">Entries</th><th>Status</th><th className="row-actions"><span className="visually-hidden">Actions</span></th></tr></thead>
        {groups.map((g) => (
          <tbody key={g.id} aria-label={g.name}>
            <tr className="table-group"><th colSpan={4} scope="colgroup">{g.name}</th></tr>
            {g.categories.map((c) => <CategoryRow key={c.id} c={c} />)}
          </tbody>
        ))}
      </table>
      <div className="panel-section">
        <h3>Add a category</h3>
        {groups.filter((g) => g.id !== chosen?.id).map((g) => <PendingAdd key={g.id} g={g} />)}
        {chosen !== undefined && <AddCategory key={chosen.id} g={chosen} groups={groups} pick={setPicked} />}
        <p className="muted">Loan interest is not a category. Nothing is deleted.</p>
      </div>
    </section>
  )
}

const PayeeRow = ({ p }: Readonly<{ p: Payee }>): ReactElement => {
  const sender = useSender('payee', p.id)
  const base = useBase(p.version)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(p.name)
  const [kind, setKind] = useState<PayeeKind>(p.kind)
  const [error, setError] = useState<string | undefined>(undefined)
  const [history, setHistory] = useState(false)
  const save = (changes: Readonly<{ name?: string; kind?: PayeeKind; active?: boolean }>): void => {
    void sender.send('br_save_payee', crypto.randomUUID(), { payee_id: p.id, name: changes.name ?? p.name, kind: changes.kind ?? p.kind, note: p.note, active: changes.active ?? null, expected_version: base.version }).then((r) => {
      base.answer(r)
      if (r?.result === 'done') setEditing(false)
      if (r?.result === 'duplicate') setError(`"${changes.name ?? p.name}" is already there.`)
    })
  }
  const cancel = (): void => { setEditing(false); setName(p.name); setKind(p.kind); setError(undefined) }
  if (sender.waiting !== null && sender.reply === null) {
    const { name: pendingName, kind: pendingKind, active, note } = sender.waiting.args
    const action = active === true ? 'Switch on' : active === false ? 'Switch off' : 'Save payee'
    const kindShown = editableKinds.find(([value]) => value === pendingKind)?.[1]
    return <RowNote span={7}><SendAgain sender={sender} onAnswer={(r) => { base.answer(r); if (r?.result === 'done') setEditing(false) }} words={<>
      <p>{action} {typeof pendingName === 'string' ? pendingName : p.name}{kindShown === undefined ? '' : ` (${kindShown})`}</p>
      {typeof note === 'string' && note !== '' && <p>Note {note}</p>}
    </>} /></RowNote>
  }
  const notes = replyPanel(sender.reply, sender.offline, { locked: 'entry' }) !== null || (sender.reply?.result !== 'stale' && base.stale)
  const staff = p.kind === 'staff'
  return (
    <>
      {editing ? (
        <tr className="row-editing">
          <td colSpan={7}>
            <form className="form-row" noValidate onSubmit={(event: SubmitEvent<HTMLFormElement>) => { event.preventDefault(); const e = nameError(name, 120); setError(e); if (e === undefined) save({ name: name.trim(), kind }) }}>
              <TextInput label={`New name for ${p.name}`} size="m" value={name} change={setName} error={error} />
              <SelectInput label={`Kind of ${p.name}`} size="s" value={kind} options={editableKinds} change={(k) => { setKind(k === 'lender' ? 'lender' : k === 'other' ? 'other' : 'supplier') }} disabled={sender.busy} />
              <button data-bottom-cta type="submit" className="button" disabled={sender.busy}>Save payee</button>
              <button type="button" className="button-link" disabled={sender.busy} onClick={cancel}>Cancel</button>
            </form>
          </td>
        </tr>
      ) : (
        <tr className={p.active ? undefined : 'row-muted'}>
          <td><strong>{p.name}</strong><CardLine phone={[kindWords[p.kind], `Out ${money(p.out_this_year_kobo)}`, `In ${money(p.in_this_year_kobo)}`]} /></td>
          <td className="card-hide">{kindWords[p.kind]}</td>
          <td className="num card-hide">{p.entries}</td>
          <td className="amount card-hide">{money(p.out_this_year_kobo)}</td>
          <td className="amount card-hide">{money(p.in_this_year_kobo)}</td>
          <td className="card-status">{staff ? <span className="muted">Managed on Salaries</span> : <OnBadge on={p.active} />}</td>
          <RowActions>
            {staff ? <><RowActionGap words="Edit" /><RowActionGap words="Switch off" /></> : (
              <>
                <button type="button" className="button-link" aria-label={`Edit ${p.name}`} onClick={() => { setEditing(true) }}>Edit</button>
                <button type="button" className="button-link" aria-label={`${p.active ? 'Switch off' : 'Switch on'} ${p.name}`} disabled={sender.busy || base.stale} onClick={() => { save({ active: !p.active }) }}>{p.active ? 'Switch off' : 'Switch on'}</button>
              </>
            )}
            <button type="button" className="button-link" aria-expanded={history} aria-label={`History for ${p.name}`} onClick={() => { setHistory(!history) }}>History</button>
          </RowActions>
        </tr>
      )}
      {notes && (
        <RowNote span={7}>
          <ReplyPanel sender={sender} context={{ locked: 'entry' }} />
          {sender.reply?.result !== 'stale' && <StaleNotice stale={base.stale} />}
        </RowNote>
      )}
      {history && <RowNote span={7}><History table="br_payees" id={p.id} /></RowNote>}
    </>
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
    <section className="work-panel table-scope" aria-labelledby="payees-title">
      <div className="panel-head"><h2 id="payees-title">Payees</h2><span className="muted">{payees.length} {payees.length === 1 ? 'payee' : 'payees'}</span></div>
      {payees.length === 0 ? <p className="muted">No payees yet. Add the first below.</p> : (
        <table className="table table-cards table-wide">
          <thead><tr><th>Payee</th><th>Kind</th><th className="num">Entries</th><th className="amount">Out this year</th><th className="amount">In this year</th><th>Status</th><th className="row-actions"><span className="visually-hidden">Actions</span></th></tr></thead>
          <tbody>{payees.map((p) => <PayeeRow key={p.id} p={p} />)}</tbody>
        </table>
      )}
      <div className="panel-section">
        <h3>Add a payee</h3>
        <p className="muted">Staff are added on Salaries. A payee can also be added while recording an entry.</p>
        {sender.waiting !== null && sender.reply === null
          ? <SendAgain sender={sender} onAnswer={(r) => { const sent = typeof pendingName === 'string' ? pendingName : name; if (r?.result === 'done') setName(''); if (r?.result === 'duplicate') { setName(sent); setError(`"${sent}" is already there.`) } }} words={<p>Add {typeof pendingName === 'string' ? pendingName : name}{pendingKind === undefined ? '' : ` (${pendingKind})`}</p>} />
          : (
            <form className="form-row" noValidate onSubmit={add}>
              <TextInput label="Payee name" size="m" value={name} change={setName} error={error} />
              <SelectInput label="Kind" size="s" value={kind} options={editableKinds} change={(k) => { setKind(k === 'lender' ? 'lender' : k === 'other' ? 'other' : 'supplier') }} />
              <button type="submit" className="button button-secondary" data-bottom-cta disabled={sender.busy}>Add payee</button>
            </form>
          )}
        <ReplyPanel sender={sender} context={{ locked: 'entry' }} />
      </div>
    </section>
  )
}

export const RecordSettingsPage = (): ReactElement => {
  const settings = useSettings()
  const [tab, setTab] = useState<'categories' | 'payees'>('categories')
  return (
    <RecordsPage title="Categories and payees">
      <Segmented label="Show" value={tab} change={setTab} options={[['categories', 'Categories'], ['payees', 'Payees']]} />
      <Load query={settings}>{(s) => (tab === 'categories' ? <Categories groups={s.groups} /> : <Payees payees={s.payees} />)}</Load>
    </RecordsPage>
  )
}

export { kindWords as payeeKindWords }
