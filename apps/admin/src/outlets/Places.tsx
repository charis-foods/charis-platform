import { useState, type ReactElement } from 'react'
import { Link } from 'react-router-dom'
import { usePlaces } from '../data'
import { say } from '../ui/check'
import { SelectInput, Tick, TextInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { Page, Work } from '../ui/Page'
import { useAction } from '../ui/useAction'
import { outletActs, useOutletTypes, useTowns, type OutletType, type Town } from './data'

const splitNames = (text: string): readonly string[] => text.split(',').map((name) => name.trim()).filter((name) => name !== '')

const TownEdit = ({ town, states, onClose }: Readonly<{ town: Town | null; states: readonly string[]; onClose: () => void }>): ReactElement => {
  const [id] = useState(() => town?.id ?? crypto.randomUUID())
  const [version, setVersion] = useState(town?.version ?? null)
  const [state, setState] = useState(town?.state ?? '')
  const [name, setName] = useState(town?.name ?? '')
  const [aliases, setAliases] = useState(town?.aliases.join(', ') ?? '')
  const [active, setActive] = useState(town?.active ?? true)
  const action = useAction(() => { onClose() })
  const inUse = action.failure?.code === 'in_use' ? action.failure.detail.published ?? 0 : null
  const reload = (latest: Town): void => { setVersion(latest.version); setState(latest.state); setName(latest.name); setAliases(latest.aliases.join(', ')); setActive(latest.active); action.reset() }
  return (
    <Work title={town === null ? 'Add town' : `Edit ${town.name}`}>
      {action.notice}
      {action.result?.result === 'stale' && town !== null && <button type="button" className="button button-secondary" onClick={() => { reload(town) }}>Reload</button>}
      {inUse !== null && town !== null && <p className="panel panel-error" role="alert">{town.name} has {String(inUse)} published {inUse === 1 ? 'outlet' : 'outlets'}. Move or hide them first. <Link to={`/outlets?town=${town.id}&status=published`}>See them</Link></p>}
      {town === null || !town.went_live
        ? <SelectInput label="State" value={state} change={setState} disabled={action.busy} error={say(action.errors, 'state', town === null ? 'Choose a state' : 'The state can no longer be changed: a shop here has been on the website')} options={[['', 'Choose…'], ...states.map((s) => [s, s] as const)]} />
        : <p>State: <strong>{town.state}</strong> (fixed: a shop here has been on the website)</p>}
      {town !== null && <p className="muted">{town.went_live ? 'Renaming keeps the web address, so shared links still work.' : `No shop here has been on the website yet, so the web address follows the name.${town.not_published > 0 ? ` If you change the state, the ${String(town.not_published)} ${town.not_published === 1 ? 'shop' : 'shops'} here move with it.` : ''}`}</p>}
      <TextInput label="Town name" value={name} change={setName} disabled={action.busy} error={say(action.errors, 'name', 'That name, or the web address of a town once called that, is already used in this state. Or the name is not valid.')} />
      <TextInput label="Other names (optional)" help="Short forms and spellings shoppers might type, separated by commas, e.g. PH, PHC" value={aliases} change={setAliases} disabled={action.busy} error={say(action.errors, 'aliases', 'Up to 20 names of up to 40 characters')} />
      <Tick checked={active} change={setActive} disabled={action.busy}>Active (shoppers can search it)</Tick>
      <div className="actions">
        <button type="button" className="button" disabled={action.busy} onClick={() => { action.run(outletActs.town(id, state, name, splitNames(aliases), active, version)) }}>{town === null ? 'Add town' : 'Save town'}</button>
        <button type="button" className="button button-secondary" disabled={action.busy} onClick={onClose}>Cancel</button>
      </div>
    </Work>
  )
}

export const Towns = (): ReactElement => {
  const towns = useTowns()
  const places = usePlaces()
  const [editingId, setEditing] = useState<string | null>(null)
  const editing = editingId === 'new' ? 'new' : (towns.data ?? []).find((t) => t.id === editingId) ?? null
  const states = [...new Set((places.data ?? []).map((p) => p.state))]
  return (
    <Page title="Towns">
      <Link to="/outlets">← All outlets</Link>
      <p className="muted">Places shoppers can search for. A town only shows on the website once it has a published outlet.</p>
      {editing === null ? <button type="button" className="button button-start" onClick={() => { setEditing('new') }}>+ Add town</button>
        : <TownEdit key={editing === 'new' ? 'new' : editing.id} town={editing === 'new' ? null : editing} states={states} onClose={() => { setEditing(null) }} />}
      <Work>
        <Load query={towns}>
          {(list) => list.length === 0 ? <p className="muted">Nothing here yet.</p> : (
            <ul className="plain-list">{list.map((t) => (
              <li key={t.id} className="queue-row">
                <span className="email-words"><strong>{t.name}, {t.state}</strong><span className="muted">{t.aliases.length === 0 ? 'No other names' : `Also: ${t.aliases.join(', ')}`}</span>
                  <span>{String(t.published)} published · {String(t.not_published)} not published · {t.active ? 'Active' : 'Inactive'}</span></span>
                <button type="button" className="button button-secondary" onClick={() => { setEditing(t.id) }}>Edit {t.name}</button>
              </li>
            ))}</ul>
          )}
        </Load>
      </Work>
    </Page>
  )
}

const TypeRow = ({ type, above, below }: Readonly<{ type: OutletType; above: OutletType | undefined; below: OutletType | undefined }>): ReactElement => {
  const [base, setBase] = useState(type)
  const [name, setName] = useState(type.name)
  const action = useAction()
  const stale = action.result?.result === 'stale'
  if (type.version !== base.version && !stale && (name === base.name || name === type.name)) {
    setBase(type)
    setName(type.name)
  }
  const inUse = action.failure?.code === 'in_use' ? action.failure.detail.published ?? 0 : null
  const typing = name !== base.name
  const save = (newName: string, retired: boolean): void => { action.run(outletActs.type(base.id, newName, base.sort_order, retired, base.version)) }
  const swap = (other: OutletType): void => { action.run(outletActs.move(base.id, base.version, other.id, other.version)) }
  return (
    <li className="stack type-row">
      {action.notice}
      {stale && <button type="button" className="button button-secondary" onClick={() => { setBase(type); setName(type.name); action.reset() }}>Reload</button>}
      {inUse !== null && <p className="panel panel-error" role="alert">{String(inUse)} published {inUse === 1 ? 'outlet uses' : 'outlets use'} {type.name}. Change their type or hide them first. <Link to={`/outlets?type=${type.id}&status=published`}>See them</Link></p>}
      <TextInput label={`Name of type ${base.name}`} value={name} change={setName} disabled={action.busy} error={say(action.errors, 'name', 'That name is already used, or is not valid')} />
      <span className="muted">{type.retired ? 'Retired' : `Used by ${String(type.used)}`}</span>
      <div className="actions">
        <button type="button" className="button button-secondary" disabled={action.busy || !typing} onClick={() => { save(name, base.retired) }}>Rename</button>
        {above !== undefined && <button type="button" className="button button-secondary" disabled={action.busy || typing} onClick={() => { swap(above) }}>Move up</button>}
        {below !== undefined && <button type="button" className="button button-secondary" disabled={action.busy || typing} onClick={() => { swap(below) }}>Move down</button>}
        <button type="button" className="button button-secondary" disabled={action.busy || typing} onClick={() => { save(base.name, !base.retired) }}>{base.retired ? 'Bring back' : 'Retire'}</button>
      </div>
    </li>
  )
}

export const OutletTypes = (): ReactElement => {
  const types = useOutletTypes()
  const [name, setName] = useState('')
  const [newId, setNewId] = useState(() => crypto.randomUUID())
  const action = useAction(() => { setName(''); setNewId(crypto.randomUUID()) })
  return (
    <Page title="Outlet types">
      <Link to="/outlets">← All outlets</Link>
      <Work title="Add outlet type">
        {action.notice}
        <TextInput label="New outlet type" value={name} change={(v) => { setName(v); setNewId(crypto.randomUUID()) }} disabled={action.busy} error={say(action.errors, 'name', 'That name is already used, or is not valid')} />
        <button type="button" className="button" disabled={action.busy || name.trim() === '' || !types.isSuccess} onClick={() => {
          const last = Math.max(0, ...(types.data ?? []).map((t) => t.sort_order))
          action.run(outletActs.type(newId, name, Math.min(1000, last + 10), false, null))
        }}>Add outlet type</button>
      </Work>
      <Work>
        <Load query={types}>
          {(list) => <ul className="plain-list">{list.map((t, i) => <TypeRow key={t.id} type={t} above={list[i - 1]} below={list[i + 1]} />)}</ul>}
        </Load>
      </Work>
    </Page>
  )
}
