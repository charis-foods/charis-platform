import { Badge } from '@charis/shared/components/Badge'
import { Filters, FormRow, RowActionGap, RowActions } from '@charis/shared/components/Layout'
import { useEffect, useRef, useState, type ReactElement } from 'react'
import { Link } from 'react-router-dom'
import { usePlaces } from '../data'
import { say } from '../ui/check'
import { addNames, SelectInput, TagsInput, TextInput, Tick } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { Page } from '../ui/Page'
import { useAction } from '../ui/useAction'
import { outletActs, useOutletTypes, useTowns, type OutletType, type Town } from './data'

const plural = (n: number, one: string, many: string): string => `${String(n)} ${n === 1 ? one : many}`

const TownEdit = ({ town, states, onClose }: Readonly<{ town: Town | null; states: readonly string[]; onClose: () => void }>): ReactElement => {
  const [id] = useState(() => town?.id ?? crypto.randomUUID())
  const [version, setVersion] = useState(town?.version ?? null)
  const [state, setState] = useState(town?.state ?? '')
  const [name, setName] = useState(town?.name ?? '')
  const [aliases, setAliases] = useState<readonly string[]>(town?.aliases ?? [])
  const [typed, setTyped] = useState('')
  const [active, setActive] = useState(town?.active ?? true)
  const heading = useRef<HTMLHeadingElement>(null)
  const action = useAction(() => { onClose() })
  const inUse = action.failure?.code === 'in_use' ? action.failure.detail.published ?? 0 : null
  const reload = (latest: Town): void => { setVersion(latest.version); setState(latest.state); setName(latest.name); setAliases(latest.aliases); setTyped(''); setActive(latest.active); action.reset() }
  const title = town === null ? 'Add town' : `Edit ${town.name}`
  useEffect(() => { heading.current?.focus() }, [])
  return (
    <section className="work-panel side-panel sheet-on-phone" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} ref={heading} tabIndex={-1}>{title}</h2>
      {action.notice}
      {action.result?.result === 'stale' && town !== null && <button type="button" className="button button-secondary" onClick={() => { reload(town) }}>Reload</button>}
      {inUse !== null && town !== null && <p className="panel panel-error" role="alert">{town.name} has {plural(inUse, 'published outlet', 'published outlets')}. Move or hide them first. <Link to={`/outlets?town=${town.id}&status=published`}>See them</Link></p>}
      <div className="form">
        {town === null || !town.went_live
          ? <SelectInput label="State" value={state} change={setState} disabled={action.busy} error={say(action.errors, 'state', town === null ? 'Choose a state' : 'The state can no longer be changed: a shop here has been on the website')} options={[['', 'Choose…'], ...states.map((s) => [s, s] as const)]} />
          : <p>State: <strong>{town.state}</strong> (fixed: a shop here has been on the website)</p>}
        {town !== null && <p className="muted">{town.went_live ? 'Renaming keeps the web address, so shared links still work.' : `No shop here has been on the website yet, so the web address follows the name.${town.not_published > 0 ? ` If you change the state, the ${plural(town.not_published, 'shop', 'shops')} here move with it.` : ''}`}</p>}
        <TextInput label="Town name" value={name} change={setName} disabled={action.busy} error={say(action.errors, 'name', 'That name, or the web address of a town once called that, is already used in this state. Or the name is not valid.')} />
        <TagsInput label="Other names" help="Spellings shoppers might type, such as PH or PHC. Press Enter after each." placeholder="Type, then Enter" value={aliases} change={setAliases} typed={typed} type={setTyped} disabled={action.busy} error={say(action.errors, 'aliases', 'Up to 20 names of up to 40 characters')} />
        <Tick checked={active} change={setActive} disabled={action.busy}>Active</Tick>
        <div className="actions">
          <button type="button" className="button" data-bottom-cta disabled={action.busy} onClick={() => { action.run(outletActs.town(id, state, name, addNames(aliases, typed), active, version)) }}>{town === null ? 'Add town' : 'Save town'}</button>
          <button type="button" className="button-link" disabled={action.busy} onClick={onClose}>Cancel</button>
        </div>
      </div>
    </section>
  )
}

const activeChoices = [['', 'All'], ['yes', 'Active'], ['no', 'Inactive']] as const

