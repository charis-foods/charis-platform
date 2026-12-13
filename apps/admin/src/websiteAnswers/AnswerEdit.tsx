import { Confirm } from '@charis/shared/components/Confirm'
import { FormRow } from '@charis/shared/components/Layout'
import { lagosTime } from '@charis/shared/lib/dates'
import { useEffect, useState, type ReactElement } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { AreaInput, SelectInput, TextInput, Tick } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { useNotice } from '../ui/notice'
import { Page, Work } from '../ui/Page'
import { useAction } from '../ui/useAction'
import {
  answerActs, blankFields, buttons, buttonWords, errorFor, fieldsOf, readUnanswered, savedWords, topics, topicWords, useAnswer, useAnswerEvents,
  type Answer, type AnswerEvent, type AnswerFields,
} from './data'
import './answers.css'

const Preview = ({ fields }: Readonly<{ fields: AnswerFields }>): ReactElement => {
  const shown = [fields.button1, fields.button2].filter((b) => b !== 'none').map((b) => buttonWords[b] ?? b)
  return (
    <section className="answer-preview" aria-label="How visitors see it">
      <p className="answer-preview-title">How it looks on the website</p>
      <p className="answer-preview-strip">Ask Charis</p>
      <p className="answer-bubble answer-bubble-visitor">{fields.question.trim() === '' ? 'Main question' : fields.question}</p>
      <p className="answer-bubble">{fields.answer.trim() === '' ? 'The answer appears here.' : fields.answer}</p>
      {shown.length > 0 && <p className="answer-pills">{shown.map((b) => <span key={b} className="answer-pill"><span className="answer-pill-dot" aria-hidden>→</span>{b}</span>)}</p>}
    </section>
  )
}

const pairSchema = z.object({ old: z.unknown(), new: z.unknown() })
const shownValue = (v: unknown): string => (v === null || v === undefined ? '(empty)' : Array.isArray(v) ? (v.length === 0 ? '(none)' : v.map(shownValue).join(', ')) : typeof v === 'string' ? (topicWords[v] ?? buttonWords[v] ?? v) : typeof v === 'boolean' ? (v ? 'On' : 'Off') : JSON.stringify(v))
const fieldNames: Readonly<Record<string, string>> = {
  question: 'Main question', other_ways: 'Other ways people ask', answer: 'Answer', buttons: 'Buttons', topic: 'Topic', suggested_order: 'Suggested order', active: 'Status',
}
const changeWords = (changes: Readonly<Record<string, unknown>>): readonly string[] =>
  Object.entries(changes).map(([field, raw]) => {
    const pair = pairSchema.safeParse(raw)
    return pair.success ? `${fieldNames[field] ?? field}: ${shownValue(pair.data.old)} → ${shownValue(pair.data.new)}` : `${fieldNames[field] ?? field}: ${shownValue(raw)}`
  })
const eventTitle: Readonly<Record<AnswerEvent['type'], string>> = { created: 'Created', edited: 'Edited', switched_on: 'Switched on', switched_off: 'Switched off' }

const History = ({ id }: Readonly<{ id: string }>): ReactElement => {
  const events = useAnswerEvents(id)
  return (
    <Work title="History">
      <p className="muted">History can't be edited or deleted. Times are Nigerian time.</p>
      <Load query={events}>
        {(list) => <ul className="plain-list">{list.map((e) => (
          <li key={e.id} className="event">
            <strong>{eventTitle[e.type]}</strong>
            <span className="muted">{e.actor_name ?? 'Charis'} · {lagosTime(e.at)}</span>
            {e.type !== 'created' && changeWords(e.changes).map((line) => <span key={line}>{line}</span>)}
          </li>
        ))}</ul>}
      </Load>
    </Work>
  )
}

const same = (a: AnswerFields, b: AnswerFields): boolean => JSON.stringify(a) === JSON.stringify(b)

