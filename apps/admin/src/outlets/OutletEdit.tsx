import { Badge } from '@charis/shared/components/Badge'
import { Confirm } from '@charis/shared/components/Confirm'
import type { Act } from '@charis/shared/lib/call'
import { lagosTime } from '@charis/shared/lib/dates'
import { FormRow, Segmented } from '@charis/shared/components/Layout'
import { useEffect, useState, type ReactElement, type ReactNode } from 'react'
import { FiNavigation } from 'react-icons/fi'
import { TiLocation } from 'react-icons/ti'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { useDistributors, usePlaces, useProducts } from '../data'
import { say } from '../ui/check'
import { AreaInput, SelectInput, Tick, TextInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { useNotice } from '../ui/notice'
import { Page, Work } from '../ui/Page'
import { useAction } from '../ui/useAction'
import { Billing } from './Billing'
import { SectionSaves, useSaveSections } from '../ui/sectionSaves'
import './outlets.css'
import { outletActs, parseProblems, phoneShown, problemField, problemWords, statusWords, useOutlet, type Problem, useOutletEvents, useOutletTypes, useTowns, type Outlet, type OutletEvent, type OutletFields } from './data'

const hideReasons = ['No longer stocks Charis', 'Shop has closed', 'Details being checked', 'Other'] as const

const fieldKeys: readonly (keyof OutletFields)[] = ['name', 'branch_label', 'type_id', 'description', 'town_id', 'area', 'address', 'phone', 'whatsapp', 'email', 'web_url', 'distributor_id', 'internal_note']

const fieldLabels: Readonly<Record<keyof OutletFields, string>> = {
  name: 'Business name', branch_label: 'Branch label', type_id: 'Outlet type', description: 'Short description', town_id: 'Town', area: 'Area or neighbourhood', address: 'Street address',
  phone: 'Shop phone', whatsapp: 'WhatsApp', email: 'Email', web_url: 'Website or social page', distributor_id: 'Linked distributor account', internal_note: 'Internal note',
}

const fieldInputs: Readonly<Record<string, string>> = { name: 'Business name', type_id: 'Outlet type', town_id: 'Town', address: 'Street address' }

const focusField = (key: string): void => {
  const label = fieldInputs[key]
  if (label === undefined) return
  const found = [...document.querySelectorAll('label')].find((l) => l.textContent.trim() === label)
  const target = found?.htmlFor === undefined || found.htmlFor === '' ? null : document.getElementById(found.htmlFor)
  target?.scrollIntoView({ block: 'center' })
  target?.focus()
}

const blank: OutletFields = { name: '', branch_label: '', type_id: '', description: '', town_id: '', area: '', address: '', phone: '', whatsapp: '', email: '', web_url: '', distributor_id: '', internal_note: '' }

const fieldsOf = (o: Outlet): OutletFields => ({
  name: o.name ?? '', branch_label: o.branch_label ?? '', type_id: o.type_id ?? '', description: o.description ?? '', town_id: o.town_id ?? '', area: o.area ?? '', address: o.address ?? '',
  phone: phoneShown(o.phone_e164) ?? '', whatsapp: phoneShown(o.whatsapp_e164) ?? '', email: o.email ?? '', web_url: o.web_url ?? '', distributor_id: o.distributor_id ?? '', internal_note: o.internal_note ?? '',
})

const keepVersion = (act: Act, saved: (version: number) => void): Act => async (client) => {
  const acted = await act(client)
  if (acted.result === 'done' && acted.version !== undefined) saved(acted.version)
  return acted
}

const saveThenPublish = (id: string, fields: OutletFields, products: readonly string[], confirm: boolean, version: number | null, saved: (version: number) => void): Act => async (client) => {
  const first = await outletActs.save(id, fields, products, confirm, version)(client)
  if (first.result !== 'done' || first.version === undefined) return first
  saved(first.version)
  return keepVersion(outletActs.publish(id, first.version), saved)(client)
}


const Preview = ({ fields, typeName, townLine, products }: Readonly<{ fields: OutletFields; typeName: string; townLine: string; products: readonly string[] }>): ReactElement => (
  <section className="outlet-card" aria-label="How it will look on the website">
    <span className="outlet-card-pin" aria-hidden><TiLocation /></span>
    <strong className="outlet-card-name">{fields.name.trim() === '' ? 'Business name' : fields.name}</strong>
    {typeName !== '' && <span className="outlet-card-badge">{typeName}</span>}
    {fields.branch_label.trim() !== '' && <span className="outlet-card-branch">{fields.branch_label}</span>}
    {fields.description.trim() !== '' && <span className="outlet-card-text">{fields.description}</span>}
    <span className="outlet-card-text">{[fields.address.trim() === '' ? 'Street address' : fields.address, fields.area, townLine].filter((part) => part.trim() !== '').join(', ')}</span>
    {products.length > 0 && <span className="outlet-card-stocks">Usually stocks: {products.join(' · ')}</span>}
    <span className="outlet-card-directions"><span className="outlet-card-directions-icon" aria-hidden><FiNavigation /></span>Get directions</span>
  </section>
)

const pairSchema = z.object({ old: z.unknown(), new: z.unknown() })
const shown = (v: unknown): string => (v === null || v === undefined ? '(empty)' : Array.isArray(v) ? v.map(shown).join(', ') : typeof v === 'string' ? v : JSON.stringify(v))

const phoneFields = new Set(['phone', 'whatsapp'])
const shownPhone = (v: unknown): unknown => (typeof v === 'string' ? phoneShown(v) ?? v : v)

const changeWords = (changes: Readonly<Record<string, unknown>>): string =>
  Object.entries(changes).map(([field, raw]) => {
    const parsed = pairSchema.safeParse(raw)
    const value = phoneFields.has(field) && parsed.success ? { old: shownPhone(parsed.data.old), new: shownPhone(parsed.data.new) } : raw
    const pair = pairSchema.safeParse(value)
    const label = (field[0]?.toUpperCase() ?? '') + field.slice(1).replace('_', ' ')
    return pair.success ? `${label}: ${shown(pair.data.old)} → ${shown(pair.data.new)}` : `${label}: ${shown(value)}`
  }).join(' · ')

const eventTitle: Readonly<Record<OutletEvent['type'], string>> = {
  created: 'Created as draft', edited: 'Details edited', published: 'Published', hidden: 'Hidden from website', deleted: 'Deleted', linked: 'Linked to a distributor', unlinked: 'Distributor link removed',
}

const History = ({ id }: Readonly<{ id: string }>): ReactElement => {
  const events = useOutletEvents(id)
  return (
    <Work title="History">
      <p className="muted">History can't be edited or deleted. Times are Nigerian time.</p>
      <Load query={events}>
        {(list) => <ul className="plain-list">{list.map((e) => (
          <li key={e.id} className="event">
            <strong>{eventTitle[e.type]}</strong>
            <span className="muted">{e.actor_name ?? 'Charis'} · {lagosTime(e.at)}</span>
            {e.type === 'edited' || e.type === 'linked' || e.type === 'unlinked' ? <span>{changeWords(e.changes)}</span> : null}
            {e.reason !== null && <span>Reason: {e.reason}</span>}
            {e.confirmed_not_duplicate && <span>Confirmed as a different business</span>}
          </li>
        ))}</ul>}
      </Load>
    </Work>
  )
}

const Linker = ({ value, name, change, disabled }: Readonly<{ value: string; name: string | null; change: (id: string, business: string) => void; disabled: boolean }>): ReactElement => {
  const [text, setText] = useState('')
  const found = useDistributors({ status: 'approved', text })
  if (value !== '') {
    return (
      <div className="stack">
        <p>Linked to <strong>{name ?? 'a distributor'}</strong>. Nothing else is copied from their account. Type the shop's contact details yourself.</p>
        <button type="button" className="button-link" disabled={disabled} onClick={() => { change('', '') }}>Remove link</button>
      </div>
    )
  }
  return (
    <div className="stack">
      <TextInput label="Linked distributor account (optional)" help="Search approved distributors by name or dealer reference" type="search" value={text} change={setText} disabled={disabled} />
      {text.trim().length >= 2 && <Load query={found}>{(list) => list.length === 0 ? <p className="muted">No approved distributor matches.</p> : (
        <ul className="plain-list">{list.slice(0, 5).map((d) => <li key={d.id}><button type="button" className="button button-secondary" disabled={disabled} onClick={() => { change(d.id, d.business_name); setText('') }}>Link {d.business_name} ({d.dealer_ref})</button></li>)}</ul>
      )}</Load>}
    </div>
  )
}

const usePresetType = (): string | null => {
  const [search] = useSearchParams()
  return search.get('type') === 'supermarket' ? 'supermarket' : null
}

const arrivedSchema = z.object({ problems: z.array(z.string()).optional(), typed: z.object({ fields: z.record(z.string(), z.string()), products: z.array(z.string()) }).optional(), said: z.string().optional() })

const Form = ({ outlet, top, hidden = false }: Readonly<{ outlet: Outlet | null; top?: ReactNode; hidden?: boolean }>): ReactElement => {
  const navigate = useNavigate()
  const [id] = useState(() => outlet?.id ?? crypto.randomUUID())
  const [opened, setOpened] = useState<OutletFields>(outlet === null ? blank : fieldsOf(outlet))
  const [sent, setSent] = useState<OutletFields>(opened)
  const [openedProducts, setOpenedProducts] = useState<readonly string[]>(outlet?.product_ids ?? [])
  const location = useLocation()
  const preset = usePresetType()
  const arrived = arrivedSchema.safeParse(location.state).data
  const [first] = useState(arrived)
  const typedArrived = first?.typed !== undefined
  const [fields, setFields] = useState<OutletFields>(() => arrived?.typed === undefined ? opened : { ...opened, ...Object.fromEntries(fieldKeys.flatMap((key) => { const v = arrived.typed?.fields[key]; return v === undefined ? [] : [[key, v]] })) })
  const [version, setVersion] = useState<number | null>(outlet?.version ?? null)
  const savedAt = (sent: OutletFields, sentProducts: readonly string[]) => (next: number): void => { setVersion(next); setOpened(sent); setOpenedProducts(sentProducts) }
  const [products, setProducts] = useState<readonly string[]>(arrived?.typed?.products ?? outlet?.product_ids ?? [])
  const [linkedName, setLinkedName] = useState(outlet?.distributor_name ?? null)
  const [state, setState] = useState(outlet?.state ?? '')
  const [confirmedFor, setConfirmedFor] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const [otherReason, setOtherReason] = useState('')
  const [newTown, setNewTown] = useState('')
  const [newTownId, setNewTownId] = useState(() => crypto.randomUUID())
  const towns = useTowns()
  const types = useOutletTypes()
  const catalogue = useProducts()
  const carried = parseProblems(arrived?.problems)
  const { show } = useNotice()
  const { pathname, search, hash } = location
  useEffect(() => {
    if (first?.said !== undefined) show({ look: 'success', words: first.said })
    if (first?.said !== undefined || first?.typed !== undefined) void navigate({ pathname, search, hash }, { replace: true, state: first.problems === undefined ? null : { problems: first.problems } })
  }, [first, show, navigate, pathname, search, hash])
  const places = usePlaces()
  const action = useAction()
  const townAction = useAction()
  const busy = action.busy || townAction.busy
  const set = (key: keyof OutletFields) => (value: string): void => { setFields((was) => ({ ...was, [key]: value })) }
  const problems = action.failure?.code === 'publish_blocked' ? parseProblems(action.failure.detail.problems) : action.failure === null && action.result === null && outlet !== null ? carried.filter((p) => outlet.problems.includes(p)) : []
  const created = outlet === null && (action.result?.result === 'done' || action.result?.result === 'stale' || action.failure?.code === 'publish_blocked')
  const carry = action.failure?.code === 'publish_blocked' ? { problems: action.failure.detail.problems }
    : action.result?.result === 'stale' ? { typed: { fields, products } }
    : action.result?.result === 'done' ? { said: action.result.status === 'published' ? 'Published.' : 'Saved.' } : null
  useEffect(() => { if (created) void navigate(`/outlets/${id}`, { replace: true, state: carry }) }, [created, carry, id, navigate])
  useEffect(() => {
    const type = outlet === null && preset !== null ? types.data?.find((t) => t.slug === preset && !t.retired) : undefined
    if (type !== undefined) setFields((was) => (was.type_id === '' ? { ...was, type_id: type.id } : was))
  }, [outlet, preset, types.data])
  const duplicate = action.failure?.code === 'duplicate' ? action.failure.detail : null
  const stateTowns = (towns.data ?? []).filter((t) => t.state === state)
  const typeName = (types.data ?? []).find((t) => t.id === fields.type_id)?.name ?? ''
  const town = (towns.data ?? []).find((t) => t.id === fields.town_id)
  const sentTown = (towns.data ?? []).find((t) => t.id === sent.town_id)
  const sentType = (types.data ?? []).find((t) => t.id === sent.type_id)
  const productNames = (catalogue.data ?? []).filter((p) => p.active && products.includes(p.id)).map((p) => p.name)
  const states = [...new Set((places.data ?? []).map((p) => p.state))]
  const pairKey = [fields.name.trim().toLowerCase(), fields.town_id, fields.branch_label.trim(), duplicate?.other_id ?? ''].join('|')
  const differentBusiness = duplicate !== null && confirmedFor === pairKey
  const confirm = differentBusiness
  const reasonTooLong = reason === 'Other' && otherReason.trim().length > 490
  const status = outlet?.status ?? 'draft'
  const hideWords = reason === 'Other' ? (otherReason.trim() === '' ? '' : `Other: ${otherReason.trim()}`) : reason
  const problemSaid = (p: Problem): string => {
    if (p === 'town_inactive' && sentTown !== undefined) return `${sentTown.name} is inactive. Choose an active town.`
    if (p === 'type_retired' && sentType !== undefined) return `${sentType.name} is retired. Choose another type.`
    return problemWords[p]
  }
  const fieldError = (key: string, words: string): string | undefined => {
    const said = problems.filter((p) => problemField[p] === key).map(problemSaid)
    return say(action.errors, key, words) ?? (said.length === 0 ? undefined : said.join(' '))
  }
  const typedChanges = fieldKeys.filter((key) => fields[key] !== opened[key])
  const productsChanged = [...products].sort().join() !== [...openedProducts].sort().join()
  const typedWords = (key: keyof OutletFields): string => {
    if (fields[key] === '') return '(empty)'
    if (key === 'type_id') return typeName
    if (key === 'town_id') return town === undefined ? fields[key] : `${town.name}, ${town.state}`
    if (key === 'distributor_id') return linkedName ?? 'a distributor'
    return fields[key]
  }
  const saveParts = useSaveSections()
  const [partsBusy, setPartsBusy] = useState(false)
  const [partsFailed, setPartsFailed] = useState(false)
  // The shop is saved first, then any changed part (its billing), so a refused shop save changes nothing else.
  const thenShop = (act: () => Act) => (): void => {
    setSent(fields)
    setPartsFailed(false)
    void action.runAsync(act()).then(async (ok) => {
      if (!ok) return
      setPartsBusy(true)
      const parts = await saveParts()
      setPartsBusy(false)
      setPartsFailed(!parts)
    })
  }
  const saveDraft = thenShop(() => keepVersion(outletActs.save(id, fields, products, confirm, version), savedAt(fields, products)))
  const savePublish = thenShop(() => saveThenPublish(id, fields, products, confirm, version, savedAt(fields, products)))
  const removeDraft = (): void => {
    if (outlet === null) return
    action.run(async (client) => {
      const r = await outletActs.remove(id, version ?? outlet.version)(client)
      if (r.result === 'done') void navigate('/outlets', { replace: true })
      return r
    })
  }
  const canDelete = status === 'draft' && outlet !== null && !outlet.ever_published
  return (
    <div className="outlet-details" hidden={hidden}>
      <div className="layout-form-side">
        <div className="stack">
          {duplicate === null && action.failure?.code !== 'publish_blocked' && action.notice}
          {typedArrived && action.result === null && (typedChanges.length > 0 || productsChanged) && (
            <div className="panel panel-waiting" role="status">
              <p>Your first save went through, but the answer was lost. These later changes are not saved yet:</p>
              <ul>
                {typedChanges.map((key) => <li key={key}>{fieldLabels[key]}: {typedWords(key)}</li>)}
                {productsChanged && <li>Products: {productNames.length === 0 ? '(none)' : productNames.join(', ')}</li>}
              </ul>
              <p>Check them and save again to keep them.</p>
            </div>
          )}
          {action.result?.result === 'stale' && outlet !== null && (typedChanges.length > 0 || productsChanged) && (
            <div className="panel panel-waiting">
              <p>Your typed changes, not saved:</p>
              <ul>
                {typedChanges.map((key) => <li key={key}>{fieldLabels[key]}: {typedWords(key)}</li>)}
                {productsChanged && <li>Products: {productNames.length === 0 ? '(none)' : productNames.join(', ')}</li>}
              </ul>
              <p>Your next save will be refused until you reload, so nothing of theirs is overwritten.</p>
              <button type="button" className="button button-secondary" onClick={() => { window.location.reload() }}>Reload</button>
            </div>
          )}
          {problems.length > 0 && (
            <div className="panel panel-error" role="alert">
              <p>{status === 'published' ? 'Nothing was saved. A live shop must meet these:' : status === 'hidden' ? 'Saved. It stays hidden and can\'t go on the website yet:' : 'Saved as a draft. It can\'t go on the website yet:'}</p>
              <ul>{problems.map((p) => <li key={p}><button type="button" className="button-link button-link-text" onClick={() => { focusField(problemField[p]) }}>{problemSaid(p)}</button></li>)}</ul>
            </div>
          )}
          {duplicate !== null && (
            <div className="panel panel-waiting" role="alert">
              <p>There's already a “{duplicate.other_name ?? fields.name}” in {town?.name ?? 'this town'}. Add a branch label, or confirm this is a different business.</p>
              {duplicate.other_id !== undefined && <p><a href={`/outlets/${duplicate.other_id}`} target="_blank" rel="noreferrer">Open the other outlet<span className="visually-hidden"> (opens in new tab)</span> ↗</a></p>}
              <Tick checked={differentBusiness} change={(on) => { setConfirmedFor(on ? pairKey : null) }} disabled={busy}>This is a different business</Tick>
            </div>
          )}
          {top}
          <section className="work-panel" aria-label="Shop details">
            <div className="form">
              <h3>Business</h3>
              <FormRow>
                <TextInput label="Business name" value={fields.name} change={set('name')} disabled={busy} error={fieldError('name', 'Write the business name, up to 160 characters')} />
                <TextInput label="Branch label (optional)" size="s" value={fields.branch_label} change={set('branch_label')} disabled={busy} error={fieldError('branch_label', 'Use letters or numbers, up to 80 characters')} />
              </FormRow>
              <Load query={types}>{(list) => <SelectInput label="Outlet type" value={fields.type_id} change={set('type_id')} disabled={busy} error={fieldError('type_id', 'Choose an outlet type that is not retired')}
                options={[['', 'Choose…'], ...list.filter((t) => !t.retired || t.id === fields.type_id).map((t) => [t.id, t.name] as const)]} />}</Load>
              <AreaInput label="Short description (optional)" help={`${String(fields.description.length)} of 120 characters`} value={fields.description} change={set('description')} disabled={busy} error={fieldError('description', 'Up to 120 characters')} />
              <div className="panel-section">
                <h3>Location</h3>
                <FormRow>
                  <SelectInput label="State" size="s" value={state} change={(v) => { setState(v); set('town_id')('') }} disabled={busy} options={[['', 'Choose…'], ...states.map((s) => [s, s] as const)]} />
                  <SelectInput label="Town" value={fields.town_id} change={set('town_id')} disabled={busy || state === ''} error={fieldError('town_id', 'Choose a town')}
                    options={[['', state === '' ? 'Choose a state first' : 'Choose…'], ...stateTowns.map((t) => [t.id, t.active ? t.name : `${t.name} (inactive)`] as const)]} />
                </FormRow>
                {state !== '' && (
                  <>
                    {townAction.notice}
                    <FormRow>
                      <TextInput label={`+ Add a new town in ${state}`} size="m" value={newTown} change={(v) => { setNewTown(v); setNewTownId(crypto.randomUUID()) }} disabled={busy} error={say(townAction.errors, 'name', 'That town is already listed in this state, or the name is not valid')} />
                      <button type="button" className="button button-secondary" disabled={busy || newTown.trim() === ''} onClick={() => {
                        const townId = newTownId
                        townAction.run(async (client) => {
                          const r = await outletActs.town(townId, state, newTown, [], true, null)(client)
                          if (r.result === 'done') { set('town_id')(townId); setNewTown(''); setNewTownId(crypto.randomUUID()) }
                          return r
                        })
                      }}>Add town</button>
                    </FormRow>
                  </>
                )}
                <TextInput label="Area or neighbourhood (optional)" size="m" value={fields.area} change={set('area')} disabled={busy} error={fieldError('area', 'Use letters or numbers, up to 80 characters')} />
                <AreaInput label="Street address" help="Full address as you'd give it to a driver. Directions use this, so it can't contain a map code like RXF5+FVR." value={fields.address} change={set('address')} disabled={busy} error={fieldError('address', 'Write the street address, up to 300 characters')} />
              </div>
              <div className="panel-section">
                <h3>Contact (all optional, staff only)</h3>
                <p className="muted">For Charis staff only. The website never shows a shop's phone, WhatsApp, email or website.</p>
                <FormRow>
                  <TextInput label="Shop phone" type="tel" size="s" help="The shop's business number, e.g. 0806 917 5834. Never a person's private number." value={fields.phone} change={set('phone')} disabled={busy} error={fieldError('phone', 'Write a Nigerian phone number, e.g. 0806 917 5834')} />
                  <TextInput label="WhatsApp" type="tel" size="s" value={fields.whatsapp} change={set('whatsapp')} disabled={busy} error={fieldError('whatsapp', 'Write a Nigerian phone number, e.g. 0806 917 5834')} />
                </FormRow>
                <Tick checked={fields.whatsapp !== '' && fields.whatsapp === fields.phone} change={(on) => { set('whatsapp')(on ? fields.phone : '') }} disabled={busy || fields.phone === ''}>WhatsApp is the same as the phone</Tick>
                <TextInput label="Email" type="email" value={fields.email} change={set('email')} disabled={busy} error={fieldError('email', 'Write an email address')} />
                <TextInput label="Website or social page" help="Starts with https://" value={fields.web_url} change={set('web_url')} disabled={busy} error={fieldError('web_url', 'Write a full address starting with https://')} />
              </div>
              <div className="panel-section">
                <h3>Products this shop usually sells</h3>
                <Load query={catalogue}>{(list) => <div className="outlet-ticks">{list.map((p) => (
                  <Tick key={p.id} checked={products.includes(p.id)} disabled={busy} change={(on) => { setProducts((was) => (on ? [...was, p.id] : was.filter((x) => x !== p.id))) }}>
                    {p.name}{!p.active && <span className="muted"> · Switched off: not shown on the website</span>}
                  </Tick>
                ))}</div>}</Load>
              </div>
              <div className="panel-section">
                <h3>Charis distributor link and notes</h3>
                <Linker value={fields.distributor_id} name={linkedName} disabled={busy} change={(linked, business) => { set('distributor_id')(linked); setLinkedName(business === '' ? null : business); if (linked !== '' && fields.name.trim() === '') set('name')(business) }} />
                {say(action.errors, 'distributor_id', 'x') !== undefined && <p className="field-error">Only approved distributors can be linked.</p>}
                <AreaInput label="Internal note (staff only, never shown on the website)" value={fields.internal_note} change={set('internal_note')} disabled={busy} error={fieldError('internal_note', 'Up to 2000 characters')} />
              </div>
            </div>
          </section>
          {status === 'published' && outlet !== null && (
            <section className="work-panel" aria-labelledby={`${id}-hide`}>
              <h2 id={`${id}-hide`}>Hide from website</h2>
              <p className="muted">It stops showing on Where To Buy within 5 minutes. You can publish it again later.</p>
              <fieldset className="field">
                <legend>Reason</legend>
                {hideReasons.map((r) => <label key={r} className="check"><input type="radio" name="hide-reason" checked={reason === r} disabled={busy} onChange={() => { setReason(r) }} /><span>{r}</span></label>)}
                {reason === '' && say(action.errors, 'reason', 'x') !== undefined && <p className="field-error" role="alert">Choose a reason.</p>}
              </fieldset>
              {reason === 'Other' && <AreaInput label="Explain why" help={`${String(otherReason.trim().length)} of 490 characters`} value={otherReason} change={setOtherReason} disabled={busy} error={say(action.errors, 'reason', reasonTooLong ? 'Keep it to 490 characters or fewer' : 'Write the reason')} />}
              <Confirm action="Hide from website" confirm="Yes, hide outlet" destructive busy={busy} check={() => { const ok = hideWords !== '' && !reasonTooLong; action.setErrors(ok ? {} : { reason: 'required' }); return ok }}
                run={() => { if (version !== null) action.run(keepVersion(outletActs.hide(id, version, hideWords), setVersion)) }}>
                <p>Hide <strong>{outlet.name}</strong> from the website. Reason: {hideWords}</p>
              </Confirm>
            </section>
          )}
        </div>
        <aside className="outlet-aside side-panel" aria-label="Preview">
          <span className="field-help"><strong>Preview on Where To Buy</strong></span>
          <Preview fields={fields} typeName={typeName} townLine={town === undefined ? '' : `${town.name}, ${town.state}`} products={productNames} />
          {outlet?.last_changed_at != null && <p className="muted">Last change {lagosTime(outlet.last_changed_at)}{outlet.last_changed_by === null ? '' : ` · ${outlet.last_changed_by}`}</p>}
        </aside>
      </div>
      <div className="sticky-bar">
        {partsFailed && <p className="field-error" role="alert">The shop details are saved, but Buys from Charis is not yet. Check it above, then save again.</p>}
        {status === 'draft' && <button type="button" className="button" disabled={busy || partsBusy} onClick={saveDraft}>Save draft</button>}
        {status === 'draft' && <button type="button" className="button" data-bottom-cta disabled={busy || partsBusy} onClick={savePublish}>Save and publish</button>}
        {status === 'hidden' && <button type="button" className="button" disabled={busy || partsBusy} onClick={saveDraft}>Save changes</button>}
        {status === 'hidden' && outlet !== null && <button type="button" className="button" data-bottom-cta disabled={busy || partsBusy} onClick={savePublish}>Publish on website</button>}
        {status === 'published' && <button type="button" className="button" data-bottom-cta disabled={busy || partsBusy} onClick={saveDraft}>Save changes</button>}
        {canDelete && <span className="outlet-bar-gap" />}
        {canDelete && (
          <Confirm action="Delete draft" confirm="Yes, delete draft" destructive openerClass="button-link button-link-danger" busy={busy} check={() => true} run={removeDraft}>
            <p>Delete this draft? It is removed from the list and cannot be restored here. Its history is kept in Charis's records.</p>
          </Confirm>
        )}
      </div>
    </div>
  )
}

const Existing = ({ id }: Readonly<{ id: string }>): ReactElement => {
  const outlet = useOutlet(id)
  const [tab, setTab] = useState<'details' | 'history'>('details')
  const o = outlet.data
  const status = o?.status ?? 'draft'
  return (
    <Page title="Outlet" heading={o?.name ?? 'Outlet'} back={{ to: '/outlets', words: 'All outlets' }}
      action={<Segmented label="Show" value={tab} change={setTab} options={[['details', 'Details'], ['history', 'History']]} />}>
      {o !== undefined && o !== null && <p className="badges"><Badge {...statusWords[status]} />{o.linked_account_closed === true && <span className="badge">Linked account closed</span>}{status === 'hidden' && o.hidden_reason !== null && <span>Hidden: {o.hidden_reason}</span>}</p>}
      {tab === 'history' && <History id={id} />}
      <Load query={outlet}>{(found) => found === null
        ? (tab === 'details' ? <section className="work-panel"><p>This outlet was deleted, or there is no such outlet. <Link to="/outlets">Back to all outlets</Link></p></section> : null)
        : <SectionSaves><Form key={found.id} outlet={found} hidden={tab === 'history'} top={<Billing outlet={found} />} /></SectionSaves>}</Load>
    </Page>
  )
}

export const OutletEdit = (): ReactElement => {
  const id = useParams()['id']
  if (id === undefined) return <Page title="Add outlet" back={{ to: '/outlets', words: 'All outlets' }}><Form outlet={null} /></Page>
  return <Existing key={id} id={id} />
}