export const Towns = (): ReactElement => {
  const towns = useTowns()
  const places = usePlaces()
  const [editingId, setEditing] = useState<string | null>(null)
  const [text, setText] = useState('')
  const [stateShown, setStateShown] = useState('')
  const [activeShown, setActiveShown] = useState('')
  const opener = useRef<HTMLElement | null>(null)
  const editing = editingId === 'new' ? 'new' : (towns.data ?? []).find((t) => t.id === editingId) ?? null
  const states = [...new Set((places.data ?? []).map((p) => p.state))]
  const open = (id: string): void => { opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; setEditing(id) }
  const close = (): void => { setEditing(null); opener.current?.focus() }
  const adding = editing === 'new'
  return (
    <Page title="Towns" back={{ to: '/outlets', words: 'All outlets' }} action={<button type="button" className="button" aria-expanded={adding} onClick={() => { if (adding) close(); else open('new') }}>+ Add town</button>}>
      <p className="lead">Places shoppers can search for. A town only shows on the website once it has a published outlet.</p>
      <div className={editing === null ? 'stack' : 'layout-side'}>
        <section className="work-panel" aria-label="Towns">
          <Load query={towns}>
            {(list) => {
              const words = text.trim().toLowerCase()
              const shown = list.filter((t) => (stateShown === '' || t.state === stateShown)
                && (activeShown === '' || t.active === (activeShown === 'yes'))
                && (words === '' || [t.name, ...t.aliases].some((n) => n.toLowerCase().includes(words))))
              const groups = [...new Set(shown.map((t) => t.state))]
              return list.length === 0 ? <p className="muted">No towns yet. Add the first with + Add town.</p> : (
                <>
                  <Filters dense>
                    <TextInput label="Search towns" type="search" placeholder="Town or other name" value={text} change={setText} />
                    <SelectInput label="State" value={stateShown} change={setStateShown} options={[['', 'All states'], ...[...new Set(list.map((t) => t.state))].map((s) => [s, s] as const)]} />
                    <SelectInput label="Active" value={activeShown} change={setActiveShown} options={activeChoices} />
                  </Filters>
                  {shown.length === 0 ? <p className="muted">No towns match. Change the search or the filters.</p> : (
                    <table className="table table-cards">
                      <thead><tr><th>Town</th><th>Other names</th><th className="num">Published</th><th className="num">Not published</th><th>Active</th><th className="row-actions"><span className="visually-hidden">Actions</span></th></tr></thead>
                      <tbody>
                        {groups.map((group) => [
                          <tr key={`state-${group}`} className="table-group"><th colSpan={6} scope="colgroup">{group}</th></tr>,
                          ...shown.filter((t) => t.state === group).map((t) => (
                            <tr key={t.id}>
                              <td><Link className="name" to={`/outlets?town=${t.id}`}>{t.name}</Link></td>
                              <td data-label="Other names" className={t.aliases.length === 0 ? 'card-hide' : undefined}>{t.aliases.length === 0 ? <span className="muted">None</span> : <span>{t.aliases.map((a) => <span key={a} className="tag">{a}</span>)}</span>}</td>
                              <td className="num" data-label="Published" data-unit="published">{t.published}</td>
                              <td className="num" data-label="Not published" data-unit="not published">{t.not_published}</td>
                              <td data-label="Active" className="card-status"><Badge words={t.active ? 'Active' : 'Inactive'} look={t.active ? 'confirmed' : 'awaiting'} /></td>
                              <RowActions><button type="button" className="button-link" aria-label={`Edit ${t.name}`} onClick={() => { open(t.id) }}>Edit</button></RowActions>
                            </tr>
                          )),
                        ])}
                      </tbody>
                    </table>
                  )}
                  <div className="table-foot"><span>{shown.length === list.length ? `${plural(list.length, 'town', 'towns')} in ${plural(new Set(list.map((t) => t.state)).size, 'state', 'states')}` : `Showing ${String(shown.length)} of ${plural(list.length, 'town', 'towns')}`}</span></div>
                </>
              )
            }}
          </Load>
        </section>
        {editing !== null && <TownEdit key={editing === 'new' ? 'new' : editing.id} town={editing === 'new' ? null : editing} states={states} onClose={close} />}
      </div>
    </Page>
  )
}

