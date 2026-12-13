import { lagosTime } from '@charis/shared/lib/dates'
import { Filters, RowActions } from '@charis/shared/components/Layout'
import { useEffect, useState, type ReactElement } from 'react'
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
  const where = (a: Readonly<{ type: string; order_id: string | null; distributor_id: string | null }>): string | null => {
    if (a.order_id !== null) return a.type === 'payment_submitted' ? `/orders/${a.order_id}/review` : `/orders/${a.order_id}`
    return a.distributor_id === null ? null : `/distributors/${a.distributor_id}`
  }
  return (
    <Page title="Notifications" action={<button type="button" className="button button-secondary" disabled={test.busy} onClick={() => { test.run(sendTest) }}>Send test email</button>}>
      {test.notice}
      <Work title="Dashboard alerts">
        {seen.notice}
        <Load query={alerts}>
          {(list) => list.length === 0 ? <p className="muted">Nothing here yet.</p> : (
            <table className="table table-compact" aria-label="Dashboard alerts">
              <thead><tr><th scope="col">Alert</th><th scope="col">When</th><th scope="col" className="row-actions"><span className="visually-hidden">Actions</span></th></tr></thead>
              <tbody>
                {list.map((a) => {
                  const to = where(a)
                  return (
                    <tr key={a.id}>
                      <td>{to === null ? <strong>{a.title}</strong> : <Link className="name" to={to}>{a.title}</Link>}{a.order_id !== null && a.distributor_id !== null && <Link className="second-line" to={`/distributors/${a.distributor_id}`}>Open the distributor</Link>}</td>
                      <td className="nowrap cell-sum">{lagosTime(a.created_at)}</td>
                      <RowActions><button type="button" className="button-link" aria-label={`Mark seen: ${a.title}`} disabled={seen.busy} onClick={() => { seen.run(markRead(a.id)) }}>Mark seen</button></RowActions>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </Load>
      </Work>
      <Work title="Unsent emails" id="unsent"><Load query={unsent}>{(list) => <Emails jobs={list} canResend label="Unsent emails" />}</Load></Work>
      <Work title="All emails">
        <p className="lead">Unsent emails lists emails that failed or are stuck and still match the order; only these can be sent again. “May have been sent”: the first email may have arrived, so you will be asked to confirm. Everything else here is a record of emails that were sent.</p>
        <Filters label="Search emails" onSubmit={() => { setSearch(text.trim() === '' ? {} : { q: text.trim() }) }}>
          <TextInput label="Search recipient, order or distributor" type="search" value={text} change={setText} />
          <button type="submit" className="button button-secondary">Search</button>
          {search.get('q') !== null && <button type="button" className="button-link" onClick={() => { setText(''); setSearch({}) }}>Clear</button>}
        </Filters>
        <Load query={jobs}>{(list) => <Emails jobs={list} label="All emails" />}</Load>
      </Work>
    </Page>
  )
}
