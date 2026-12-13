import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactElement } from 'react'
import { BsArrowRightShort, BsChatDotsFill } from 'react-icons/bs'
import { IoClose } from 'react-icons/io5'
import { Link, useLocation } from 'react-router-dom'
import { z } from 'zod'
import logo from '../../assets/CharisLogo.svg'
import { Badge } from '../../components/Badge'
import { lagosDay } from '../dates'
import type { Supabase } from '../supabase'
import { askHelp, myHelpQuestions, refusedSignIn, seenHelpReplies, type MyQuestion } from './api'
import { ask, cutText, longest, suggested, type HelpAnswer } from './match'
import { checkDot, countUnseen, currentAnswers, forgetHelp, loadAnswers, markChecked, onHelpChange, readKept, setUnseen, unseenCount, writeKept } from './store'
import './HelpBox.css'

export type HelpLink = Readonly<{ label: string; path: string }>

type Props = Readonly<{
  db: Supabase
  user: string | null | undefined
  show: boolean
  links: Readonly<Record<string, HelpLink>>
  placeholder: string
  onSignIn: () => void
}>

const saidSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('greeting') }),
  z.object({ kind: z.literal('answer'), id: z.string() }),
  z.object({ kind: z.literal('did_you_mean'), ids: z.array(z.string()), text: z.string(), qid: z.string() }),
  z.object({ kind: z.literal('none'), text: z.string(), qid: z.string() }),
  z.object({ kind: z.literal('sent'), qid: z.string() }),
  z.object({ kind: z.literal('numbers') }),
  z.object({ kind: z.literal('too_many') }),
  z.object({ kind: z.literal('cant_send'), text: z.string(), qid: z.string() }),
  z.object({ kind: z.literal('sign_in') }),
  z.object({ kind: z.literal('cant_load') }),
])
type Said = z.infer<typeof saidSchema>
const itemSchema = z.discriminatedUnion('from', [
  z.object({ id: z.number(), from: z.literal('person'), text: z.string() }),
  z.object({ id: z.number(), from: z.literal('charis'), said: saidSchema }),
])
type Item = z.infer<typeof itemSchema>

const readItems = (user: string): readonly Item[] => {
  try {
    const parsed = z.array(itemSchema).safeParse(JSON.parse(readKept(user) ?? '[]'))
    return parsed.success ? parsed.data : []
  } catch {
    return []
  }
}

const phoneQuery = '(max-width: 649px)'
const isPhone = (): boolean => typeof window !== 'undefined' && window.matchMedia(phoneQuery).matches
const tabletQuery = '(max-width: 1023px)'
const notTyped = new Set(['checkbox', 'radio', 'button', 'submit', 'reset', 'file', 'range', 'color', 'image', 'hidden'])
const typingIn = (el: Element | null): boolean => {
  if (el === null || el.closest('.helpBox__box') !== null) return false
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) return true
  return el instanceof HTMLInputElement && !notTyped.has(el.type)
}
const keyboardUp = (): boolean => {
  const view = window.visualViewport
  return view !== null && window.innerHeight - view.height > 150
}

const greeting = 'Hi, ask how to do something or what something means.'
const note = "Answers are written by the Charis team. Ask Charis is not a person. Questions you send are read by Charis staff and kept for up to 180 days after the reply. Don't type passwords or bank details."
const newReplies = (n: number): string => (n === 1 ? '1 new reply' : `${String(n)} new replies`)

const statusBadge = (q: MyQuestion): ReactElement => {
  switch (q.status) {
    case 'waiting': return <Badge words="Waiting for a reply" look="review" />
    case 'answered': return <Badge words="Answered" look="confirmed" />
    case 'closed': return <Badge words="Closed" look="awaiting" />
  }
}

type Tab = 'ask' | 'questions'
type Questions = Readonly<{ state: 'loading' }> | Readonly<{ state: 'failed' }> | Readonly<{ state: 'sign_in' }> | Readonly<{ state: 'shown'; rows: readonly MyQuestion[]; fresh: ReadonlySet<string> }>

