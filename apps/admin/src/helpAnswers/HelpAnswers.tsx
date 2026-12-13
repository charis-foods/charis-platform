import { Badge } from '@charis/shared/components/Badge'
import { Filters } from '@charis/shared/components/Layout'
import { lagosDay } from '@charis/shared/lib/dates'
import { useEffect, useRef, useState, type ReactElement } from 'react'
import { Link, NavLink, useLocation, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { SelectInput, TextInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { useNotice } from '../ui/notice'
import { Page } from '../ui/Page'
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

const AnswerRow = ({ answer: a }: Readonly<{ answer: HelpAnswerRow }>): ReactElement => {
  const suggested = a.active && a.suggested_order !== null
  return (
    <tr className="answer-row">
      <td><Link className="name" to={`/help-answers/${a.id}`}>{a.question}</Link></td>
      <td data-label="Audience">{audienceWords[a.audience] ?? a.audience}</td>
      <td data-label="Suggested" className={suggested ? undefined : 'card-hide'}>{suggested ? `Suggested ${String(a.suggested_order)}` : <span className="muted">No</span>}</td>
      <td data-label="Status" className="card-status"><Badge words={a.active ? 'On' : 'Off'} look={a.active ? 'confirmed' : 'awaiting'} /></td>
      <td data-label="Last changed" className="card-hide">{lagosDay(a.last_changed_at ?? a.updated_at)}{a.last_changed_by !== null && a.last_changed_by !== undefined && <span className="second-line">{a.last_changed_by}</span>}</td>
    </tr>
  )
}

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
    <Page title="Help answers" action={<Link className="button" to="/help-answers/new">+ Add answer</Link>}>
      <p className="lead">{intro}</p>
      <HelpTabs />
      <section className="work-panel" aria-label="Help answers">
        <Filters>
          <TextInput label="Search questions and answers" type="search" value={text} change={setText} />
          <SelectInput label="Audience" value={audience} change={(v) => { setSearch((was) => { const next = new URLSearchParams(was); if (v === '') next.delete('audience'); else next.set('audience', v); return next }) }} options={[['', 'All'], ...audiences]} />
        </Filters>
        <Load query={all}>
          {(list) => {
            const found = pick(list)
            return found.length === 0 ? <p className="muted">No answers match.</p> : (
              <>
                <table className="table table-cards table-compact">
                  <thead><tr><th>Main question</th><th>Audience</th><th>Suggested</th><th>Status</th><th>Last changed</th></tr></thead>
                  <tbody>{found.map((a) => <AnswerRow key={a.id} answer={a} />)}</tbody>
                </table>
                <div className="table-foot"><span>{found.length === list.length ? `${String(list.length)} ${list.length === 1 ? 'answer' : 'answers'}` : `Showing ${String(found.length)} of ${String(list.length)} answers`}</span></div>
              </>
            )
          }}
        </Load>
      </section>
    </Page>
  )
}
