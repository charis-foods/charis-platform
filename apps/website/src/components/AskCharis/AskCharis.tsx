import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactElement } from 'react'
import { BsArrowRightShort, BsChatDotsFill } from 'react-icons/bs'
import { IoClose } from 'react-icons/io5'
import { Link, useLocation } from 'react-router-dom'
import { z } from 'zod'
import logo from '../../assets/CharisLogo.svg'
import { answerSchema, currentAnswers, loadWebsiteAnswers, onAnswers, recordUnanswered, searchOutlets, shopSchema } from './api'
import { Buttons, PillLink, products } from './buttons'
import { ask, order, type Answer, type Reply } from './match'
import './AskCharis.css'

const replySchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('answer'), answer: answerSchema }),
  z.object({ kind: z.literal('price') }),
  z.object({ kind: z.literal('shops'), text: z.string(), shops: z.array(shopSchema), q: z.string() }),
  z.object({ kind: z.literal('no_shops'), text: z.string() }),
  z.object({ kind: z.literal('choose'), text: z.string(), q: z.string() }),
  z.object({ kind: z.literal('shops_failed'), q: z.string() }),
  z.object({ kind: z.literal('did_you_mean'), answers: z.array(answerSchema) }),
  z.object({ kind: z.literal('none') }),
])
const saidSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('greeting') }),
  z.object({ kind: z.literal('reply'), reply: replySchema }),
  z.object({ kind: z.literal('cant_load') }),
  z.object({ kind: z.literal('gone') }),
])
const itemSchema = z.discriminatedUnion('from', [
  z.object({ id: z.number(), from: z.literal('visitor'), text: z.string() }),
  z.object({ id: z.number(), from: z.literal('charis'), said: saidSchema }),
])
type Said =
  | Readonly<{ kind: 'greeting' }>
  | Readonly<{ kind: 'reply'; reply: Reply }>
  | Readonly<{ kind: 'cant_load' }>
  | Readonly<{ kind: 'gone' }>
type Item = Readonly<{ id: number; from: 'visitor'; text: string }> | Readonly<{ id: number; from: 'charis'; said: Said }>

const storeKey = 'askCharis.conversation'

const readItems = (): readonly Item[] => {
  try {
    const parsed = z.array(itemSchema).safeParse(JSON.parse(sessionStorage.getItem(storeKey) ?? '[]'))
    return parsed.success ? parsed.data : []
  } catch {
    return []
  }
}

const writeItems = (items: readonly Item[]): void => {
  try {
    if (items.length === 0) sessionStorage.removeItem(storeKey)
    else sessionStorage.setItem(storeKey, JSON.stringify(items))
  } catch { return }
}

const phoneQuery = '(max-width: 649px)'
const isPhone = (): boolean => typeof window !== 'undefined' && window.matchMedia(phoneQuery).matches

const priceWords = "Prices are shown to approved distributors in their account. Register as a distributor, or sign in once you're approved, to see them. Supermarkets: tell us about your store and we'll share our supermarket prices with you."

const suggestedOf = (answers: readonly Answer[]): readonly Answer[] => answers.filter((a) => a.suggested_order !== null).toSorted(order).slice(0, 6)

