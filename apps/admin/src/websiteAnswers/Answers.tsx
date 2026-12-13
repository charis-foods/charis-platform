import { Badge } from '@charis/shared/components/Badge'
import { Filters } from '@charis/shared/components/Layout'
import { lagosDay } from '@charis/shared/lib/dates'
import { useEffect, useRef, useState, type ReactElement } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { SelectInput, TextInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { useNotice } from '../ui/notice'
import { Page } from '../ui/Page'
import { topics, topicWords, useAnswers, useUnanswered, type Answer } from './data'
import './answers.css'

const shows = [['', 'All'], ['on', 'On'], ['off', 'Off'], ['suggested', 'Suggested']] as const

const matches = (a: Answer, text: string): boolean => {
  const t = text.trim().toLowerCase()
  return t === '' || [a.question, a.answer, ...a.other_ways].some((part) => part.toLowerCase().includes(t))
}

const AnswerRow = ({ answer: a }: Readonly<{ answer: Answer }>): ReactElement => {
  const suggested = a.active && a.suggested_order !== null
  return (
    <tr className="answer-row">
      <td><Link className="name" to={`/website-answers/${a.id}`}>{a.question}</Link></td>
      <td data-label="Topic">{topicWords[a.topic] ?? a.topic}</td>
      <td data-label="Suggested" className={suggested ? undefined : 'card-hide'}>{suggested ? `Suggested ${String(a.suggested_order)}` : <span className="muted">No</span>}</td>
      <td data-label="Status" className="card-status"><Badge words={a.active ? 'On' : 'Off'} look={a.active ? 'confirmed' : 'awaiting'} /></td>
      <td data-label="Last changed" className="card-hide">{a.last_changed_at === null ? <span className="muted">Not yet</span> : lagosDay(a.last_changed_at)}{a.last_changed_by !== null && <span className="second-line">{a.last_changed_by}</span>}</td>
    </tr>
  )
}

const saidSchema = z.object({ said: z.string() })

export const Answers = (): ReactElement => {
  const [search, setSearch] = useSearchParams()
  const [text, setText] = useState('')
  const topic = search.get('topic') ?? ''
  const show = search.get('show') ?? ''
  const all = useAnswers()
  const waiting = useUnanswered(true)
  const notice = useNotice()
  const location = useLocation()
  const said = saidSchema.safeParse(location.state).data?.said
  const told = useRef(false)
  const { show: tell } = notice
  useEffect(() => {
    if (said === undefined || told.current) return
    told.current = true
    tell({ look: 'success', words: said })
    window.history.replaceState(null, '')
  }, [said, tell])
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
    .filter((a) => matches(a, text))
    .toSorted((x, y) => show === 'suggested' ? (x.suggested_order ?? 0) - (y.suggested_order ?? 0) : x.question.localeCompare(y.question))
  return (
    <Page title="Website answers" action={(
      <div className="actions">
        <Link className="button button-secondary" to="/website-answers/unanswered">Questions with no answer{waiting.data === undefined ? '' : ` (${String(waiting.data.count)})`}</Link>
        <Link className="button" to="/website-answers/new">+ Add answer</Link>
      </div>
    )}>
      <p className="lead">What Ask Charis answers on the website, and the questions on the For distributors page.</p>
      <section className="work-panel" aria-label="Website answers">
        <Filters>
          <TextInput label="Search questions and answers" type="search" value={text} change={setText} />
          <SelectInput label="Topic" value={topic} change={(v) => { set('topic', v) }} options={[['', 'All topics'], ...topics]} />
          <SelectInput label="Show" value={show} change={(v) => { set('show', v) }} options={shows} />
        </Filters>
        <Load query={all}>
          {(list) => {
            const found = pick(list)
            return found.length === 0 ? <p className="muted">No answers match.</p> : (
              <>
                <table className="table table-cards table-compact">
                  <thead><tr><th>Main question</th><th>Topic</th><th>Suggested</th><th>Status</th><th>Last changed</th></tr></thead>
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
