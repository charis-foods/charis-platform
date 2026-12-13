import { Badge } from '@charis/shared/components/Badge'
import { lagosTime } from '@charis/shared/lib/dates'
import { useEffect, useRef, useState, type ReactElement } from 'react'
import { Link, NavLink, useLocation, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { SelectInput, TextInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { useNotice } from '../ui/notice'
import { Page, Work } from '../ui/Page'
import { audiences, audienceWords, useHelpAnswers, useTeamQuestions, type HelpAnswerRow } from './data'
import '../websiteAnswers/answers.css'
import './help.css'

export const intro = 'Answers staff and distributors see in Ask Charis inside the admin and portal. Answers for website visitors are in Website answers.'

export const HelpTabs = (): ReactElement => {
  const questions = useTeamQuestions()
  const waiting = questions.data?.waiting
  return (
    <nav className="tabs help-tabs" aria-label="Help answers">
      <NavLink className="chip" to="/help-answers" end>Answers</NavLink>
      <NavLink className="chip" to="/help-answers/questions">Questions for the team{waiting === undefined ? '' : ` (${String(waiting)} waiting)`}</NavLink>
    </nav>
  )
}

const matches = (a: HelpAnswerRow, text: string): boolean => {
  const t = text.trim().toLowerCase()
  return t === '' || [a.question, a.answer, ...a.other_ways].some((part) => part.toLowerCase().includes(t))
}

const AnswerRow = ({ answer: a }: Readonly<{ answer: HelpAnswerRow }>): ReactElement => (
  <li className="answer-row">
    <Link className="row-link" to={`/help-answers/${a.id}`}>
      <strong className="answer-row-question">{a.question}</strong>
      <span className="answer-row-cell"><span className="answer-row-label">Audience</span>{audienceWords[a.audience] ?? a.audience}</span>
      <span className="answer-row-cell"><span className="answer-row-label">Suggested</span>{a.active && a.suggested_order !== null ? `Suggested ${String(a.suggested_order)}` : 'No'}</span>
      <span className="answer-row-cell"><span className="answer-row-label">Status</span><Badge words={a.active ? 'On' : 'Off'} look={a.active ? 'confirmed' : 'awaiting'} /></span>
      <span className="answer-row-cell muted"><span className="answer-row-label">Last changed</span>{lagosTime(a.last_changed_at ?? a.updated_at)}{a.last_changed_by === null || a.last_changed_by === undefined ? '' : ` · ${a.last_changed_by}`}</span>
    </Link>
  </li>
)

const saidSchema = z.object({ said: z.string() })

export const HelpAnswers = (): ReactElement => {
  const [search, setSearch] = useSearchParams()
  const [text, setText] = useState('')
  const audience = search.get('audience') ?? ''
  const all = useHelpAnswers()
  const location = useLocation()
  const said = saidSchema.safeParse(location.state).data?.said
  const told = useRef(false)
  const { show: tell } = useNotice()
  useEffect(() => {
    if (said === undefined || told.current) return
    told.current = true
    tell({ look: 'success', words: said })
    window.history.replaceState(null, '')
  }, [said, tell])
  const pick = (list: readonly HelpAnswerRow[]): readonly HelpAnswerRow[] => list
    .filter((a) => audience === '' || a.audience === audience)
    .filter((a) => matches(a, text))
    .toSorted((x, y) => x.question.localeCompare(y.question))
  return (
    <Page title="Help answers">
      <p className="muted">{intro}</p>
      <HelpTabs />
      <div className="actions">
        <Link className="button button-start" to="/help-answers/new">Add answer</Link>
      </div>
      <Work>
        <div className="search">
          <SelectInput label="Audience" value={audience} change={(v) => { setSearch((was) => { const next = new URLSearchParams(was); if (v === '') next.delete('audience'); else next.set('audience', v); return next }) }} options={[['', 'All'], ...audiences]} />
        </div>
        <div className="search" role="search">
          <TextInput label="Search questions and answers" type="search" value={text} change={setText} />
        </div>
        <Load query={all}>
          {(list) => {
            const found = pick(list)
            return found.length === 0 ? <p className="muted">No answers match.</p> : (
              <>
                <div className="answer-head" aria-hidden><span>Main question</span><span>Audience</span><span>Suggested</span><span>Status</span><span>Last changed</span></div>
                <ul className="plain-list answer-list">{found.map((a) => <AnswerRow key={a.id} answer={a} />)}</ul>
              </>
            )
          }}
        </Load>
      </Work>
    </Page>
  )
}
