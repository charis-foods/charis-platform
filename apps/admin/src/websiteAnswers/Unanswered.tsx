import { Confirm } from '@charis/shared/components/Confirm'
import { RowActions } from '@charis/shared/components/Layout'
import { lagosTime } from '@charis/shared/lib/dates'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, type ReactElement } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { SelectInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { useNotice } from '../ui/notice'
import { Page } from '../ui/Page'
import { useAction } from '../ui/useAction'
import { answerActs, dismissOlder, useUnanswered } from './data'
import './answers.css'

const ages = [['0', 'All'], ['1', 'Older than 1 day'], ['7', 'Older than 7 days'], ['30', 'Older than 30 days']] as const

const confirmWords = (days: string): string =>
  days === '0' ? "Dismiss every question in the list? This can't be undone." : `Dismiss every question last asked ${days === '1' ? '1 day' : `${days} days`} ago or more? This can't be undone.`

const saidSchema = z.object({ said: z.string() })

export const Unanswered = (): ReactElement => {
  const list = useUnanswered()
  const action = useAction()
  const { show } = useNotice()
  const notice = useNotice()
  const client = useQueryClient()
  const location = useLocation()
  const navigate = useNavigate()
  const [days, setDays] = useState('30')
  const [clearing, setClearing] = useState(false)
  const said = saidSchema.safeParse(location.state).data?.said
  useEffect(() => {
    if (said === undefined) return
    notice.show({ look: 'waiting', words: said })
    void navigate(location.pathname, { replace: true, state: null })
  }, [said, notice, navigate, location.pathname])
  const dismissAll = (): void => {
    setClearing(true)
    void dismissOlder(Number(days)).then(async (count) => {
      await client.invalidateQueries()
      notice.show({ look: 'success', words: `Dismissed ${String(count)} ${count === 1 ? 'question' : 'questions'}.` })
    }, () => {
      notice.show({ look: 'error', words: "That didn't work. Try again." })
    }).finally(() => { setClearing(false) })
  }
  const busy = action.busy || clearing
  return (
    <Page title="Questions with no answer" back={{ to: '/website-answers', words: 'All website answers' }}>
      <p className="lead">Hidden after 90 days and then deleted. Only the typed words are kept, nothing about the visitor.</p>
      {action.notice}
      <Load query={list}>
        {(found) => (
          <section className="work-panel" aria-label="Questions with no answer">
            <div className="panel-head"><p><strong>{found.count.toLocaleString('en-NG')} of 5,000 kept</strong></p>{found.count > 500 && <span className="muted">Showing the 500 most asked</span>}</div>
            {found.count >= 5000 && <div className="panel panel-waiting" role="status">The list is full, so new questions aren't being kept. Dismiss old ones to make room.</div>}
            {found.count > 0 && (
              <div className="filters">
                <SelectInput label="Which questions" value={days} change={setDays} disabled={busy} options={ages} />
                <Confirm action="Dismiss all" confirm="Yes, dismiss" destructive openerClass="button-link button-link-danger" busy={busy} check={() => true} run={dismissAll}>
                  <p>{confirmWords(days)}</p>
                </Confirm>
              </div>
            )}
            {(found.rows ?? []).length === 0 ? <p className="muted">No questions waiting.</p> : (
              <table className="table table-cards table-compact">
                <thead><tr><th>What visitors typed</th><th className="num">Times asked</th><th>Last asked</th><th className="row-actions"><span className="visually-hidden">Actions</span></th></tr></thead>
                <tbody>
                  {(found.rows ?? []).map((row) => (
                    <tr key={row.text_key}>
                      <td><span className="unanswered-text">{row.text}</span></td>
                      <td className="num" data-label="Times asked" data-unit={row.times === 1 ? 'time' : 'times'}>{row.times}</td>
                      <td data-label="Last asked">{lagosTime(row.last_at)}</td>
                      <RowActions>
                        <Link className="button-link" to={`/website-answers/new?from=${encodeURIComponent(row.text_key)}`} aria-label={`Write an answer: ${row.text}`}>Write an answer</Link>
                        <button type="button" className="button-link button-link-danger" aria-label={`Dismiss: ${row.text}`} disabled={busy} onClick={() => { action.run(async (client) => { const r = await answerActs.dismiss(row.text_key)(client); show(null); return r }) }}>Dismiss</button>
                      </RowActions>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        )}
      </Load>
    </Page>
  )
}
