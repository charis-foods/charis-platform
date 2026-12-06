import { lagosTime } from '@charis/shared/lib/dates'
import { useEffect, useState, type ReactElement } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { AreaInput, SelectInput, TextInput, Tick } from '../ui/Inputs'
import { Load } from '../ui/Load'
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
      <p className="answer-preview-title">Preview</p>
      <p className="answer-bubble answer-bubble-visitor">{fields.question.trim() === '' ? 'Main question' : fields.question}</p>
      <p className="answer-bubble">{fields.answer.trim() === '' ? 'The answer appears here.' : fields.answer}</p>
      {shown.length > 0 && <p className="answer-pills">{shown.map((b) => <span key={b} className="answer-pill">{b}</span>)}</p>}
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

const Form = ({ answer, fromKey, startText }: Readonly<{ answer: Answer | null; fromKey: string | null; startText: string }>): ReactElement => {
  const navigate = useNavigate()
  const [id] = useState(() => answer?.id ?? crypto.randomUUID())
  const opened = answer === null ? { ...blankFields, question: startText } : fieldsOf(answer)
  const [fields, setFields] = useState<AnswerFields>(opened)
  const [version, setVersion] = useState<number | null>(answer?.version ?? null)
  const [asking, setAsking] = useState<'discard' | 'theirs' | null>(null)
  const [theirs, setTheirs] = useState<'hidden' | 'shown'>('hidden')
  const [previewOpen, setPreviewOpen] = useState(false)
  const latest = useAnswer(id)
  const action = useAction((done) => { if (done.id !== undefined) void navigate('/website-answers', { state: { said: savedWords } }) })
  const busy = action.busy
  const set = <K extends keyof AnswerFields>(key: K) => (value: AnswerFields[K]): void => { setFields((was) => ({ ...was, [key]: value })) }
  const stale = action.result?.result === 'stale' ? action.result : null
  const theirVersion = latest.data ?? null
  const save = (): void => { action.run(answerActs.save(id, fields, version, fromKey)) }
  const cancel = (): void => {
    if (same(fields, opened)) void navigate('/website-answers')
    else setAsking('discard')
  }
  const takeTheirs = (): void => {
    if (theirVersion === null) return
    setFields(fieldsOf(theirVersion))
    setVersion(theirVersion.version)
    setAsking(null)
    setTheirs('hidden')
    action.reset()
  }
  const err = (key: string): string | undefined => errorFor(action.errors, key)
  const ways = fields.other_ways.split('\n').filter((w) => w.trim() !== '').length
  return (
    <div className="columns">
      <div className="stack">
        {stale === null && action.notice}
        {stale !== null && (
          <div className="panel panel-waiting" role="alert">
            <p>{stale.by ?? 'Someone'} changed this answer at {stale.at === null || stale.at === undefined ? 'just now' : lagosTime(stale.at)}. Reload to see their change before saving yours.</p>
            <div className="actions">
              <button type="button" className="button button-secondary" onClick={() => { setTheirs('shown') }}>Show their version</button>
              <button type="button" className="button button-secondary" disabled={theirVersion === null} onClick={() => { setAsking('theirs') }}>Use their version</button>
            </div>
            {asking === 'theirs' && (
              <div className="answer-ask" role="alertdialog" aria-label="Use their version">
                <p>Replace what you typed with their version?</p>
                <div className="actions">
                  <button type="button" className="button" onClick={takeTheirs}>Yes, use their version</button>
                  <button type="button" className="button button-secondary" onClick={() => { setAsking(null) }}>No, keep mine</button>
                </div>
              </div>
            )}
            {theirs === 'shown' && theirVersion !== null && (
              <div className="answer-theirs">
                <p><strong>{theirVersion.question}</strong></p>
                <p>{theirVersion.answer}</p>
                <p className="muted">{topicWords[theirVersion.topic] ?? theirVersion.topic} · {theirVersion.active ? 'On' : 'Off'}{theirVersion.suggested_order === null ? '' : ` · Suggested ${String(theirVersion.suggested_order)}`}</p>
              </div>
            )}
          </div>
        )}
        <Work>
          <TextInput label="Main question" help={`${String(fields.question.trim().length)} / 120`} value={fields.question} change={set('question')} disabled={busy} error={err('question')} />
          <AreaInput label="Other ways people ask" help={`Up to 10, one per line. For example, on two lines: become a distributor / how to join (${String(ways)} of 10)`} value={fields.other_ways} change={set('other_ways')} disabled={busy} error={err('other_ways')} />
          <AreaInput label="Answer" help={`${String(fields.answer.trim().length)} / 600. Plain text. No prices, no phone or bank numbers (write dates with the month as a word). Use the buttons below for links.`} value={fields.answer} change={set('answer')} disabled={busy} error={err('answer')} />
          <div className="search">
            <SelectInput label="Button 1" value={fields.button1} change={set('button1')} disabled={busy} options={[['none', 'None'], ...buttons]} error={err('buttons')} />
            <SelectInput label="Button 2" value={fields.button2} change={set('button2')} disabled={busy} options={[['none', 'None'], ...buttons]} />
          </div>
          <SelectInput label="Topic" help="Up to 6 answers that are on can be Distributors. They show on the For distributors page." value={fields.topic} change={set('topic')} disabled={busy} options={[['', 'Choose a topic'], ...topics]} error={err('topic')} />
          <Tick checked={fields.suggested} change={set('suggested')} disabled={busy}>Show as a suggested question</Tick>
          {fields.suggested && <TextInput label="Order" mode="numeric" help="Up to 6 suggested questions show when the box opens. When all six numbers are in use, untick another suggested answer first to free its number." value={fields.order} change={set('order')} disabled={busy} error={err('suggested_order')} />}
          {!fields.suggested && err('suggested_order') !== undefined && <p className="field-error" role="alert">{err('suggested_order')}</p>}
          <fieldset className="field">
            <legend>Status</legend>
            <label className="check"><input type="radio" name="answer-status" checked={fields.active} disabled={busy} onChange={() => { set('active')(true) }} /><span>On</span></label>
            <label className="check"><input type="radio" name="answer-status" checked={!fields.active} disabled={busy} onChange={() => { set('active')(false) }} /><span>Off</span></label>
          </fieldset>
        </Work>
        <button type="button" className="button button-secondary answer-preview-button" aria-expanded={previewOpen} onClick={() => { setPreviewOpen(!previewOpen) }}>Preview</button>
        <div className={previewOpen ? 'answer-side answer-side-open' : 'answer-side'}><Preview fields={fields} /></div>
        <div className="actions answer-footer">
          <button type="button" className="button" disabled={busy} onClick={save}>Save</button>
          <button type="button" className="button button-secondary" disabled={busy} onClick={cancel}>Cancel</button>
        </div>
        {asking === 'discard' && (
          <div className="answer-ask" role="alertdialog" aria-label="Discard what you typed">
            <p>Discard what you typed?</p>
            <div className="actions">
              <button type="button" className="button" onClick={() => { void navigate('/website-answers') }}>Yes, discard</button>
              <button type="button" className="button button-secondary" onClick={() => { setAsking(null) }}>No, keep editing</button>
            </div>
          </div>
        )}
      </div>
      <div className="stack answer-wide-side"><Preview fields={fields} /></div>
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
    <Page title="Add answer">
      <Link to={from === null ? '/website-answers' : '/website-answers/unanswered'}>← {from === null ? 'All website answers' : 'Questions with no answer'}</Link>
      {start === null ? <Work><p className="muted">Loading…</p></Work> : <Form answer={null} fromKey={from} startText={start} />}
    </Page>
  )
}

const Existing = ({ id }: Readonly<{ id: string }>): ReactElement => {
  const answer = useAnswer(id)
  const [tab, setTab] = useState<'details' | 'history'>('details')
  return (
    <Page title="Website answer" heading={answer.data?.question ?? 'Website answer'}>
      <Link to="/website-answers">← All website answers</Link>
      <div className="tabs" role="group" aria-label="Show">
        <button type="button" className="chip" aria-pressed={tab === 'details'} onClick={() => { setTab('details') }}>Details</button>
        <button type="button" className="chip" aria-pressed={tab === 'history'} onClick={() => { setTab('history') }}>History</button>
      </div>
      {tab === 'history' && <History id={id} />}
      <div hidden={tab === 'history'}>
        <Load query={answer}>{(a) => a === null ? <Work><p>There is no such answer. <Link to="/website-answers">Back to all website answers</Link></p></Work> : <Form key={a.id} answer={a} fromKey={null} startText="" />}</Load>
      </div>
    </Page>
  )
}

export const AnswerEdit = (): ReactElement => {
  const id = useParams()['id']
  if (id === undefined) return <New />
  return <Existing key={id} id={id} />
}
