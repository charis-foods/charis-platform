import { Confirm } from '@charis/shared/components/Confirm'
import { lagosTime } from '@charis/shared/lib/dates'
import { helpLinks } from '@charis/shared/lib/help/links'
import { useEffect, useRef, useState, type ReactElement } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { z } from 'zod'
import { AreaInput, SelectInput, TextInput, Tick } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { useNotice } from '../ui/notice'
import { Page, Work } from '../ui/Page'
import { useAction } from '../ui/useAction'
import {
  audiences, audienceWords, blankFields, cutQuestion, errorFor, fieldsOf, helpActs, linkOptions, savedOffWords, savedWords, useHelpAnswer, useHelpAnswerEvents,
  type HelpAnswerEvent, type HelpAnswerRow, type HelpFields,
} from './data'
import '../websiteAnswers/answers.css'
import './help.css'

const linkLabel = (audience: string, key: string): string | undefined => (audience === 'staff' || audience === 'distributors' ? helpLinks[audience][key]?.label : undefined)

const Preview = ({ fields }: Readonly<{ fields: HelpFields }>): ReactElement => {
  const link = fields.link === '' ? undefined : linkLabel(fields.audience, fields.link)
  return (
    <section className="answer-preview" aria-label="How people see it">
      <p className="answer-preview-title">{fields.audience === 'distributors' ? 'How it looks in the portal' : 'How it looks in the admin'}</p>
      <p className="answer-preview-strip">Ask Charis</p>
      <p className="answer-bubble answer-bubble-visitor">{fields.question.trim() === '' ? 'Main question' : fields.question}</p>
      <p className="answer-bubble">{fields.answer.trim() === '' ? 'The answer appears here.' : fields.answer}</p>
      {link !== undefined && <p className="answer-pills"><span className="answer-pill"><span className="answer-pill-dot" aria-hidden>→</span>{link}</span></p>}
    </section>
  )
}

const pairSchema = z.object({ old: z.unknown(), new: z.unknown() })
const shownValue = (v: unknown): string => (v === null || v === undefined || v === '' ? '(empty)' : Array.isArray(v) ? (v.length === 0 ? '(none)' : v.map(shownValue).join(', ')) : typeof v === 'string' ? (audienceWords[v] ?? v) : typeof v === 'boolean' ? (v ? 'On' : 'Off') : JSON.stringify(v))
const fieldNames: Readonly<Record<string, string>> = {
  audience: 'Audience', question: 'Main question', other_ways: 'Other ways people ask', answer: 'Answer', link: 'Link', suggested_order: 'Suggested order', active: 'Status',
}
const changeWords = (changes: Readonly<Record<string, unknown>>): readonly string[] =>
  Object.entries(changes).filter(([field]) => fieldNames[field] !== undefined).map(([field, raw]) => {
    const pair = pairSchema.safeParse(raw)
    return pair.success ? `${fieldNames[field] ?? field}: ${shownValue(pair.data.old)} → ${shownValue(pair.data.new)}` : `${fieldNames[field] ?? field}: ${shownValue(raw)}`
  })
const eventTitle: Readonly<Record<HelpAnswerEvent['type'], string>> = { created: 'Created', edited: 'Edited', switched_on: 'Switched on', switched_off: 'Switched off' }

