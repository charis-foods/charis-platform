import { Badge } from '@charis/shared/components/Badge'
import { Confirm } from '@charis/shared/components/Confirm'
import { lagosTime } from '@charis/shared/lib/dates'
import { useEffect, useId, useState, type ReactElement } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AreaInput, Tick } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { useNotice } from '../ui/notice'
import { Page } from '../ui/Page'
import { useAction } from '../ui/useAction'
import { HelpTabs, intro } from './HelpAnswers'
import { errorFor, firstName, helpActs, useTeamQuestions, type TeamQuestion } from './data'
import '../websiteAnswers/answers.css'
import './help.css'

const rank: Readonly<Record<TeamQuestion['status'], number>> = { waiting: 0, answered: 1, closed: 2 }

const sorted = (rows: readonly TeamQuestion[]): readonly TeamQuestion[] =>
  rows.toSorted((a, b) => rank[a.status] - rank[b.status] || (a.status === 'waiting' ? a.created_at.localeCompare(b.created_at) : (b.replied_at ?? b.created_at).localeCompare(a.replied_at ?? a.created_at)))

const badge = (q: TeamQuestion): ReactElement => {
  switch (q.status) {
    case 'waiting': return <Badge words="Waiting for a reply" look="review" />
    case 'answered': return <Badge words="Answered" look="confirmed" />
    case 'closed': return <Badge words="Closed" look="awaiting" />
  }
}

const askerName = (q: TeamQuestion): string => (q.asker_name ?? (q.asker_kind === 'distributor' ? 'A distributor' : 'A staff member'))

const Asker = ({ q }: Readonly<{ q: TeamQuestion }>): ReactElement => {
  if (q.asker_kind === 'admin') return <span>{q.asker_name ?? 'A staff member'} · Admin</span>
  const name = `${q.asker_name ?? 'A distributor'}${q.dealer_ref === null || q.dealer_ref === undefined ? '' : ` (${q.dealer_ref})`}`
  return <span>{q.distributor_id === null || q.distributor_id === undefined ? name : <Link to={`/distributors/${q.distributor_id}`}>{name}</Link>} · Portal</span>
}

const Card = ({ q }: Readonly<{ q: TeamQuestion }>): ReactElement => {
  const navigate = useNavigate()
  const id = useId()
  const [editing, setEditing] = useState(false)
  const [reply, setReply] = useState('')
  const [save, setSave] = useState(false)
  const [blank, setBlank] = useState(false)
  const action = useAction(() => {
    setEditing(false)
    setReply('')
    setSave(false)
    if (save) void navigate('/help-answers/new', { state: { from: q.id, question: q.text, answer: reply.trim(), audience: q.asker_kind === 'distributor' ? 'distributors' : 'staff' } })
  })
  const busy = action.busy
  const lost = action.result?.result === 'stale' && q.status === 'answered'
  const { show } = useNotice()
  useEffect(() => { if (lost) show(null) }, [lost, show])
  const send = (): void => {
    if (reply.trim() === '') { setBlank(true); return }
    setBlank(false)
    action.run(helpActs.reply(q.id, reply, q.version))
  }
  const replyError = blank ? 'Write a reply.' : errorFor(action.errors, 'reply') ?? errorFor(action.errors, 'status') ?? errorFor(action.errors, 'id')
  const who = q.asker_kind === 'distributor' ? q.asker_name ?? 'them' : firstName(q.asker_name ?? 'them')
  return (
    <li className="help-card" aria-labelledby={`${id}-q`}>
      <p id={`${id}-q`} className="help-card-question">{q.text}</p>
      <p className="muted help-card-meta"><Asker q={q} /> · {lagosTime(q.created_at)}</p>
      <span>{badge(q)}</span>
      {action.notice}
      {q.status === 'answered' && q.reply !== null && (
        <>
          <p className="answer-bubble">{q.reply}</p>
          <p className="muted help-card-meta">{q.replied_by ?? 'Charis team'}{q.replied_at === null ? '' : `, ${lagosTime(q.replied_at)}`}</p>
          {!editing && !lost && <div className="actions"><button type="button" className="button-link" onClick={() => { setReply(q.reply ?? ''); setEditing(true) }}>Change reply</button></div>}
        </>
      )}
      {q.status === 'closed' && <p className="muted">Closed without a reply{q.replied_at === null ? '' : `, ${lagosTime(q.replied_at)}`}</p>}
      {(editing || lost || q.status !== 'answered') && (
        <div className="help-card-reply">
          {lost && <div className="panel panel-waiting" role="alert">Someone else replied first. Your text is kept here; check their reply before you send.</div>}
          <AreaInput label={`Reply to ${who}`} help={`They see this in Ask Charis. Distributors also get an email saying you replied. ${String(reply.trim().length)} / 1,000`} value={reply} change={(v) => { setReply(v); setBlank(false) }} disabled={busy} error={replyError} />
          <Tick checked={save} change={setSave} disabled={busy}>Also save as a Help answer</Tick>
          <div className="actions help-card-actions">
            <button type="button" data-bottom-cta className="button" disabled={busy} onClick={send}>Send reply</button>
            {q.status === 'waiting' && (
              <Confirm action="Close without a reply" confirm="Yes, close it" openerClass="button-link" busy={busy} check={() => true} run={() => { action.run(helpActs.close(q.id, q.version)) }}>
                <p>Close this question without a reply? They will see it as closed.</p>
              </Confirm>
            )}
            {q.status === 'answered' && <button type="button" className="button-link" disabled={busy} onClick={() => { setEditing(false); setReply(''); action.reset() }}>Keep the reply as it is</button>}
          </div>
        </div>
      )}
      <span className="visually-hidden">Asked by {askerName(q)}</span>
    </li>
  )
}

export const HelpQuestions = (): ReactElement => {
  const list = useTeamQuestions()
  return (
    <Page title="Help answers">
      <p className="lead">{intro}</p>
      <HelpTabs />
      <p className="lead">Questions people sent from Ask Charis when no answer matched. Waiting first, oldest first. Answered and closed questions are deleted 180 days after the reply.</p>
      <Load query={list}>
        {(found) => found.rows.length === 0
          ? <section className="work-panel panel-fit panel-m"><p className="muted">No questions yet.</p></section>
          : <section className="work-panel panel-fit panel-m" aria-label="Questions for the team"><ul className="plain-list help-cards">{sorted(found.rows).map((q) => <Card key={q.id} q={q} />)}</ul></section>}
      </Load>
    </Page>
  )
}