const Form = ({ answer, fromKey, startText, onHistory }: Readonly<{ answer: Answer | null; fromKey: string | null; startText: string; onHistory?: () => void }>): ReactElement => {
  const navigate = useNavigate()
  const [id] = useState(() => answer?.id ?? crypto.randomUUID())
  const opened = answer === null ? { ...blankFields, question: startText } : fieldsOf(answer)
  const [fields, setFields] = useState<AnswerFields>(opened)
  const [version, setVersion] = useState<number | null>(answer?.version ?? null)
  const [theirs, setTheirs] = useState<'hidden' | 'shown'>('hidden')
  const [previewOpen, setPreviewOpen] = useState(false)
  const latest = useAnswer(id)
  const action = useAction((done) => { if (done.id !== undefined) void navigate('/website-answers', { state: { said: savedWords } }) })
  const busy = action.busy
  const set = <K extends keyof AnswerFields>(key: K) => (value: AnswerFields[K]): void => { setFields((was) => ({ ...was, [key]: value })) }
  const stale = action.result?.result === 'stale' ? action.result : null
  const { show } = useNotice()
  useEffect(() => { if (stale !== null) show(null) }, [stale, show])
  const theirVersion = latest.data ?? null
  const save = (): void => { action.run(answerActs.save(id, fields, version, fromKey)) }
  const takeTheirs = (): void => {
    if (theirVersion === null) return
    setFields(fieldsOf(theirVersion))
    setVersion(theirVersion.version)
    setTheirs('hidden')
    action.reset()
  }
  const err = (key: string): string | undefined => errorFor(action.errors, key)
  const ways = fields.other_ways.split('\n').filter((w) => w.trim() !== '').length
  return (
    <div className="layout-form-side">
      <div className="stack">
        {stale === null && action.notice}
        {stale !== null && (
          <div className="panel panel-waiting" role="alert">
            <p>{stale.by ?? 'Someone'} changed this answer at {stale.at === null || stale.at === undefined ? 'just now' : lagosTime(stale.at)}. Reload to see their change before saving yours.</p>
            <div className="actions">
              <button type="button" className="button button-secondary" onClick={() => { setTheirs('shown') }}>Show their version</button>
              <Confirm action="Use their version" confirm="Yes, use their version" busy={busy} disabled={theirVersion === null} check={() => true} run={takeTheirs}>
                <p>Replace what you typed with their version?</p>
              </Confirm>
            </div>
            {theirs === 'shown' && theirVersion !== null && (
              <div className="answer-theirs">
                <p><strong>{theirVersion.question}</strong></p>
                <p>{theirVersion.answer}</p>
                {theirVersion.other_ways.length > 0 && <p>Other ways people ask: {theirVersion.other_ways.join(', ')}</p>}
                <p>Buttons: {theirVersion.buttons.length === 0 ? 'None' : theirVersion.buttons.map((b) => buttonWords[b] ?? b).join(', ')}</p>
                <p className="muted">{topicWords[theirVersion.topic] ?? theirVersion.topic} · {theirVersion.active ? 'On' : 'Off'}{theirVersion.suggested_order === null ? '' : ` · Suggested ${String(theirVersion.suggested_order)}`}</p>
              </div>
            )}
          </div>
        )}
        <section className="work-panel" aria-label="Answer">
          <div className="form">
          <TextInput label="Main question" help={`${String(fields.question.trim().length)} / 120`} value={fields.question} change={set('question')} disabled={busy} error={err('question')} />
          <AreaInput label="Other ways people ask" help={`Up to 10, one per line. For example, on two lines: become a distributor / how to join (${String(ways)} of 10)`} value={fields.other_ways} change={set('other_ways')} disabled={busy} error={err('other_ways')} />
          <AreaInput label="Answer" help={`${String(fields.answer.trim().length)} / 600. Plain text. No prices, no phone or bank numbers (write dates with the month as a word). Use the buttons below for links.`} value={fields.answer} change={set('answer')} disabled={busy} error={err('answer')} />
          <FormRow>
            <SelectInput label="Button 1" size="s" value={fields.button1} change={set('button1')} disabled={busy} options={[['none', 'None'], ...buttons]} error={err('buttons')} />
            <SelectInput label="Button 2" size="s" value={fields.button2} change={set('button2')} disabled={busy} options={[['none', 'None'], ...buttons]} />
          </FormRow>
          <SelectInput label="Topic" help="Up to 6 answers that are on can be Distributors. They show on the For distributors page." value={fields.topic} change={set('topic')} disabled={busy} options={[['', 'Choose a topic'], ...topics]} error={err('topic')} />
          <Tick checked={fields.suggested} change={set('suggested')} disabled={busy}>Show as a suggested question</Tick>
          {fields.suggested && <div className="answer-order"><TextInput label="Order" mode="numeric" number size="full" help="Up to 6 suggested questions show when the box opens. When all six numbers are in use, untick another suggested answer first to free its number." value={fields.order} change={set('order')} disabled={busy} error={err('suggested_order')} /></div>}
          {!fields.suggested && err('suggested_order') !== undefined && <p className="field-error" role="alert">{err('suggested_order')}</p>}
          <fieldset className="field">
            <legend>Status</legend>
            <label className="check"><input type="radio" name="answer-status" checked={fields.active} disabled={busy} onChange={() => { set('active')(true) }} /><span>On</span></label>
            <label className="check"><input type="radio" name="answer-status" checked={!fields.active} disabled={busy} onChange={() => { set('active')(false) }} /><span>Off</span></label>
          </fieldset>
          <button type="button" className="button-link answer-preview-button" aria-expanded={previewOpen} onClick={() => { setPreviewOpen(!previewOpen) }}>Preview</button>
          <div className={previewOpen ? 'answer-side answer-side-open' : 'answer-side'}><Preview fields={fields} /></div>
          <div className="actions">
          <button type="button" className="button" data-bottom-cta disabled={busy} onClick={save}>Save</button>
          <Confirm action="Cancel" confirm="Yes, discard" destructive openerClass="button-link" busy={busy} check={() => { if (!same(fields, opened)) return true; void navigate('/website-answers'); return false }} run={() => { void navigate('/website-answers') }}>
            <p>Discard what you typed?</p>
          </Confirm>
          {onHistory !== undefined && <button type="button" className="button-link actions-gap" onClick={onHistory}>History</button>}
          </div>
          </div>
        </section>
      </div>
      <div className="answer-wide-side side-panel"><Preview fields={fields} /></div>
    </div>
  )
}

