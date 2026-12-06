import { Badge } from '@charis/shared/components/Badge'
import { lagosTime } from '@charis/shared/lib/dates'
import { useEffect, useState, type ReactElement, type SubmitEvent } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { SelectInput, TextInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { useNotice } from '../ui/notice'
import { Page, Work } from '../ui/Page'
import { topics, topicWords, useAnswers, useUnanswered, type Answer } from './data'
import './answers.css'

const shows = [['', 'All'], ['on', 'On'], ['off', 'Off'], ['suggested', 'Suggested']] as const

const matches = (a: Answer, text: string): boolean => {
  const t = text.trim().toLowerCase()
  return t === '' || [a.question, a.answer, ...a.other_ways].some((part) => part.toLowerCase().includes(t))
}

const AnswerRow = ({ answer: a }: Readonly<{ answer: Answer }>): ReactElement => (
  <li className="answer-row">
    <Link className="row-link" to={`/website-answers/${a.id}`}>
      <strong className="answer-row-question">{a.question}</strong>
      <span className="answer-row-cell"><span className="answer-row-label">Topic</span>{topicWords[a.topic] ?? a.topic}</span>
      <span className="answer-row-cell"><span className="answer-row-label">Suggested</span>{a.active && a.suggested_order !== null ? `Suggested ${String(a.suggested_order)}` : 'No'}</span>
      <span className="answer-row-cell"><span className="answer-row-label">Status</span><Badge words={a.active ? 'On' : 'Off'} look={a.active ? 'confirmed' : 'awaiting'} /></span>
      <span className="answer-row-cell muted"><span className="answer-row-label">Last changed</span>{a.last_changed_at === null ? '' : lagosTime(a.last_changed_at)}{a.last_changed_by === null ? '' : ` · ${a.last_changed_by}`}</span>
    </Link>
  </li>
)

const saidSchema = z.object({ said: z.string() })

export const Answers = (): ReactElement => {
  const [search, setSearch] = useSearchParams()
  const [text, setText] = useState(search.get('q') ?? '')
  const topic = search.get('topic') ?? ''
  const show = search.get('show') ?? ''
  const all = useAnswers()
  const waiting = useUnanswered(true)
  const notice = useNotice()
  const location = useLocation()
  const navigate = useNavigate()
  const said = saidSchema.safeParse(location.state).data?.said
  useEffect(() => {
    if (said === undefined) return
    notice.show({ look: 'success', words: said })
    void navigate(location.pathname + location.search, { replace: true, state: null })
  }, [said, notice, navigate, location.pathname, location.search])
  const set = (key: string, value: string): void => {
    setSearch((was) => {
      const next = new URLSearchParams(was)
      if (value === '') next.delete(key)
      else next.set(key, value)
      return next
    })
  }
  const pick = (list: readonly Answer[]): readonly Answer[] => list
    .filter((a) => topic === '' || a.topic === topic)
    .filter((a) => show === '' || (show === 'on' && a.active) || (show === 'off' && !a.active) || (show === 'suggested' && a.active && a.suggested_order !== null))
    .filter((a) => matches(a, search.get('q') ?? ''))
    .toSorted((x, y) => show === 'suggested' ? (x.suggested_order ?? 0) - (y.suggested_order ?? 0) : x.question.localeCompare(y.question))
  return (
    <Page title="Website answers">
      <p className="muted">What Ask Charis answers on the website, and the questions on the For distributors page.</p>
      <div className="actions">
        <Link className="button button-start" to="/website-answers/new">Add answer</Link>
        <Link className="button button-secondary" to="/website-answers/unanswered">Questions with no answer{waiting.data === undefined ? '' : ` (${String(waiting.data.count)})`}</Link>
      </div>
      <Work>
        <div className="search">
          <SelectInput label="Topic" value={topic} change={(v) => { set('topic', v) }} options={[['', 'All topics'], ...topics]} />
          <SelectInput label="Show" value={show} change={(v) => { set('show', v) }} options={shows} />
        </div>
        <form className="search" role="search" onSubmit={(event: SubmitEvent) => { event.preventDefault(); set('q', text.trim()) }}>
          <TextInput label="Search questions and answers" type="search" value={text} change={(v) => { setText(v); set('q', v.trim()) }} />
          <button type="submit" className="button button-secondary">Search</button>
        </form>
        <Load query={all}>
          {(list) => {
            const found = pick(list)
            return found.length === 0 ? <p className="muted">No answers match.</p> : (
              <>
                <div className="answer-head" aria-hidden><span>Main question</span><span>Topic</span><span>Suggested</span><span>Status</span><span>Last changed</span></div>
                <ul className="plain-list answer-list">{found.map((a) => <AnswerRow key={a.id} answer={a} />)}</ul>
              </>
            )
          }}
        </Load>
      </Work>
    </Page>
  )
}