const TypeRow = ({ type, number, above, below }: Readonly<{ type: OutletType; number: number | null; above: OutletType | undefined; below: OutletType | undefined }>): ReactElement => {
  const [base, setBase] = useState(type)
  const [name, setName] = useState(type.name)
  const [renaming, setRenaming] = useState(false)
  const action = useAction(() => { setRenaming(false) })
  const stale = action.result?.result === 'stale'
  if (type.version !== base.version && !stale && (name === base.name || name === type.name)) {
    setBase(type)
    setName(type.name)
  }
  const inUse = action.failure?.code === 'in_use' ? action.failure.detail.published ?? 0 : null
  const save = (newName: string, retired: boolean): void => { action.run(outletActs.type(base.id, newName, base.sort_order, retired, base.version)) }
  const swap = (other: OutletType): void => { action.run(outletActs.move(base.id, base.version, other.id, other.version)) }
  const cancel = (): void => { setRenaming(false); setName(base.name); action.reset() }
  const note = action.notice !== null || stale || inUse !== null
  return (
    <>
      {renaming ? (
        <tr className="row-editing">
          <td data-label="#" className="card-hide">{number ?? ''}</td>
          <td colSpan={4}>
            <FormRow>
              <TextInput label={`New name for ${base.name}`} size="m" value={name} change={setName} disabled={action.busy} error={say(action.errors, 'name', 'That name is already used, or is not valid')} />
              <button type="button" data-bottom-cta className="button" disabled={action.busy || name.trim() === '' || name === base.name} onClick={() => { save(name, base.retired) }}>Save name</button>
              <button type="button" className="button-link" disabled={action.busy} onClick={cancel}>Cancel</button>
            </FormRow>
          </td>
        </tr>
      ) : (
        <tr className={type.retired ? 'row-muted' : undefined}>
          <td data-label="#" className="card-hide">{number ?? ''}</td>
          <td className="card-name">{type.retired ? type.name : <strong>{type.name}</strong>}</td>
          <td className="num" data-label="Published outlets" data-unit="published">{type.published}</td>
          <td data-label="Status" className="card-status"><Badge words={type.retired ? 'Retired' : 'In use'} look={type.retired ? 'awaiting' : 'confirmed'} /></td>
          {type.retired
            ? <RowActions><button type="button" className="button-link" aria-label={`Bring back ${type.name}`} disabled={action.busy} onClick={() => { save(base.name, false) }}>Bring back</button></RowActions>
            : (
              <RowActions>
                <button type="button" className="button-link" aria-label={`Rename ${type.name}`} disabled={action.busy} onClick={() => { setRenaming(true) }}>Rename</button>
                {above === undefined ? <RowActionGap words="Move up" /> : <button type="button" className="button-link" aria-label={`Move ${type.name} up`} disabled={action.busy} onClick={() => { swap(above) }}>Move up</button>}
                {below === undefined ? <RowActionGap words="Move down" /> : <button type="button" className="button-link" aria-label={`Move ${type.name} down`} disabled={action.busy} onClick={() => { swap(below) }}>Move down</button>}
                <button type="button" className="button-link button-link-danger" aria-label={`Retire ${type.name}`} disabled={action.busy} onClick={() => { save(base.name, true) }}>Retire</button>
              </RowActions>
            )}
        </tr>
      )}
      {note && (
        <tr className="row-note">
          <td colSpan={5}>
            <div className="stack">
              {action.notice}
              {stale && <button type="button" className="button button-secondary" onClick={() => { setBase(type); setName(type.name); action.reset() }}>Reload</button>}
              {inUse !== null && <p className="panel panel-error" role="alert">{plural(inUse, 'published outlet uses', 'published outlets use')} {type.name}. Change their type or hide them first. <Link to={`/outlets?type=${type.id}&status=published`}>See them</Link></p>}
            </div>
          </td>
        </tr>
      )}
    </>
  )
}

export const OutletTypes = (): ReactElement => {
  const types = useOutletTypes()
  const [name, setName] = useState('')
  const [newId, setNewId] = useState(() => crypto.randomUUID())
  const action = useAction(() => { setName(''); setNewId(crypto.randomUUID()) })
  return (
    <Page title="Outlet types" back={{ to: '/outlets', words: 'All outlets' }}>
      <p className="lead">The kinds of shop on Where To Buy. The order here is the order in the Type filter on the website.</p>
      <section className="work-panel panel-fit panel-m" aria-labelledby="types-title">
        <Load query={types}>
          {(list) => {
            const inUse = list.filter((t) => !t.retired)
            const retired = list.filter((t) => t.retired)
            return (
              <>
                <div className="panel-head"><h2 id="types-title">Types</h2><span className="muted">{String(inUse.length)} in use · {String(retired.length)} retired</span></div>
                {list.length === 0 ? <p className="muted">No types yet. Add the first below.</p> : (
                  <table className="table table-cards">
                    <thead><tr><th>#</th><th>Type</th><th className="num">Published outlets</th><th>Status</th><th className="row-actions"><span className="visually-hidden">Actions</span></th></tr></thead>
                    <tbody>
                      {inUse.map((t, i) => <TypeRow key={t.id} type={t} number={i + 1} above={inUse[i - 1]} below={inUse[i + 1]} />)}
                      {retired.map((t) => <TypeRow key={t.id} type={t} number={null} above={undefined} below={undefined} />)}
                    </tbody>
                  </table>
                )}
              </>
            )
          }}
        </Load>
        <div className="panel-section">
          <h3>Add a type</h3>
          {action.notice}
          <FormRow>
            <TextInput label="Type name" size="m" placeholder="e.g. Bakery" value={name} change={(v) => { setName(v); setNewId(crypto.randomUUID()) }} disabled={action.busy} error={say(action.errors, 'name', 'That name is already used, or is not valid')} />
            <button type="button" className="button button-secondary" data-bottom-cta disabled={action.busy || name.trim() === '' || !types.isSuccess} onClick={() => {
              const last = Math.max(0, ...(types.data ?? []).map((t) => t.sort_order))
              action.run(outletActs.type(newId, name, Math.min(1000, last + 10), false, null))
            }}>Add type</button>
          </FormRow>
        </div>
      </section>
    </Page>
  )
}