const New = (): ReactElement => {
  const [search] = useSearchParams()
  const navigate = useNavigate()
  const from = search.get('from')
  const [start, setStart] = useState<string | null>(from === null ? '' : null)
  useEffect(() => {
    if (from === null) return
    let live = true
    void readUnanswered(from).then((r) => {
      if (!live) return
      if (r.result === 'gone') void navigate('/website-answers/unanswered', { replace: true, state: { said: 'That question has already been cleared.' } })
      else setStart(r.text)
    }, () => { if (live) setStart('') })
    return () => { live = false }
  }, [from, navigate])
  return (
    <Page title="Add answer" back={from === null ? { to: '/website-answers', words: 'All website answers' } : { to: '/website-answers/unanswered', words: 'Questions with no answer' }}>
      {start === null ? <Work><p className="muted">Loading…</p></Work> : <Form answer={null} fromKey={from} startText={start} />}
    </Page>
  )
}

const Existing = ({ id }: Readonly<{ id: string }>): ReactElement => {
  const answer = useAnswer(id)
  const [tab, setTab] = useState<'details' | 'history'>('details')
  return (
    <Page title="Website answer" heading={answer.data?.question ?? 'Website answer'} back={{ to: '/website-answers', words: 'All website answers' }}>
      {tab === 'history' && (
        <>
          <button type="button" className="button-link" onClick={() => { setTab('details') }}>Back to the answer</button>
          <History id={id} />
        </>
      )}
      <div hidden={tab === 'history'}>
        <Load query={answer}>{(a) => a === null ? <Work><p>There is no such answer. <Link to="/website-answers">Back to all website answers</Link></p></Work> : <Form key={a.id} answer={a} fromKey={null} startText="" onHistory={() => { setTab('history') }} />}</Load>
      </div>
    </Page>
  )
}

export const AnswerEdit = (): ReactElement => {
  const id = useParams()['id']
  if (id === undefined) return <New />
  return <Existing key={id} id={id} />
}