export const AskCharis = (): ReactElement => {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<readonly Item[]>(readItems)
  const [answers, setAnswers] = useState<readonly Answer[] | null>(currentAnswers)
  const [loadFailed, setLoadFailed] = useState(false)
  const [loadingAnswers, setLoadingAnswers] = useState(false)
  const [waiting, setWaiting] = useState<'answers' | 'shops' | null>(null)
  const [text, setText] = useState('')
  const [empty, setEmpty] = useState(false)
  const [lift, setLift] = useState(0)
  const button = useRef<HTMLButtonElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const queue = useRef<Promise<void>>(Promise.resolve())
  const nextId = useRef(items.reduce((max, i) => Math.max(max, i.id), 0) + 1)

  useEffect(() => onAnswers(() => { setAnswers(currentAnswers()) }), [])
  useEffect(() => { writeItems(items) }, [items])
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }) }, [items, waiting, open])

  const take = (): number => {
    const id = nextId.current
    nextId.current += 1
    return id
  }
  const say = useCallback((said: Said): void => {
    const id = nextId.current
    nextId.current += 1
    setItems((was) => [...was, { id, from: 'charis', said }])
  }, [])
  const asked = (words: string): void => {
    const id = take()
    setItems((was) => [...was, { id, from: 'visitor', text: words }])
  }

  const load = useCallback(async (): Promise<readonly Answer[] | null> => {
    setLoadingAnswers(true)
    try {
      const got = await loadWebsiteAnswers()
      setAnswers(got)
      setLoadFailed(false)
      return got
    } catch {
      setLoadFailed(currentAnswers() === null)
      return currentAnswers()
    } finally {
      setLoadingAnswers(false)
    }
  }, [])

  const close = useCallback((): void => {
    setOpen(false)
    button.current?.focus()
  }, [])

  const openBox = (): void => {
    setOpen(true)
    if (items.length === 0) say({ kind: 'greeting' })
    void load()
  }

  useEffect(() => {
    if (!open) return
    field.current?.focus()
    if (!isPhone()) return
    const y = window.scrollY
    const was = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = was; window.scrollTo(0, y) }
  }, [open])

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
    setWaiting('answers')
    const got = await load()
    setWaiting(null)
    if (got === null) { say({ kind: 'cant_load' }); return }
    const found = got.find((a) => a.id === id)
    say(found === undefined ? { kind: 'gone' } : { kind: 'reply', reply: { kind: 'answer', answer: found } })
  }

  const pressed = (a: Answer): void => {
    asked(a.question)
    queue.current = queue.current.then(() => answerById(a.id))
  }

  const send = (): void => {
    const typed = text.trim()
    if (typed === '') { setEmpty(true); return }
    setEmpty(false)
    setText('')
    const cut = typed.slice(0, 200)
    asked(cut)
    queue.current = queue.current.then(async () => {
      setWaiting('answers')
      const got = await load()
      if (got === null) { setWaiting(null); say({ kind: 'cant_load' }); return }
      setWaiting('shops')
      const outcome = await ask(cut, got, searchOutlets)
      setWaiting(null)
      if (outcome.recorded) recordUnanswered(cut)
      say({ kind: 'reply', reply: outcome.reply })
    })
  }

  const follow = (): void => { if (isPhone()) setOpen(false) }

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

  const suggestions = (): ReactElement | null => {
    if (answers === null && (loadingAnswers || !loadFailed)) return <div className="askCharis__bars" aria-label="Loading questions"><span /><span /><span /></div>
    const list = suggestedOf(answers ?? [])
    if (list.length === 0) return null
    return (
      <>
        <p className="askCharis__popular">Popular questions</p>
        <div className="askCharis__choices">{list.map((a) => <button key={a.id} type="button" className="askCharis__choice" onClick={() => { pressed(a) }}><span className="askCharis__choiceDot" aria-hidden="true" />{a.question}</button>)}</div>
      </>
    )
  }

  const common = (): void => { say({ kind: 'greeting' }); void load() }

  const replyView = (r: Reply): ReactElement => {
    switch (r.kind) {
      case 'answer': return (
        <>
          <p className="askCharis__bubble">{r.answer.answer}</p>
          {r.answer.show_products && <div className="askCharis__choices">{products.map((p) => <Link key={p.to} className="askCharis__choice" to={p.to} onClick={follow}><span className="askCharis__choiceDot" aria-hidden="true" />{p.label}</Link>)}</div>}
          <Buttons keys={r.answer.buttons} path={pathname} onFollow={follow} />
        </>
      )
      case 'price': return <><p className="askCharis__bubble">{priceWords}</p><Buttons keys={['become_distributor', 'distributor_sign_in', 'contact_supermarket']} path={pathname} onFollow={follow} /></>
      case 'shops': return (
        <>
          <div className="askCharis__bubble">
            <p>{r.text}</p>
            <ul className="askCharis__shops">{r.shops.map((s) => <li key={`${s.name}-${s.area ?? ''}-${s.town}`}><strong>{[s.name, s.branch_label].filter((x) => x !== null && x !== undefined && x !== '').join(', ')}</strong><span>{[s.area, `${s.town}, ${s.state}`].filter((x) => x !== null && x !== undefined && x !== '').join(', ')}</span></li>)}</ul>
          </div>
          <div className="askCharis__pills"><PillLink href={`/where?q=${encodeURIComponent(r.q)}`} onFollow={follow}>See all shops</PillLink></div>
        </>
      )
      case 'no_shops': return <><p className="askCharis__bubble">{r.text}</p><Buttons keys={['contact', 'become_distributor']} path={pathname} onFollow={follow} /></>
      case 'choose': return <><p className="askCharis__bubble">{r.text}</p><div className="askCharis__pills"><PillLink href={`/where?q=${encodeURIComponent(r.q)}`} onFollow={follow}>See all shops</PillLink></div></>
      case 'shops_failed': return <><p className="askCharis__bubble">Couldn't look up shops right now.</p><div className="askCharis__pills"><PillLink href={`/where?q=${encodeURIComponent(r.q)}`} onFollow={follow}>See all shops</PillLink></div></>
      case 'did_you_mean': return (
        <>
          <p className="askCharis__bubble">Did you mean:</p>
          <div className="askCharis__choices">{r.answers.map((a) => <button key={a.id} type="button" className="askCharis__choice" onClick={() => { pressed(a) }}><span className="askCharis__choiceDot" aria-hidden="true" />{a.question}</button>)}</div>
          <Buttons keys={['contact']} path={pathname} onFollow={follow} />
        </>
      )
      case 'none': return (
        <>
          <p className="askCharis__bubble">Sorry, I don't have an answer for that yet.</p>
          <div className="askCharis__pills">
            {pathname !== '/contact' && <PillLink href="/contact" onFollow={follow}>Contact us</PillLink>}
            <button type="button" className="askCharis__pill" onClick={common}><span className="askCharis__pillDot" aria-hidden="true">→</span><span>See common questions</span></button>
          </div>
        </>
      )
    }
  }

  const saidView = (s: Said): ReactElement => {
    switch (s.kind) {
      case 'greeting': return <><p className="askCharis__bubble">Hi, I'm Ask Charis. I can answer common questions about Charis Foods.</p>{suggestions()}</>
      case 'reply': return replyView(s.reply)
      case 'gone': return (
        <>
          <p className="askCharis__bubble">That answer isn't available any more.</p>
          <div className="askCharis__pills"><button type="button" className="askCharis__pill" onClick={common}><span className="askCharis__pillDot" aria-hidden="true">→</span><span>See common questions</span></button></div>
        </>
      )
      case 'cant_load': return (
        <>
          <p className="askCharis__bubble">Ask Charis isn't available right now.</p>
          <div className="askCharis__pills">
            <button type="button" className="askCharis__pill" onClick={() => { void load().then((got) => { if (got !== null) common(); else say({ kind: 'cant_load' }) }) }}><span className="askCharis__pillDot" aria-hidden="true">→</span><span>Try again</span></button>
            {pathname !== '/contact' && <PillLink href="/contact" onFollow={follow}>Contact us</PillLink>}
          </div>
        </>
      )
    }
  }

  const lastGreeting = items.reduce((at, i) => (i.from === 'charis' && i.said.kind === 'greeting' ? i.id : at), -1)

  return (
    <>
      <button
        ref={button}
        type="button"
        className="askCharis__button"
        style={{ transform: lift === 0 ? undefined : `translateY(-${String(lift)}px)` }}
        onKeyDown={(event) => { if (event.key === 'Escape' && open) { event.preventDefault(); close() } }}
        aria-label={open ? 'Close Ask Charis' : 'Ask Charis, open questions'}
        aria-expanded={open}
        onClick={() => { if (open) close(); else openBox() }}
      >
        <span className="askCharis__buttonDot" aria-hidden="true">{open ? <IoClose /> : <BsChatDotsFill />}</span>
        <span className="askCharis__buttonText">{open ? 'Close' : 'Ask Charis'}</span>
      </button>
      {open && (
        <div
          ref={box}
          className="askCharis__box"
          style={lift === 0 || isPhone() ? undefined : { bottom: `${String(104 + lift)}px` }}
          role={isPhone() ? 'dialog' : 'complementary'}
          aria-modal={isPhone() ? true : undefined}
          aria-label="Ask Charis"
          onKeyDown={trap}
        >
          <div className="askCharis__head">
            <span className="askCharis__mark" aria-hidden="true"><img src={logo} alt="" className="askCharis__logo" /></span>
            <h2 className="askCharis__title">Ask Charis</h2>
            <button type="button" className="askCharis__close" aria-label="Close Ask Charis" onClick={close}><IoClose aria-hidden="true" /></button>
          </div>
          <div ref={log} className="askCharis__log" role="log" aria-live="polite">
            {items.map((i) => i.from === 'visitor'
              ? <p key={i.id} className="askCharis__bubble askCharis__bubble--visitor">{i.text}</p>
              : <div key={i.id} className="askCharis__said">{i.said.kind === 'greeting' && i.id !== lastGreeting ? <p className="askCharis__bubble">Hi, I'm Ask Charis. I can answer common questions about Charis Foods.</p> : saidView(i.said)}</div>)}
            {waiting === 'answers' && answers === null && <p className="askCharis__wait">Loading answers…</p>}
            {waiting === 'shops' && <p className="askCharis__wait">Looking for shops…</p>}
            {loadFailed && answers === null && items.every((i) => i.from !== 'charis' || i.said.kind !== 'cant_load') && saidView({ kind: 'cant_load' })}
          </div>
          <form className="askCharis__form" onSubmit={(event) => { event.preventDefault(); send() }}>
            <label className="askCharis__label" htmlFor="ask-charis-text">Type your question</label>
            <div className="askCharis__row">
              <input id="ask-charis-text" ref={field} className="askCharis__input" type="text" autoComplete="off" placeholder="e.g. How do I become a distributor?" value={text}
                aria-invalid={empty ? true : undefined} aria-describedby={empty ? 'ask-charis-empty' : undefined} onChange={(event) => { setText(event.target.value); setEmpty(false) }} />
              <button type="submit" className="askCharis__send" aria-label="Send"><BsArrowRightShort aria-hidden="true" /></button>
            </div>
            {empty && <p id="ask-charis-empty" className="askCharis__empty" role="alert">Type a question first.</p>}
            <p className="askCharis__note">Answers come from Charis. Ask Charis is not a person. Questions we can't answer clearly are kept for about 90 days to improve our answers. Don't include personal details.</p>
          </form>
        </div>
      )}
    </>
  )
}