const Box = ({ db, user, links, placeholder, onSignIn }: Omit<Props, 'user' | 'show'> & Readonly<{ user: string }>): ReactElement => {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<Tab>('ask')
  const [items, setItems] = useState<readonly Item[]>(() => readItems(user))
  const [answers, setAnswers] = useState<readonly HelpAnswer[] | null>(() => currentAnswers(user))
  const [unseen, setUnseenHere] = useState(() => unseenCount(user))
  const [loadFailed, setLoadFailed] = useState(false)
  const [loadingAnswers, setLoadingAnswers] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const [sending, setSending] = useState<string | null>(null)
  const [text, setText] = useState('')
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [lift, setLift] = useState(0)
  const [typing, setTyping] = useState(false)
  const [questions, setQuestions] = useState<Questions>({ state: 'loading' })
  const button = useRef<HTMLButtonElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const queue = useRef<Promise<void>>(Promise.resolve())
  const nextId = useRef(items.reduce((max, i) => Math.max(max, i.id), 0) + 1)

  useEffect(() => onHelpChange(() => { setAnswers(currentAnswers(user)); setUnseenHere(unseenCount(user)) }), [user])
  useEffect(() => { writeKept(user, items.length === 0 ? null : JSON.stringify(items)) }, [items, user])
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }) }, [items, waiting, open, tab])

  useEffect(() => { void checkDot(db, user) }, [db, user, pathname])
  useEffect(() => {
    const again = (): void => { if (document.visibilityState === 'visible') void checkDot(db, user) }
    window.addEventListener('focus', again)
    document.addEventListener('visibilitychange', again)
    return () => { window.removeEventListener('focus', again); document.removeEventListener('visibilitychange', again) }
  }, [db, user])

  const say = useCallback((said: Said): void => {
    const id = nextId.current
    nextId.current += 1
    setItems((was) => [...was, { id, from: 'charis', said }])
  }, [])
  const asked = (words: string): void => {
    const id = nextId.current
    nextId.current += 1
    setItems((was) => [...was, { id, from: 'person', text: words }])
  }

  const load = useCallback(async (): Promise<readonly HelpAnswer[] | 'sign_in' | null> => {
    setLoadingAnswers(true)
    try {
      const got = await loadAnswers(db, user)
      setAnswers(got)
      setLoadFailed(false)
      return got
    } catch (error) {
      if (refusedSignIn(error)) return 'sign_in'
      setLoadFailed(currentAnswers(user) === null)
      return currentAnswers(user)
    } finally {
      setLoadingAnswers(false)
    }
  }, [db, user])

  const close = useCallback((): void => {
    setOpen(false)
    button.current?.focus()
  }, [])

  const openBox = (): void => {
    setOpen(true)
    if (items.length === 0) say({ kind: 'greeting' })
    void load().then((got) => { if (got === 'sign_in') say({ kind: 'sign_in' }) })
    void checkDot(db, user)
    if (tab === 'questions') void showQuestions()
  }

  useEffect(() => { if (open && tab === 'ask') field.current?.focus() }, [open, tab])
  useEffect(() => {
    if (!open || !isPhone()) return
    const y = window.scrollY
    const was = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = was; window.scrollTo(0, y) }
  }, [open])

  useEffect(() => {
    let timer = 0
    const check = (): void => { setTyping(window.matchMedia(tabletQuery).matches && (typingIn(document.activeElement) || keyboardUp())) }
    const later = (): void => { window.clearTimeout(timer); timer = window.setTimeout(check, 0) }
    check()
    document.addEventListener('focusin', check)
    document.addEventListener('focusout', later)
    window.addEventListener('resize', check)
    window.visualViewport?.addEventListener('resize', check)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('focusin', check)
      document.removeEventListener('focusout', later)
      window.removeEventListener('resize', check)
      window.visualViewport?.removeEventListener('resize', check)
    }
  }, [])

  useEffect(() => {
    let frame = 0
    const measure = (): void => {
      frame = 0
      const b = button.current
      if (b === null) return
      const gap = isPhone() ? 16 : 28
      const size = b.getBoundingClientRect()
      const right = window.innerWidth - gap
      const left = right - size.width
      const bottom = window.innerHeight - gap
      const top = bottom - size.height
      const boxes = Array.from(document.querySelectorAll('[data-bottom-cta]'), (cta) => cta.getBoundingClientRect())
        .filter((r) => r.width > 0 && r.bottom > 0 && r.top < window.innerHeight && r.right > left && r.left < right)
      let need = 0
      for (let round = 0; round < 6; round += 1) {
        const at = need === 0 ? 0 : Math.max(need, 72)
        const hit = boxes.filter((r) => r.bottom > top - at && r.top < bottom - at)
        if (hit.length === 0) break
        need = Math.max(...hit.map((r) => bottom - r.top + 8))
      }
      setLift(need === 0 ? 0 : Math.max(need, 72))
    }
    const later = (): void => { if (frame === 0) frame = requestAnimationFrame(measure) }
    measure()
    window.addEventListener('scroll', later, { passive: true })
    window.addEventListener('resize', later)
    const watch = new MutationObserver(later)
    watch.observe(document.body, { childList: true, subtree: true })
    return () => { window.removeEventListener('scroll', later); window.removeEventListener('resize', later); watch.disconnect(); if (frame !== 0) cancelAnimationFrame(frame) }
  }, [pathname])

  const answerById = async (id: string): Promise<void> => {
    setWaiting(true)
    const got = await load()
    setWaiting(false)
    if (got === 'sign_in') { say({ kind: 'sign_in' }); return }
    if (got === null) { say({ kind: 'cant_load' }); return }
    say({ kind: 'answer', id })
  }

  const pressed = (a: HelpAnswer): void => {
    asked(a.question)
    queue.current = queue.current.then(() => answerById(a.id))
  }

  const send = (): void => {
    const typed = text.trim()
    if (typed === '') { setFieldError('Type a question first.'); return }
    if (typed.length < 3) { setFieldError('Type a little more, at least 3 letters.'); return }
    setFieldError(null)
    setText('')
    const cut = cutText(typed)
    asked(cut)
    queue.current = queue.current.then(async () => {
      setWaiting(true)
      const got = await load()
      setWaiting(false)
      if (got === 'sign_in') { say({ kind: 'sign_in' }); return }
      if (got === null) { say({ kind: 'cant_load' }); return }
      const found = ask(cut, got)
      const qid = crypto.randomUUID()
      if (found.kind === 'answer') say({ kind: 'answer', id: found.answer.id })
      else if (found.kind === 'did_you_mean') say({ kind: 'did_you_mean', ids: found.answers.map((a) => a.id), text: cut, qid })
      else say({ kind: 'none', text: cut, qid })
    })
  }

  const toTeam = (words: string, qid: string): void => {
    if (sending !== null) return
    setSending(qid)
    void load().then(async () => {
      const outcome = await askHelp(db, qid, words)
      switch (outcome) {
        case 'sent': say({ kind: 'sent', qid }); break
        case 'numbers': setText(words); say({ kind: 'numbers' }); break
        case 'too_many': setText(words); say({ kind: 'too_many' }); break
        case 'too_short': setText(words); setFieldError('Type a little more, at least 3 letters.'); break
        case 'sign_in': setText(words); say({ kind: 'sign_in' }); break
        case 'taken': setText(words); say({ kind: 'cant_send', text: words, qid: crypto.randomUUID() }); break
        case 'failed': setText(words); say({ kind: 'cant_send', text: words, qid }); break
      }
    }).finally(() => { setSending(null) })
  }

  const showQuestions = useCallback(async (): Promise<void> => {
    setQuestions({ state: 'loading' })
    try {
      const rows = await myHelpQuestions(db)
      markChecked(user)
      const fresh = rows.filter((q) => q.status === 'answered' && q.unseen && q.replied_at !== null)
      setQuestions({ state: 'shown', rows, fresh: new Set(fresh.map((q) => q.id)) })
      setUnseen(user, countUnseen(rows) - fresh.length)
      if (fresh.length > 0) {
        await seenHelpReplies(db, fresh.map((q) => ({ id: q.id, replied_at: q.replied_at ?? '' }))).catch(() => { setUnseen(user, countUnseen(rows)) })
      }
    } catch (error) {
      setQuestions({ state: refusedSignIn(error) ? 'sign_in' : 'failed' })
    }
  }, [db, user])

  const pickTab = (next: Tab): void => {
    setTab(next)
    if (next === 'questions') void showQuestions()
  }

  const follow = (): void => { setOpen(false) }

  const trap = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Escape') { event.preventDefault(); close(); return }
    if (event.key !== 'Tab' || !isPhone() || box.current === null) return
    const stops = [...box.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input')]
    const first = stops[0]
    const last = stops[stops.length - 1]
    if (first === undefined || last === undefined) return
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
  }

  const tabKeys = (event: KeyboardEvent<HTMLButtonElement>): void => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const next: Tab = tab === 'ask' ? 'questions' : 'ask'
    pickTab(next)
    document.getElementById(`help-tab-${next}`)?.focus()
  }

  const pill = (words: string, run: () => void, disabled = false): ReactElement => (
    <button type="button" className="helpBox__pill" disabled={disabled} onClick={run}><span className="helpBox__pillDot" aria-hidden="true">→</span><span>{words}</span></button>
  )

  const choices = (list: readonly HelpAnswer[]): ReactElement => (
    <div className="helpBox__choices">{list.map((a) => <button key={a.id} type="button" className="helpBox__choice" onClick={() => { pressed(a) }}><span className="helpBox__choiceDot" aria-hidden="true" />{a.question}</button>)}</div>
  )

  const suggestions = (): ReactElement | null => {
    if (answers === null && (loadingAnswers || !loadFailed)) return <div className="helpBox__bars" aria-label="Loading questions"><span /><span /><span /></div>
    const list = suggested(answers ?? [])
    if (list.length === 0) return null
    return <><p className="helpBox__popular">Common questions</p>{choices(list)}</>
  }

  const common = (): void => { say({ kind: 'greeting' }); void load() }
  const sentQids = new Set(items.flatMap((i) => (i.from === 'charis' && i.said.kind === 'sent' ? [i.said.qid] : [])))
  const teamButton = (words: string, qid: string): ReactElement | null => (sentQids.has(qid) ? null : pill(sending === qid ? 'Sending…' : 'Send to the Charis team', () => { toTeam(words, qid) }, sending !== null))
  const seeQuestions = (): ReactElement => pill('See your questions', () => { pickTab('questions') })

  const answerView = (id: string): ReactElement => {
    if (answers === null) return <p className="helpBox__wait">Loading answers…</p>
    const a = answers.find((x) => x.id === id)
    if (a === undefined) return <><p className="helpBox__bubble">That answer isn't available any more.</p><div className="helpBox__pills">{pill('See common questions', common)}</div></>
    const link = a.link === null ? undefined : links[a.link]
    return (
      <>
        <p className="helpBox__bubble">{a.answer}</p>
        {link !== undefined && <div className="helpBox__pills"><Link className="helpBox__pill" to={link.path} onClick={follow}><span className="helpBox__pillDot" aria-hidden="true">→</span><span>{link.label}</span></Link></div>}
      </>
    )
  }

  const saidView = (s: Said, latestGreeting: boolean): ReactElement => {
    switch (s.kind) {
      case 'greeting': return <><p className="helpBox__bubble">{greeting}</p>{latestGreeting && suggestions()}</>
      case 'answer': return answerView(s.id)
      case 'did_you_mean': {
        const list = (answers ?? []).filter((a) => s.ids.includes(a.id))
        return <><p className="helpBox__bubble">Did you mean:</p>{list.length > 0 && choices(list)}<div className="helpBox__pills">{teamButton(s.text, s.qid)}</div></>
      }
      case 'none': return <><p className="helpBox__bubble">Nobody has written an answer for that yet.</p><div className="helpBox__pills">{teamButton(s.text, s.qid)}{pill('See common questions', common)}</div></>
      case 'sent': return <><p className="helpBox__bubble">Sent. The Charis team will reply here.</p><div className="helpBox__pills">{seeQuestions()}</div></>
      case 'numbers': return <p className="helpBox__bubble">Take out numbers and email addresses, then send it again. Don't send bank details here.</p>
      case 'too_many': return <><p className="helpBox__bubble">You have 5 questions waiting. The team will reply soon.</p><div className="helpBox__pills">{seeQuestions()}</div></>
      case 'cant_send': return <><p className="helpBox__bubble">Couldn't send your question. Try again.</p><div className="helpBox__pills">{sentQids.has(s.qid) ? null : pill(sending === s.qid ? 'Sending…' : 'Try again', () => { toTeam(s.text, s.qid) }, sending !== null)}</div></>
      case 'sign_in': return <><p className="helpBox__bubble">Sign in again to use Ask Charis.</p><div className="helpBox__pills">{pill('Sign in', onSignIn)}</div></>
      case 'cant_load': return <><p className="helpBox__bubble">Help isn't available right now.</p><div className="helpBox__pills">{pill('Try again', () => { void load().then((got) => { if (got === 'sign_in') say({ kind: 'sign_in' }); else if (got !== null) common(); else say({ kind: 'cant_load' }) }) })}</div></>
    }
  }

  const lastGreeting = items.reduce((at, i) => (i.from === 'charis' && i.said.kind === 'greeting' ? i.id : at), -1)
  const cantLoadShown = items.some((i) => i.from === 'charis' && i.said.kind === 'cant_load')

  const questionsView = (): ReactElement => {
    switch (questions.state) {
      case 'loading': return <p className="helpBox__wait" role="status">Loading…</p>
      case 'sign_in': return <><p className="helpBox__bubble">Sign in again to use Ask Charis.</p><div className="helpBox__pills">{pill('Sign in', onSignIn)}</div></>
      case 'failed': return <><p className="helpBox__bubble">Help isn't available right now.</p><div className="helpBox__pills">{pill('Try again', () => { void showQuestions() })}</div></>
      case 'shown': return questions.rows.length === 0 ? <p className="helpBox__empty">You haven't sent any questions.</p> : (
        <ul className="helpBox__questions">
          {questions.rows.map((q) => (
            <li key={q.id} className={questions.fresh.has(q.id) ? 'helpBox__question helpBox__question--new' : 'helpBox__question'}>
              <p className="helpBox__questionText">{q.text}</p>
              <p className="helpBox__small">Asked {lagosDay(q.created_at)}</p>
              <span>{statusBadge(q)}</span>
              {questions.fresh.has(q.id) && <span className="helpBox__hidden">New reply</span>}
              {q.status === 'answered' && q.reply !== null && (
                <>
                  <p className="helpBox__bubble">{q.reply}</p>
                  <p className="helpBox__small">{q.replied_by ?? 'Charis team'}{q.replied_at === null ? '' : `, ${lagosDay(q.replied_at)}`}</p>
                </>
              )}
            </li>
          ))}
        </ul>
      )
    }
  }

  const label = open ? 'Close Ask Charis' : unseen > 0 ? `Ask Charis, ${newReplies(unseen)}` : 'Ask Charis, open questions'

  return (
    <>
      <button
        ref={button}
        type="button"
        className={typing && !open ? 'helpBox__button helpBox__button--away' : 'helpBox__button'}
        style={{ transform: lift === 0 ? undefined : `translateY(-${String(lift)}px)` }}
        onKeyDown={(event) => { if (event.key === 'Escape' && open) { event.preventDefault(); close() } }}
        aria-label={label}
        aria-expanded={open}
        onClick={() => { if (open) close(); else openBox() }}
      >
        <span className="helpBox__buttonDot" aria-hidden="true">{open ? <IoClose /> : <BsChatDotsFill />}{!open && unseen > 0 && <span className="helpBox__newDot" />}</span>
        <span className="helpBox__buttonText">{open ? 'Close' : 'Ask Charis'}</span>
      </button>
      {open && (
        <div
          ref={box}
          className="helpBox__box"
          style={lift === 0 || isPhone() ? undefined : { bottom: `${String(104 + lift)}px` }}
          role={isPhone() ? 'dialog' : 'complementary'}
          aria-modal={isPhone() ? true : undefined}
          aria-label="Ask Charis"
          onKeyDown={trap}
        >
          <div className="helpBox__head">
            <span className="helpBox__mark" aria-hidden="true"><img src={logo} alt="" className="helpBox__logo" /></span>
            <h2 className="helpBox__title">Ask Charis</h2>
            <button type="button" className="helpBox__close" aria-label="Close Ask Charis" onClick={close}><IoClose aria-hidden="true" /></button>
          </div>
          <div className="helpBox__tabs" role="tablist" aria-label="Ask Charis">
            <button id="help-tab-ask" type="button" role="tab" className="helpBox__tab" aria-selected={tab === 'ask'} aria-controls="help-panel-ask" tabIndex={tab === 'ask' ? 0 : -1} onKeyDown={tabKeys} onClick={() => { pickTab('ask') }}>Ask</button>
            <button id="help-tab-questions" type="button" role="tab" className="helpBox__tab" aria-selected={tab === 'questions'} aria-controls="help-panel-questions" tabIndex={tab === 'questions' ? 0 : -1} onKeyDown={tabKeys} onClick={() => { pickTab('questions') }}>
              Your questions{unseen > 0 && <><span className="helpBox__tabDot" aria-hidden="true" /><span className="helpBox__hidden"> ({newReplies(unseen)})</span></>}
            </button>
          </div>
          {tab === 'ask' ? (
            <div id="help-panel-ask" role="tabpanel" aria-labelledby="help-tab-ask" className="helpBox__panel">
              <div ref={log} className="helpBox__log" role="log" aria-live="polite">
                {items.map((i) => i.from === 'person'
                  ? <p key={i.id} className="helpBox__bubble helpBox__bubble--person">{i.text}</p>
                  : <div key={i.id} className="helpBox__said">{saidView(i.said, i.id === lastGreeting)}</div>)}
                {waiting && answers === null && <p className="helpBox__wait">Loading answers…</p>}
                {loadFailed && answers === null && !cantLoadShown && saidView({ kind: 'cant_load' }, false)}
              </div>
              <form className="helpBox__form" onSubmit={(event) => { event.preventDefault(); send() }}>
                <label className="helpBox__label" htmlFor="help-text">Type your question</label>
                <div className="helpBox__row">
                  <input id="help-text" ref={field} className="helpBox__input" type="text" autoComplete="off" maxLength={longest} placeholder={placeholder} value={text}
                    aria-invalid={fieldError === null ? undefined : true} aria-describedby={fieldError === null ? undefined : 'help-text-error'} onChange={(event) => { setText(event.target.value); setFieldError(null) }} />
                  <button type="submit" className="helpBox__send" aria-label="Send"><BsArrowRightShort aria-hidden="true" /></button>
                </div>
                {fieldError !== null && <p id="help-text-error" className="helpBox__error" role="alert">{fieldError}</p>}
                <p className="helpBox__note">{note}</p>
              </form>
            </div>
          ) : (
            <div id="help-panel-questions" role="tabpanel" aria-labelledby="help-tab-questions" className="helpBox__panel">
              <div className="helpBox__log" aria-live="polite">{questionsView()}</div>
            </div>
          )}
        </div>
      )}
    </>
  )
}

export const HelpBox = ({ user, show, ...rest }: Props): ReactElement | null => {
  useEffect(() => { if (user !== undefined) forgetHelp(user) }, [user])
  if (!show || typeof user !== 'string') return null
  return <Box key={user} user={user} {...rest} />
}
