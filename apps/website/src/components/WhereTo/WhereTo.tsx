import where1Image from '../../assets/Where1.png'
import where2Image from '../../assets/Where2.png'
import Logo from '../../assets/CharisLogo.svg'
import { useEffect, useMemo, useRef, useState, type SubmitEvent, type KeyboardEvent, type ReactElement, type ReactNode } from 'react'
import { Link, NavigationType, useLocation, useNavigationType, useSearchParams } from 'react-router-dom'
import { TiLocation } from 'react-icons/ti'
import { BsFillTelephoneFill, BsWhatsapp, BsEnvelopeFill, BsGlobe2 } from 'react-icons/bs'
import { FiSearch, FiExternalLink } from 'react-icons/fi'
import { directions, isRefusedText, phoneShown, places, search, siteName, whatsapp, type Option, type Outlet, type Places, type SearchParams, type SearchResult } from './api'
import './WhereTo.css'
import { portalRegister } from '../../distributorSignUp'

type Key = 'q' | 'state' | 'town' | 'name' | 'area' | 'type' | 'product'

type Go = Readonly<Partial<Record<'q' | 'state' | 'town' | 'name' | 'area', string>>>
type Suggestion = Readonly<{ id: string; label: string; sub: string; count: number | null; go: Go }>

const count = (n: number): string => `${String(n)} ${n === 1 ? 'shop' : 'shops'}`
const filled = (parts: readonly (string | null | undefined)[]): string => parts.filter((part): part is string => typeof part === 'string' && part !== '').join(', ')
const word = (value: string | null | undefined): string => value ?? ''

const heading = (result: SearchResult): string => {
  const p = result.place
  if (result.fallback) return `${count(result.total)} in ${word(p.state)} State`
  if (result.kind === 'town') return `${count(result.total)} in ${word(p.town)}, ${word(p.state)}`
  if (result.kind === 'state') return `${count(result.total)} in ${word(p.state)} State`
  if (result.kind === 'area') return `${count(result.total)} in ${word(p.area)}`
  if (result.kind === 'name') return `${count(result.total)} named “${word(p.name)}”`
  if (result.kind === 'all') return `${count(result.total)} that ${result.total === 1 ? 'sells' : 'sell'} Charis Foods`
  return ''
}

const pageTitle = (result: SearchResult | null): string => {
  const p = result?.place
  const where = p?.town ?? p?.area ?? (typeof p?.state === 'string' ? `${p.state} State` : null)
  return typeof where === 'string' && where !== '' ? `Where to buy Charis in ${where} | Charis Foods` : 'Where To Buy | Charis Foods'
}