const History = ({ id }: Readonly<{ id: string }>): ReactElement => {
  const events = useHelpAnswerEvents(id)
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

const same = (a: HelpFields, b: HelpFields): boolean => JSON.stringify(a) === JSON.stringify(b)

type Start = Readonly<{ fields: HelpFields; fromQuestion: string | null; cut: boolean }>

const Form = ({ answer, start, onHistory }: Readonly<{ answer: HelpAnswerRow | null; start: Start; onHistory?: () => void }>): ReactElement => {
  const navigate = useNavigate()
  const [id] = useState(() => answer?.id ?? crypto.randomUUID())
  const opened = start.fields
  const [fields, setFields] = useState<HelpFields>(opened)
  const [version, setVersion] = useState<number | null>(answer?.version ?? null)
  const [previewOpen, setPreviewOpen] = useState(false)
  const latest = useHelpAnswer(id)
  const forcedOff = answer === null && start.fromQuestion !== null
  const savedOn = useRef(false)
  const action = useAction((done) => { if (done.id !== undefined) void navigate('/help-answers', { state: { said: savedOn.current ? savedWords : savedOffWords } }) })
  const busy = action.busy
  const set = <K extends keyof HelpFields>(key: K) => (value: HelpFields[K]): void => { setFields((was) => ({ ...was, [key]: value })) }
  const stale = action.result?.result === 'stale' ? action.result : null
  const { show } = useNotice()
  useEffect(() => { if (stale !== null) show(null) }, [stale, show])
  const theirVersion = latest.data ?? null
  const save = (): void => {
    savedOn.current = !forcedOff && fields.active
    action.run(helpActs.save(id, fields, version, start.fromQuestion))
  }
  const takeTheirs = (): void => {
    if (theirVersion === null) return
    setFields(fieldsOf(theirVersion))
    setVersion(theirVersion.version)
    action.reset()
  }
  const err = (key: string): string | undefined => errorFor(action.errors, key)
  const ways = fields.other_ways.split('\n').filter((w) => w.trim() !== '').length
  const questionError = err('question') ?? (start.cut && fields.question === opened.question ? 'Keep the main question to 3 to 120 characters. It was cut to fit: check it reads well.' : undefined)
  return (
    <div className="layout-form-side">
      <div className="stack">
        {start.fromQuestion !== null && <div className="panel panel-waiting" role="status">Take out anything that names this person or business before switching it on.</div>}
        {stale === null && action.notice}
        {stale !== null && (
          <div className="panel panel-waiting" role="alert">
            <p>{stale.by ?? 'Someone'} changed this answer at {stale.at === null || stale.at === undefined ? 'just now' : lagosTime(stale.at)}. Reload to see their change before saving yours.</p>
            <div className="actions">
              <Confirm action="Use their version" confirm="Yes, use their version" busy={busy} disabled={theirVersion === null} check={() => true} run={takeTheirs}>
                <p>Replace what you typed with their version?</p>
              </Confirm>
            </div>
          </div>
        )}
        <section className="work-panel" aria-label="Answer">
          <div className="form">
          <fieldset className="field">
            <legend>Audience</legend>
            {audiences.map(([key, words]) => (
              <label key={key} className="check"><input type="radio" name="help-audience" checked={fields.audience === key} disabled={busy} onChange={() => { setFields((was) => ({ ...was, audience: key, link: '' })) }} /><span>{words}</span></label>
            ))}
            {err('audience') !== undefined && <p className="field-error" role="alert">{err('audience')}</p>}
          </fieldset>
          <TextInput label="Main question" help={`${String(fields.question.trim().length)} / 120`} value={fields.question} change={set('question')} disabled={busy} error={questionError} />
          <AreaInput label="Other ways people ask" help={`Up to 10, one per line, each 2 to 80 characters (${String(ways)} of 10)`} value={fields.other_ways} change={set('other_ways')} disabled={busy} error={err('other_ways')} />
          <AreaInput label="Answer" help={`${String(fields.answer.trim().length)} / 1,000. Plain text, line breaks kept. No prices, no phone or bank numbers (write dates with the month as a word).`} value={fields.answer} change={set('answer')} disabled={busy} error={err('answer')} />
          <SelectInput label="Link" size="l" help={fields.audience === '' ? 'Choose the audience first.' : 'One page, shown as a button under the answer.'} value={fields.link} change={set('link')} disabled={busy || fields.audience === ''} options={[['', 'No link'], ...linkOptions(fields.audience)]} error={err('link')} />
          <Tick checked={fields.suggested} change={set('suggested')} disabled={busy}>Show as a suggested question</Tick>
          {fields.suggested && <div className="answer-order"><TextInput label="Order" mode="numeric" number size="full" help="1 to 6. Up to 6 suggested questions for each audience show when the box opens." value={fields.order} change={set('order')} disabled={busy} error={err('suggested_order')} /></div>}
          {!fields.suggested && err('suggested_order') !== undefined && <p className="field-error" role="alert">{err('suggested_order')}</p>}
          <fieldset className="field">
            <legend>Status</legend>
            <label className="check"><input type="radio" name="help-status" checked={fields.active} disabled={busy || forcedOff} aria-describedby={forcedOff ? 'help-status-off' : undefined} onChange={() => { set('active')(true) }} /><span>On</span></label>
            <label className="check"><input type="radio" name="help-status" checked={!fields.active} disabled={busy} onChange={() => { set('active')(false) }} /><span>Off</span></label>
            {forcedOff && <span id="help-status-off" className="field-help">Save it, then switch it on from the list.</span>}
          </fieldset>
          <button type="button" className="button-link answer-preview-button" aria-expanded={previewOpen} onClick={() => { setPreviewOpen(!previewOpen) }}>Preview</button>
          <div className={previewOpen ? 'answer-side answer-side-open' : 'answer-side'}><Preview fields={fields} /></div>
          <div className="actions">
          <button type="button" className="button" data-bottom-cta disabled={busy} onClick={save}>Save</button>
          <Confirm action="Cancel" confirm="Yes, discard" destructive openerClass="button-link" busy={busy} check={() => { if (!same(fields, opened)) return true; void navigate('/help-answers'); return false }} run={() => { void navigate('/help-answers') }}>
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

export const fromQuestionSchema = z.object({ from: z.uuid(), question: z.string(), answer: z.string(), audience: z.enum(['staff', 'distributors']) })

const New = (): ReactElement => {
  const location = useLocation()
  const [start] = useState<Start>(() => {
    const from = fromQuestionSchema.safeParse(location.state)
    if (!from.success) return { fields: blankFields, fromQuestion: null, cut: false }
    const q = cutQuestion(from.data.question)
    return { fields: { ...blankFields, audience: from.data.audience, question: q.question, answer: from.data.answer, active: false }, fromQuestion: from.data.from, cut: q.cut }
  })
  return (
    <Page title="Add answer" back={start.fromQuestion === null ? { to: '/help-answers', words: 'All Help answers' } : { to: '/help-answers/questions', words: 'Questions for the team' }}>
      <Form answer={null} start={start} />
    </Page>
  )
}

const Existing = ({ id }: Readonly<{ id: string }>): ReactElement => {
  const answer = useHelpAnswer(id)
  const [tab, setTab] = useState<'details' | 'history'>('details')
  return (
    <Page title="Help answer" heading={answer.data?.question ?? 'Help answer'} back={{ to: '/help-answers', words: 'All Help answers' }}>
      {tab === 'history' && (
        <>
          <button type="button" className="button-link" onClick={() => { setTab('details') }}>Back to the answer</button>
          <History id={id} />
        </>
      )}
      <div hidden={tab === 'history'}>
        <Load query={answer}>{(a) => a === null
          ? <Work><p>There is no such answer. <Link to="/help-answers">Back to all Help answers</Link></p></Work>
          : <Form key={a.id} answer={a} start={{ fields: fieldsOf(a), fromQuestion: null, cut: false }} onHistory={() => { setTab('history') }} />}</Load>
      </div>
    </Page>
  )
}

export const HelpAnswerEdit = (): ReactElement => {
  const id = useParams()['id']
  if (id === undefined) return <New />
  return <Existing key={id} id={id} />
}
