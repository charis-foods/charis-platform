import { lagosTime } from '@charis/shared/lib/dates'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, type ReactElement } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { SelectInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { useNotice } from '../ui/notice'
import { Page, Work } from '../ui/Page'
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
  const notice = useNotice()
  const client = useQueryClient()
  const location = useLocation()
  const navigate = useNavigate()
  const [days, setDays] = useState('30')
  const [asking, setAsking] = useState(false)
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
      setAsking(false)
      await client.invalidateQueries()
      notice.show({ look: 'success', words: `Dismissed ${String(count)} ${count === 1 ? 'question' : 'questions'}.` })
    }, () => {
      notice.show({ look: 'error', words: "That didn't work. Try again." })
    }).finally(() => { setClearing(false) })
  }
  const busy = action.busy || clearing
  return (
    <Page title="Questions with no answer">
      <Link to="/website-answers">← All website answers</Link>
      <p className="muted">Hidden after 90 days and then deleted. Only the typed words are kept, nothing about the visitor.</p>
      {action.notice}
      <Load query={list}>
        {(found) => (
          <Work>
            <p><strong>{found.count.toLocaleString('en-NG')} of 5,000 kept</strong></p>
            {found.count >= 5000 && <div className="panel panel-yellow" role="status">The list is full, so new questions aren't being kept. Dismiss old ones to make room.</div>}
            {found.count > 0 && (
              <div className="search">
                <SelectInput label="Dismiss all" value={days} change={(v) => { setDays(v); setAsking(false) }} disabled={busy} options={ages} />
                <button type="button" className="button button-secondary" disabled={busy} onClick={() => { setAsking(true) }}>Dismiss all</button>
              </div>
            )}
            {asking && (
              <div className="answer-ask" role="alertdialog" aria-label="Dismiss all">
                <p>{confirmWords(days)}</p>
                <div className="actions">
                  <button type="button" className="button" disabled={busy} onClick={dismissAll}>Yes, dismiss</button>
                  <button type="button" className="button button-secondary" disabled={busy} onClick={() => { setAsking(false) }}>No, keep them</button>
                </div>
              </div>
            )}
            {(found.rows ?? []).length === 0 ? <p className="muted">No questions waiting.</p> : (
              <>
                {found.count > 500 && <p className="muted">Showing the 500 most asked</p>}
                <div className="unanswered-head" aria-hidden><span>What visitors typed</span><span>Times asked</span><span>Last asked</span><span></span></div>
                <ul className="plain-list unanswered-list">
                  {(found.rows ?? []).map((row) => (
                    <li key={row.text_key} className="unanswered-row">
                      <span className="unanswered-text">{row.text}</span>
                      <span><span className="answer-row-label">Times asked </span>{row.times}</span>
                      <span className="muted"><span className="answer-row-label">Last asked </span>{lagosTime(row.last_at)}</span>
                      <span className="unanswered-actions">
                        <Link className="button" to={`/website-answers/new?from=${encodeURIComponent(row.text_key)}`}>Write an answer<span className="visually-hidden">: {row.text}</span></Link>
                        <button type="button" className="link-button" disabled={busy} onClick={() => { action.run(answerActs.dismiss(row.text_key)) }}>Dismiss<span className="visually-hidden">: {row.text}</span></button>
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Work>
        )}
      </Load>
    </Page>
  )
}