function OutletCard({ outlet }: Readonly<{ outlet: Outlet }>): ReactElement {
  const place = filled([outlet.address, outlet.area, outlet.town, outlet.state])
  const who = filled([outlet.name, outlet.branch_label])
  const phone = outlet.phone
  const email = outlet.email
  const web = outlet.web_url
  const chat = outlet.whatsapp
  return (
    <li className="outletCard">
      <img src={Logo} alt="" className="outletCard__logo" />
      <div className="outletCard__body">
        <div className="outletCard__top">
          <h3 className="outletCard__name">{outlet.name}</h3>
          <span className={`outletCard__type${outlet.type_slug === 'charis-distributor' ? ' outletCard__type--charis' : ''}`}>{outlet.type}</span>
        </div>
        {typeof outlet.branch_label === 'string' && outlet.branch_label !== '' && <span className="outletCard__branch">{outlet.branch_label}</span>}
        {typeof outlet.description === 'string' && outlet.description !== '' && <span className="outletCard__description">{outlet.description}</span>}
        <div className="outletCard__info">
          <span className="outletCard__icon"><TiLocation aria-hidden /></span>
          <span>{place}</span>
        </div>
        {typeof phone === 'string' && phone !== '' && (
          <div className="outletCard__info">
            <span className="outletCard__icon"><BsFillTelephoneFill aria-hidden /></span>
            <a className="outletCard__link" href={`tel:${phone}`} aria-label={`Call ${who} on ${phoneShown(phone)}`}>{phoneShown(phone)}</a>
          </div>
        )}
        {typeof email === 'string' && email !== '' && (
          <div className="outletCard__info">
            <span className="outletCard__icon"><BsEnvelopeFill aria-hidden /></span>
            <a className="outletCard__link" href={`mailto:${email}`} aria-label={`Email ${who}`}>{email}</a>
          </div>
        )}
        {typeof web === 'string' && web !== '' && (
          <div className="outletCard__info">
            <span className="outletCard__icon"><BsGlobe2 aria-hidden /></span>
            <a className="outletCard__link" href={web} target="_blank" rel="noopener noreferrer" aria-label={`${siteName(web)} of ${who} (opens in new tab)`}>{siteName(web)} ↗</a>
          </div>
        )}
        {outlet.products.length > 0 && <span className="outletCard__stocks">Usually stocks: {outlet.products.join(' · ')}</span>}
        <div className="outletCard__buttons">
          <a className="outletCard__button" href={directions(outlet)} target="_blank" rel="noopener noreferrer" aria-label={`Get directions to ${who} (opens in new tab)`}>
            Get directions <FiExternalLink aria-hidden />
          </a>
          {typeof chat === 'string' && chat !== '' && (
            <a className="outletCard__button" href={whatsapp(chat)} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${who} (opens in new tab)`}>
              <BsWhatsapp aria-hidden /> WhatsApp
            </a>
          )}
        </div>
      </div>
    </li>
  )
}

type TownGroup = { town: string; state: string; items: Outlet[] }

function Results({ outlets, grouped }: Readonly<{ outlets: readonly Outlet[]; grouped: boolean }>): ReactElement {
  const statesOf = new Map<string, Set<string>>()
  for (const o of outlets) statesOf.set(o.town, (statesOf.get(o.town) ?? new Set<string>()).add(o.state))
  if (!grouped) return <ul className="whereTo__cards">{outlets.map((o, i) => <OutletCard key={`${o.name}-${o.address}-${String(i)}`} outlet={o} />)}</ul>
  const towns: TownGroup[] = []
  for (const o of outlets) {
    const last = towns[towns.length - 1]
    if (last !== undefined && last.town === o.town && last.state === o.state) last.items.push(o)
    else towns.push({ town: o.town, state: o.state, items: [o] })
  }
  return (
    <>
      {towns.map((t) => (
        <section key={`${t.state}-${t.town}`} className="whereTo__group">
          <h3 className="whereTo__groupName">{(statesOf.get(t.town)?.size ?? 0) > 1 ? `${t.town}, ${t.state}` : t.town}</h3>
          <ul className="whereTo__cards">{t.items.map((o, i) => <OutletCard key={`${o.name}-${o.address}-${String(i)}`} outlet={o} />)}</ul>
        </section>
      ))}
    </>
  )
}

function Chip({ pressed, onClick, children }: Readonly<{ pressed: boolean; onClick: () => void; children: ReactNode }>): ReactElement {
  return (
    <button type="button" className="whereTo__chip" aria-pressed={pressed} onClick={onClick}>
      {pressed && <span aria-hidden>✓ </span>}
      {children}
    </button>
  )
}

type Nothing = Readonly<{ text: string; place: boolean }>

const nothingTitle = ({ text, place }: Nothing): string => (place ? `We don't have shops in ${text} yet.` : `We don't have shops for “${text}” yet.`)

function Missing({ nothing }: Readonly<{ nothing: Nothing }>): ReactElement {
  return (
    <div className="whereTo__notice whereTo__notice--empty">
      <TiLocation aria-hidden className="whereTo__noticeIcon" />
      <p className="whereTo__noticeTitle">{nothingTitle(nothing)}</p>
      <p>Tell us where you'd like to buy Charis, or sell it yourself in your area.</p>
      <div className="whereTo__noticeActions">
        <Link className="whereTo__pill" to="/contact"><span className="whereTo__pillDot" aria-hidden>→</span>Contact us</Link>
        <a className="outletCard__button" href={portalRegister}>Become a distributor</a>
      </div>
    </div>
  )
}

const optionLabel = (o: Option): string => {
  if (o.kind === 'town') return `${word(o.town)}, ${word(o.state)}`
  if (o.kind === 'state') return `${word(o.state)} State`
  if (o.kind === 'name') return word(o.name)
  return word(o.area)
}

const optionGo = (o: Option): Go => {
  if (o.kind === 'town') return { state: word(o.state_slug), town: word(o.town_slug) }
  if (o.kind === 'state') return { state: word(o.state_slug) }
  if (o.kind === 'name') return { name: word(o.name) }
  return { area: word(o.area_slug) }
}

const titleCase = (slug: string): string => slug.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')

const placeGo = (result: SearchResult): Go | null => {
  const p = result.place
  if (result.kind === 'town') return { state: word(p.state_slug), town: word(p.town_slug) }
  if (result.kind === 'state') return { state: word(p.state_slug) }
  if (result.kind === 'area') return { area: word(p.area_slug) }
  if (result.kind === 'name') return { name: word(p.name) }
  return null
}

export default function WhereTo(): ReactElement {
  const [params, setParams] = useSearchParams()
  const [text, setText] = useState(() => [params.get('q'), params.get('name')].find((value): value is string => typeof value === 'string' && value !== '') ?? '')
  const [field, setField] = useState('')
  const [browse, setBrowse] = useState<Places | null>(null)
  const [browseFailed, setBrowseFailed] = useState(false)
  const [suggest, setSuggest] = useState<Places | null>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [result, setResult] = useState<SearchResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const latest = useRef(0)
  const shownPlace = useRef('')
  const latestSuggest = useRef(0)
  const heading2 = useRef<HTMLHeadingElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const editing = useRef(false)
  const location = useLocation()
  const navigation = useNavigationType()
  const seenKey = useRef(location.key)
  const current: SearchParams = useMemo(() => {
    const read = (k: Key): string => params.get(k) ?? ''
    return { q: read('q'), state: read('state'), town: read('town'), name: read('name'), area: read('area'), type: read('type'), product: read('product') }
  }, [params])
  const searching = current.q !== '' || current.state !== '' || current.town !== '' || current.name !== '' || current.area !== ''

  useEffect(() => {
    places().then((b) => { setBrowse(b); setBrowseFailed(false) }).catch(() => { setBrowseFailed(true) })
  }, [retry])

  useEffect(() => {
    if (location.key === seenKey.current) return
    seenKey.current = location.key
    if (navigation === NavigationType.Pop) editing.current = false
  }, [location.key, navigation])

  useEffect(() => {
    const mine = ++latest.current
    const placeKey = [current.q, current.state, current.town, current.name, current.area].join('|')
    if (placeKey !== shownPlace.current) { shownPlace.current = placeKey; setResult(null) }
    setLoading(true)
    setFailed(false)
    search(current)
      .then((r) => {
        if (mine !== latest.current) return
        setResult(r)
        setLoading(false)
        if (current.q === '' && !editing.current) setText(r.kind === 'town' ? word(r.place.town) : r.kind === 'area' ? word(r.place.area) : r.kind === 'name' ? word(r.place.name) : r.kind === 'state' ? `${word(r.place.state)} State` : '')
        document.title = pageTitle(searching ? r : null)
        const next = current.q !== '' ? placeGo(r) : null
        if (next !== null) {
          shownPlace.current = ['', next.state ?? '', next.town ?? '', next.name ?? '', next.area ?? ''].join('|')
          setParams({ ...next, ...(current.type !== '' ? { type: current.type } : {}), ...(current.product !== '' ? { product: current.product } : {}) }, { replace: true })
        }
        if (searching) heading2.current?.scrollIntoView({ block: 'start', behavior: 'auto' })
      })
      .catch((e: unknown) => {
        if (mine !== latest.current) return
        setLoading(false)
        if (isRefusedText(e)) { setField('Use 60 characters or fewer.'); setResult(null) } else setFailed(true)
      })
  }, [current, searching, setParams, retry])

  useEffect(() => {
    const q = text.trim()
    setSuggest(null)
    if (q.length < 2 || q.length > 60) return undefined
    const mine = ++latestSuggest.current
    const timer = setTimeout(() => {
      places(q).then((s) => { if (mine === latestSuggest.current) setSuggest(s) }).catch(() => { if (mine === latestSuggest.current) setSuggest(null) })
    }, 200)
    return () => { clearTimeout(timer) }
  }, [text])

  const options = useMemo((): Suggestion[] => {
    if (suggest === null) return []
    const groups: Suggestion[][] = [
      suggest.towns.map((t) => ({ id: `t-${t.state_slug}-${t.town_slug}`, label: t.town, sub: t.state, count: t.count, go: { state: t.state_slug, town: t.town_slug } })),
      suggest.states.map((s) => ({ id: `s-${s.state_slug}`, label: `${s.state} State`, sub: '', count: s.count, go: { state: s.state_slug } })),
      suggest.areas.slice(0, 3).map((a) => ({ id: `a-${a.area_slug}`, label: a.area, sub: '', count: a.count, go: { area: a.area_slug } })),
      suggest.shops.slice(0, 3).map((s, i) => ({ id: `n-${String(i)}`, label: s.name, sub: filled([s.area, s.town]), count: null, go: { name: s.name } })),
    ]
    const taken = groups.map(() => 0)
    let left = 6
    while (left > 0 && groups.some((g, n) => (taken[n] ?? 0) < g.length)) {
      groups.forEach((g, n) => { if (left > 0 && (taken[n] ?? 0) < g.length) { taken[n] = (taken[n] ?? 0) + 1; left -= 1 } })
    }
    return groups.flatMap((g, n) => g.slice(0, taken[n] ?? 0))
  }, [suggest])

  const go = (next: Go, shown?: string): void => { editing.current = false; setOpen(false); setActive(-1); setField(''); if (shown !== undefined) setText(shown); setParams(next) }

  const showSuggest = open && text.trim().length >= 2 && suggest !== null
  const chosen = active >= 0 ? options[active] : undefined

  const submit = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault()
    const q = text.trim()
    if (q === '') { setField('Type a town, state or shop name.'); input.current?.focus(); return }
    if (q.length < 2) { setField('Type at least 2 letters.'); input.current?.focus(); return }
    if (showSuggest && chosen !== undefined) { go(chosen.go, chosen.label); return }
    go({ q })
  }

  const keyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Escape') { setOpen(false); setActive(-1); return }
    if (!open || options.length === 0) { if (event.key === 'ArrowDown') setOpen(true); return }
    if (event.key === 'ArrowDown') { event.preventDefault(); setActive((a) => (a + 1) % options.length) }
    if (event.key === 'ArrowUp') { event.preventDefault(); setActive((a) => (a <= 0 ? options.length - 1 : a - 1)) }
  }

  const setFilter = (key: 'type' | 'product', value: string): void => {
    const next = new URLSearchParams(params)
    if (value !== '') next.set(key, value); else next.delete(key)
    setParams(next)
  }

  const statesList = browse?.states ?? []
  const townsList = browse?.towns ?? []
  const listed = new Set(['', ...statesList.map((s) => `state:${s.state_slug}`), ...townsList.map((t) => `town:${t.state_slug}:${t.town_slug}`)])
  const wanted = current.town !== '' ? `town:${current.state}:${current.town}` : current.state !== '' ? `state:${current.state}` : current.q !== '' || current.name !== '' || current.area !== '' ? 'here' : ''
  const herePlace = result === null ? '' : result.kind === 'area' ? word(result.place.area) : result.kind === 'name' ? `Shops named “${word(result.place.name)}”` : result.kind === 'town' ? `${word(result.place.town)}, ${word(result.place.state)}` : result.kind === 'state' ? `${word(result.place.state)} State` : word(result.place.text)
  const townValue = listed.has(wanted) ? wanted : 'here'
  const pickTown = (value: string): void => {
    const [kind, state, town] = value.split(':')
    if (kind === 'town' && state !== undefined && town !== undefined) go({ state, town }, '')
    else if (kind === 'state' && state !== undefined) go({ state }, '')
    else go({}, '')
  }
  const grouped = result !== null && (result.kind === 'all' || result.kind === 'state' || result.kind === 'name' || result.kind === 'area' || result.fallback)
  const filtered = current.type !== '' || current.product !== ''
  const choices = result?.place.options ?? []
  const firstChoice = choices[0]
  const nothing: Nothing | null = result === null || failed
    ? null
    : result.kind === 'none'
      ? { place: current.q === '' && current.name === '', text: word(result.place.text) !== '' ? word(result.place.text) : text !== '' ? text : titleCase(current.town !== '' ? current.town : current.area !== '' ? current.area : current.state) }
      : (result.kind === 'town' || result.kind === 'state' || result.kind === 'name') && result.total === 0 && !result.fallback && !filtered
        ? { place: result.kind !== 'name', text: result.kind === 'town' ? word(result.place.town) : result.kind === 'name' ? word(result.place.name) : `${word(result.place.state)} State` }
        : null
  const chooseTitle = result?.kind === 'choose' ? (result.place.same_name === true && firstChoice !== undefined ? `Which ${word(firstChoice.town)}?` : 'Did you mean…?') : ''
  const typed = text.trim()

  return (
    <div className="whereTo">
      <div className="whereTo__header">
        <h1 className="whereTo__headerName">Where To Buy</h1>
        <p className="whereTo__subHeaderName">Find a supermarket, store or distributor near you that sells Charis Foods</p>
        <div className="whereTo__images" aria-hidden>
          <img src={where1Image} alt="" className="whereTo__image1" />
          <img src={where2Image} alt="" className="whereTo__image2" />
        </div>
      </div>

      <form className="whereTo__search" role="search" onSubmit={submit}>
        <div className="whereTo__fields">
          <div className="whereTo__field whereTo__field--search">
            <label htmlFor="where-search" className="whereTo__label">Town, city or state</label>
            <div className="whereTo__combo">
              <TiLocation aria-hidden className="whereTo__inputIcon" />
              <input
                id="where-search"
                ref={input}
                className="whereTo__input"
                type="text"
                maxLength={60}
                autoComplete="off"
                placeholder="e.g. Port Harcourt or Lagos"
                role="combobox"
                aria-expanded={showSuggest}
                aria-controls="where-suggestions"
                aria-autocomplete="list"
                aria-activedescendant={showSuggest && chosen !== undefined ? `option-${chosen.id}` : undefined}
                aria-invalid={field !== '' ? true : undefined}
                aria-describedby={field !== '' ? 'where-field-error' : undefined}
                value={text}
                onChange={(e) => { editing.current = true; setText(e.target.value); setOpen(true); setActive(-1); setField('') }}
                onKeyDown={keyDown}
                onBlur={() => { setTimeout(() => { setOpen(false); setActive(-1) }, 150) }}
              />
              {showSuggest && (
                <ul id="where-suggestions" role="listbox" className="whereTo__suggestions" aria-label="Suggestions">
                  {options.length === 0
                    ? <li role="option" aria-selected={false} className="whereTo__suggestion whereTo__suggestion--none" onMouseDown={(e) => { e.preventDefault(); go({ q: typed }) }}>No suggestions for “{typed}”. Press Search to see where Charis is sold.</li>
                    : options.map((o, i) => (
                      <li
                        key={o.id}
                        id={`option-${o.id}`}
                        role="option"
                        aria-selected={i === active}
                        className={`whereTo__suggestion${i === active ? ' whereTo__suggestion--active' : ''}`}
                        onMouseDown={(e) => { e.preventDefault(); go(o.go, o.label) }}
                      >
                        <span className="whereTo__suggestionName">{o.label.toLowerCase().startsWith(typed.toLowerCase()) ? <><strong>{o.label.slice(0, typed.length)}</strong>{o.label.slice(typed.length)}</> : o.label}</span>
                        {o.sub !== '' && <span className="whereTo__suggestionSub">{o.sub}</span>}
                        {o.count !== null && <span className="whereTo__suggestionCount">{count(o.count)}</span>}
                      </li>
                    ))}
                </ul>
              )}
            </div>
          </div>
          <div className="whereTo__field whereTo__field--town">
            <label htmlFor="where-town" className="whereTo__label">or choose a town</label>
            <select id="where-town" className="whereTo__select" value={townValue} onChange={(e) => { pickTown(e.target.value) }}>
              {townValue === 'here' && <option value="here" disabled>{herePlace !== '' ? herePlace : 'This search'}</option>}
              <option value="">All towns</option>
              {statesList.map((s) => (
                <optgroup key={s.state_slug} label={`${s.state} State`}>
                  <option value={`state:${s.state_slug}`}>All of {s.state} ({s.count})</option>
                  {townsList.filter((t) => t.state_slug === s.state_slug).map((t) => <option key={t.town_slug} value={`town:${t.state_slug}:${t.town_slug}`}>{t.town} ({t.count})</option>)}
                </optgroup>
              ))}
            </select>
          </div>
          <button type="submit" className="whereTo__pill whereTo__submit"><span className="whereTo__pillDot" aria-hidden><FiSearch /></span>Search</button>
        </div>
        {field !== '' && <p id="where-field-error" className="whereTo__fieldError">{field}</p>}
        {browseFailed && <p className="whereTo__townsError">We couldn't load the towns right now. <button type="button" className="whereTo__textButton" onClick={() => { setRetry((r) => r + 1) }}>Try again</button> <Link className="whereTo__textButton" to="/contact">Contact us</Link></p>}
      </form>

      <div className="whereTo__content">

        <div aria-live="polite" className="whereTo__live">
          {loading && <span className="visuallyHidden">Loading shops</span>}
          {!loading && nothing !== null && <span className="visuallyHidden">{nothingTitle(nothing)}</span>}
          {!loading && !failed && chooseTitle !== '' && <span className="visuallyHidden">{`${chooseTitle} ${choices.length === 1 ? '1 choice' : `${String(choices.length)} choices`}.`}</span>}
          {!loading && nothing === null && result !== null && result.kind !== 'none' && result.kind !== 'choose' && <span className="visuallyHidden">{heading(result)}</span>}
        </div>

        {loading && result === null && (
          <div className="whereTo__loading" aria-hidden>
            <div className="whereTo__skeletonHeading" />
            {[0, 1, 2, 3].map((i) => <div key={i} className="whereTo__skeletonCard" />)}
          </div>
        )}

        {failed && (
          <div className="whereTo__notice" role="alert">
            <p className="whereTo__noticeTitle">We couldn't load shops right now.</p>
            <p>Please try again in a moment. The rest of the site still works.</p>
            <div className="whereTo__noticeActions">
              <button type="button" className="whereTo__pill" onClick={() => { setRetry((r) => r + 1) }}><span className="whereTo__pillDot" aria-hidden>↻</span>Try again</button>
              <Link className="outletCard__button" to="/contact">Contact us</Link>
            </div>
          </div>
        )}

        {!failed && result !== null && result.kind === 'choose' && (
          <section className="whereTo__results">
            <h2 ref={heading2} className="whereTo__resultsTitle" tabIndex={-1}>{chooseTitle}</h2>
            <div className="whereTo__chips">
              {choices.map((o) => {
                const label = optionLabel(o)
                return <Chip key={`${o.kind}-${label}`} pressed={false} onClick={() => { go(optionGo(o), o.kind === 'town' ? word(o.town) : label) }}>{label} ({o.count})</Chip>
              })}
            </div>
          </section>
        )}

        {!failed && result !== null && result.kind === 'none' && nothing !== null && (
          <section className="whereTo__results">
            <Missing nothing={nothing} />
            {browse !== null && browse.towns.length > 0 && (
              <>
                <p>Choose a town below, or contact us.</p>
                <div className="whereTo__chips">{browse.towns.map((t) => <Chip key={`${t.state_slug}-${t.town_slug}`} pressed={false} onClick={() => { go({ state: t.state_slug, town: t.town_slug }, t.town) }}>{t.town} ({t.count})</Chip>)}</div>
              </>
            )}
          </section>
        )}

        {!failed && result !== null && (result.kind === 'all' || result.kind === 'town' || result.kind === 'state' || result.kind === 'area' || result.kind === 'name') && (
          <section className="whereTo__results">
            {result.kind === 'all' && result.total === 0 && !filtered ? <p className="whereTo__notice">Shops appear here as Charis adds them.</p> : nothing !== null ? <Missing nothing={nothing} /> : (
              <>
                {result.fallback && (
                  <div className="whereTo__notice">
                    <p>No shops in <strong>{result.place.town}</strong> yet. {result.total === 1 ? 'Here is' : 'Here are'} {result.total} in {result.place.state} State.</p>
                  </div>
                )}
                <div className="whereTo__resultsTop">
                  <h2 ref={heading2} className="whereTo__resultsTitle" tabIndex={-1}>{heading(result)}</h2>
                  {result.kind !== 'all' && <button type="button" className="whereTo__textButton" onClick={() => { go({}, '') }}>Show all shops</button>}
                </div>
                {result.type_counts.length > 0 && (
                  <div className="whereTo__filters" role="group" aria-label="Type">
                    <span className="whereTo__filterLabel">Type</span>
                    <div className="whereTo__chips">
                      <Chip pressed={current.type === ''} onClick={() => { setFilter('type', '') }}>All</Chip>
                      {result.type_counts.map((t) => <Chip key={t.slug} pressed={current.type === t.slug} onClick={() => { setFilter('type', current.type === t.slug ? '' : t.slug) }}>{t.name} {t.count}</Chip>)}
                    </div>
                  </div>
                )}
                {result.product_counts.length > 0 && (
                  <div className="whereTo__filters" role="group" aria-label="Stocks">
                    <span className="whereTo__filterLabel">Stocks</span>
                    <div className="whereTo__chips">
                      <Chip pressed={current.product === ''} onClick={() => { setFilter('product', '') }}>Any product</Chip>
                      {result.product_counts.map((p) => <Chip key={p.id} pressed={current.product === p.id} onClick={() => { setFilter('product', current.product === p.id ? '' : p.id) }}>{p.name}</Chip>)}
                    </div>
                  </div>
                )}
                {result.outlets.length === 0 && filtered ? (
                  <div className="whereTo__notice">
                    <p>No shops match these filters.</p>
                    <button type="button" className="outletCard__button" onClick={() => { const next = new URLSearchParams(params); next.delete('type'); next.delete('product'); setParams(next) }}>Clear filters</button>
                  </div>
                ) : <Results outlets={result.outlets} grouped={grouped} />}
                {result.total > result.outlets.length && <p className="whereTo__more">Showing the first {result.outlets.length} of {result.total}. Choose a town to see the rest.</p>}
              </>
            )}
          </section>
        )}

        <section className="whereTo__footerNote">
          <p>Can't find a shop near you? <Link to="/contact">Contact us</Link> · <a href={portalRegister}>Become a distributor</a></p>
        </section>
      </div>
    </div>
  )
}
