import { Badge } from '@charis/shared/components/Badge'
import { Filters, RowActions, Segmented } from '@charis/shared/components/Layout'
import { lagosDay } from '@charis/shared/lib/dates'
import { useState, type ReactElement } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { SelectInput, TextInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { Page } from '../ui/Page'
import { outletStatus, problemShort, statusWords, useOutlets, useOutletTypes, useTowns, websiteWhere, type Outlet, type OutletStatus } from './data'
import './outlets.css'

const tabs: readonly (readonly [OutletStatus | '', string])[] = [['', 'All'], ['published', 'Published'], ['draft', 'Draft'], ['hidden', 'Hidden']]

const countOf = (all: readonly Outlet[] | undefined, key: OutletStatus | ''): number | null =>
  all === undefined ? null : key === '' ? all.length : all.filter((o) => o.status === key).length

export const OutletRow = ({ outlet: o }: Readonly<{ outlet: Outlet }>): ReactElement => (
  <tr>
    <td>
      <Link className="name" to={`/outlets/${o.id}`}>{o.name ?? 'No name yet'}</Link>
      <span className="second-line">{o.branch_label ?? o.address ?? 'No address yet'}</span>
    </td>
    <td data-label="Type">{o.type_name ?? <span className="muted">No type</span>}</td>
    <td data-label="Town">{o.town_name ?? <span className="muted">No town</span>}<span className="second-line">{[o.area, o.state].filter((part) => part !== null).join(', ')}</span></td>
    <td data-label="Status" className="card-status">
      <span className="badges">
        <Badge {...statusWords[o.status]} />
        {o.linked_account_closed === true && <span className="tag">Linked account closed</span>}
      </span>
      {o.status !== 'published' && o.problems.map((p) => <span key={p} className="status-note field-error">⚠ {problemShort[p]}</span>)}
      {o.status === 'hidden' && o.hidden_reason !== null && <span className="status-note muted">Hidden: {o.hidden_reason}</span>}
    </td>
    <td data-label="Last change" className="card-hide">{o.last_changed_at === null ? <span className="muted">None</span> : lagosDay(o.last_changed_at)}{o.last_changed_by !== null && <span className="second-line">{o.last_changed_by}</span>}</td>
    <RowActions>
      <Link className="button-link" to={`/outlets/${o.id}`} aria-label={`Edit ${o.name ?? 'outlet'}`}>Edit</Link>
      {o.status === 'published' && o.state_slug !== null && o.town_slug !== null
        && <a className="button-link" href={`${websiteWhere}?state=${o.state_slug}&town=${o.town_slug}`} target="_blank" rel="noreferrer" aria-label={`View on website: ${o.name ?? 'outlet'} (opens in new tab)`}>View on website ↗</a>}
    </RowActions>
  </tr>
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
  const clear = (): void => { setText(''); setSearch(status === undefined ? {} : { status }) }
  const filtered = filter.text !== '' || filter.state !== '' || filter.town !== '' || filter.type !== ''
  const states = [...new Set((towns.data ?? []).map((t) => t.state))]
  return (
    <Page title="Outlets" action={(
      <div className="actions">
        <Link className="button-link" to="/outlets/towns">Towns</Link>
        <Link className="button-link" to="/outlets/types">Outlet types</Link>
        <Link className="button" to="/outlets/new">+ Add outlet</Link>
      </div>
    )}>
      <p className="lead">Shops shown on the website's Where To Buy page.</p>
      <section className="work-panel table-scope" aria-label="Outlets">
        <Segmented label="Status" value={status ?? ''} change={(key) => { set('status', key) }}
          options={tabs.map(([key, words]) => {
            const n = countOf(all.data, key)
            return [key, n === null ? words : <>{words} <span className="count">{n}</span></>] as const
          })} />
        <Filters dense onSubmit={() => { set('q', text.trim()) }}>
          <TextInput label="Search name, phone, address" type="search" value={text} change={setText} />
          <SelectInput label="State" value={filter.state} change={(v) => { set('state', v) }} options={[['', 'All states'], ...states.map((s) => [s, s] as const)]} />
          <SelectInput label="Town" value={filter.town} change={(v) => { set('town', v) }} options={[['', 'All towns'], ...(towns.data ?? []).map((t) => [t.id, `${t.name}, ${t.state}`] as const)]} />
          <SelectInput label="Type" value={filter.type} change={(v) => { set('type', v) }} options={[['', 'All types'], ...(types.data ?? []).map((t) => [t.id, t.name] as const)]} />
          <button type="submit" className="button button-secondary">Search</button>
          {(filtered || text !== '') && <button type="button" className="button-link" onClick={clear}>Clear</button>}
        </Filters>
        <Load query={list}>
          {(found) => found.length === 0 ? <p className="muted">{filtered || status !== undefined ? 'No outlet matches. Clear the search or filters to see all.' : 'Nothing here yet.'}</p> : (
            <>
              <table className="table table-cards table-wide">
                <thead><tr><th>Outlet</th><th>Type</th><th>Town</th><th>Status</th><th>Last change</th><th className="row-actions"><span className="visually-hidden">Actions</span></th></tr></thead>
                <tbody>{found.map((o) => <OutletRow key={o.id} outlet={o} />)}</tbody>
              </table>
              <div className="table-foot"><span>{found.length === 1 ? '1 outlet' : `${String(found.length)} outlets`}</span></div>
            </>
          )}
        </Load>
      </section>
    </Page>
  )
}
