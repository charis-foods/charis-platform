import { lagosTime } from '@charis/shared/lib/dates'
import { useEffect, useState, type ReactElement, type SubmitEvent } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { markRead, sendTest, useAlerts, useJobs, useUnsent } from '../data'
import { Emails } from '../ui/Emails'
import { TextInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { Page, Work } from '../ui/Page'
import { useAction } from '../ui/useAction'

export const Notifications = (): ReactElement => {
  const [search, setSearch] = useSearchParams()
  const [text, setText] = useState(search.get('q') ?? '')
  const alerts = useAlerts()
  const unsent = useUnsent()
  const jobs = useJobs({ text: search.get('q') ?? '' })
  const test = useAction()
  const seen = useAction()
  const { hash } = useLocation()
  const unsentReady = unsent.isSuccess
  useEffect(() => {
    if (hash !== '#unsent' || !unsentReady) return
    const target = document.getElementById('unsent')
    target?.scrollIntoView({ block: 'start' })
    target?.focus({ preventScroll: true })
  }, [hash, unsentReady])
  return (
    <Page title="Notifications">
      <button type="button" className="button button-secondary button-start" disabled={test.busy} onClick={() => { test.run(sendTest) }}>Send test email</button>
      {test.notice}
      <Work title="Dashboard alerts">
        {seen.notice}
        <Load query={alerts}>
          {(list) => list.length === 0 ? <p className="muted">Nothing here yet.</p> : (
            <ul className="plain-list">
              {list.map((a) => (
                <li key={a.id} className="email">
                  <div className="email-words"><strong>{a.title}</strong><span className="muted">{lagosTime(a.created_at)}</span></div>
                  {a.order_id !== null && <Link className="button button-secondary" to={a.type === 'payment_submitted' ? `/orders/${a.order_id}/review` : `/orders/${a.order_id}`}>Open</Link>}
                  {a.distributor_id !== null && <Link className="button button-secondary" to={`/distributors/${a.distributor_id}`}>Open</Link>}
                  <button type="button" className="button button-secondary" aria-label={`Mark seen: ${a.title}`} disabled={seen.busy} onClick={() => { seen.run(markRead(a.id)) }}>Mark seen</button>
                </li>
              ))}
            </ul>
          )}
        </Load>
      </Work>
      <Work title="Unsent emails" id="unsent"><Load query={unsent}>{(list) => <Emails jobs={list} canResend />}</Load></Work>
      <Work title="All emails">
        <form className="search" role="search" onSubmit={(event: SubmitEvent) => { event.preventDefault(); setSearch(text.trim() === '' ? {} : { q: text.trim() }) }}>
          <TextInput label="Search recipient, order or distributor" type="search" value={text} change={setText} />
          <button type="submit" className="button button-secondary">Search</button>
        </form>
        <p className="muted">Unsent emails lists emails that failed or are stuck and still match the order; only these can be sent again. “May have been sent”: the first email may have arrived, so you will be asked to confirm. Everything else here is a record of emails that were sent.</p>
        <Load query={jobs}>{(list) => <Emails jobs={list} />}</Load>
      </Work>
    </Page>
  )
}
