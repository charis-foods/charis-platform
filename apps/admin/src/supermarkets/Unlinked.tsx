import { useEffect, useRef, type ReactElement } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useUnlinkedSupermarkets } from '../outlets/data'
import { Load } from '../ui/Load'
import { Work } from '../ui/Page'
import { branchName } from './data'

export const UnlinkedNotice = (): ReactElement => {
  const shops = useUnlinkedSupermarkets()
  const n = shops.data?.length ?? 0
  return n === 0 ? <></> : <p className="panel panel-neutral" role="status">{n === 1 ? '1 supermarket shop in Outlets is' : `${String(n)} supermarket shops in Outlets are`} not on an account yet. <Link to="/supermarkets/accounts#unlinked-shops">See {n === 1 ? 'it' : 'them'}</Link></p>
}

export const UnlinkedShops = (): ReactElement => {
  const shops = useUnlinkedSupermarkets()
  const location = useLocation()
  const section = useRef<HTMLElement>(null)
  const ready = (shops.data?.length ?? 0) > 0
  useEffect(() => { if (ready && location.hash === '#unlinked-shops') section.current?.scrollIntoView() }, [ready, location.hash, location.key])
  return (
    <Load query={shops}>
      {(found) => found.length === 0 ? <></> : (
        <Work>
          <section ref={section} aria-labelledby="unlinked-shops">
            <h2 id="unlinked-shops">Supermarket shops not on an account yet</h2>
            <p className="muted">These shops are in Outlets as supermarkets, but Charis has no account for them. Create one only for a shop that buys from Charis.</p>
            <ul className="plain-list">
              {found.map((s) => (
                <li key={s.id} className="setting-row">
                  <span><strong>{branchName(s.name ?? 'Unnamed shop', s.branch_label)}</strong> <span className="muted">{s.town_name ?? 'no town'}{s.state === null ? '' : `, ${s.state}`} · {s.status === 'published' ? 'On Where To Buy' : s.status === 'draft' ? 'Draft' : 'Hidden'}</span></span>
                  <Link className="button button-secondary" to={`/supermarkets/accounts/new?outlet=${s.id}`}>Create account</Link>
                </li>
              ))}
            </ul>
          </section>
        </Work>
      )}
    </Load>
  )
}
