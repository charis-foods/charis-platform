import { Badge } from '@charis/shared/components/Badge'
import { lagosTime } from '@charis/shared/lib/dates'
import { useState, type ReactElement, type SubmitEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { SelectInput, TextInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { Page, Work } from '../ui/Page'
import { outletStatus, problemShort, statusWords, useOutlets, useOutletTypes, useTowns, websiteWhere, type Outlet, type OutletStatus } from './data'

const tabs: readonly (readonly [OutletStatus | '', string])[] = [['', 'All'], ['published', 'Published'], ['draft', 'Draft'], ['hidden', 'Hidden']]

const counts = (all: readonly Outlet[]): string =>
  `Published ${String(all.filter((o) => o.status === 'published').length)} · Draft ${String(all.filter((o) => o.status === 'draft').length)} · Hidden ${String(all.filter((o) => o.status === 'hidden').length)}`

export const OutletRow = ({ outlet: o }: Readonly<{ outlet: Outlet }>): ReactElement => (
  <li className="outlet-row">
    <Link className="row-link" to={`/outlets/${o.id}`}>
      <strong>{o.name ?? 'No name yet'}</strong>
      <span className="muted">{o.branch_label ?? o.address ?? 'No address yet'}</span>
      <span>{[o.type_name, o.area, o.town_name, o.state].filter((part) => part !== null).join(' · ')}</span>
      <span className="badges">
        <Badge {...statusWords[o.status]} />
        {o.linked_account_closed === true && <span className="badge">Linked account closed</span>}
      </span>
      {o.status !== 'published' && o.problems.map((p) => <span key={p} className="field-error">⚠ {problemShort[p]}</span>)}
      {o.status === 'hidden' && o.hidden_reason !== null && <span className="muted">Hidden: {o.hidden_reason}</span>}
      <span className="muted">Last change {o.last_changed_at === null ? '' : lagosTime(o.last_changed_at)}{o.last_changed_by === null ? '' : ` · ${o.last_changed_by}`}</span>
    </Link>
    {o.status === 'published' && o.state_slug !== null && o.town_slug !== null
      && <a className="outlet-view" href={`${websiteWhere}?state=${o.state_slug}&town=${o.town_slug}`} target="_blank" rel="noreferrer">View on website ↗<span className="visually-hidden">: {o.name ?? 'outlet'} (opens in new tab)</span></a>}
  </li>
)

export const Outlets = (): ReactElement => {
  const [search, setSearch] = useSearchParams()
  const [text, setText] = useState(search.get('q') ?? '')
  const parsed = outletStatus.safeParse(search.get('status'))
  const status = parsed.success ? parsed.data : undefined
  const filter = { text: search.get('q') ?? '', state: search.get('state') ?? '', town: search.get('town') ?? '', type: search.get('type') ?? '' }
  const all = useOutlets(filter)
  const list = useOutlets({ ...filter, ...(status === undefined ? {} : { status }) })
  const towns = useTowns()
  const types = useOutletTypes()
  const set = (key: string, value: string): void => {
    setSearch((was) => {
      const next = new URLSearchParams(was)
      if (value === '') next.delete(key)
      else next.set(key, value)
      return next
    })
  }
  const states = [...new Set((towns.data ?? []).map((t) => t.state))]
  return (
    <Page title="Outlets">
      <p className="muted">Shops shown on the website's Where To Buy page.</p>
      <div className="actions">
        <Link className="button button-start" to="/outlets/new">+ Add outlet</Link>
        <Link className="button button-secondary" to="/outlets/towns">Towns</Link>
        <Link className="button button-secondary" to="/outlets/types">Outlet types</Link>
      </div>
      <Work>
        <Load query={all}>{(every) => <p><strong>{counts(every)}</strong></p>}</Load>
        <div className="tabs" role="group" aria-label="Status">
          {tabs.map(([key, words]) => <button key={words} type="button" className="chip" aria-pressed={(status ?? '') === key} onClick={() => { set('status', key) }}>{words}</button>)}
        </div>
        <form className="search" role="search" onSubmit={(event: SubmitEvent) => { event.preventDefault(); set('q', text.trim()) }}>
          <TextInput label="Search name, phone, address" type="search" value={text} change={setText} />
          <button type="submit" className="button button-secondary">Search</button>
        </form>
        <div className="search">
          <SelectInput label="State" value={filter.state} change={(v) => { set('state', v) }} options={[['', 'All states'], ...states.map((s) => [s, s] as const)]} />
          <SelectInput label="Town" value={filter.town} change={(v) => { set('town', v) }} options={[['', 'All towns'], ...(towns.data ?? []).map((t) => [t.id, `${t.name}, ${t.state}`] as const)]} />
          <SelectInput label="Type" value={filter.type} change={(v) => { set('type', v) }} options={[['', 'All types'], ...(types.data ?? []).map((t) => [t.id, t.name] as const)]} />
        </div>
        <Load query={list}>
          {(found) => found.length === 0 ? <p className="muted">{filter.text !== '' || filter.state !== '' || filter.town !== '' || filter.type !== '' || status !== undefined ? 'No outlet matches. Clear the search or filters to see all.' : 'Nothing here yet.'}</p> : <ul className="plain-list">{found.map((o) => <OutletRow key={o.id} outlet={o} />)}</ul>}
        </Load>
      </Work>
    </Page>
  )
}
