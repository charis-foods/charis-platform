import { useEffect, useRef, useState, type ReactElement } from 'react'
import { BsChevronDown } from 'react-icons/bs'
import { useLocation } from 'react-router-dom'
import { currentAnswers, loadWebsiteAnswers, onAnswers } from './api'
import { Buttons } from './buttons'
import { order, type Answer } from './match'

export const Questions = (): ReactElement | null => {
  const { pathname } = useLocation()
  const [answers, setAnswers] = useState<readonly Answer[] | null>(currentAnswers)
  const [failed, setFailed] = useState(false)
  const [shown, setShown] = useState<string | null>(null)
  const section = useRef<HTMLElement>(null)

  useEffect(() => onAnswers(() => { setAnswers(currentAnswers()) }), [])
  useEffect(() => {
    let live = true
    void loadWebsiteAnswers().then((got) => { if (live) setAnswers(got) }, () => { if (live) setFailed(true) })
    return () => { live = false }
  }, [])
  useEffect(() => {
    const el = section.current
    if (el === null || typeof IntersectionObserver === 'undefined') return
    const watch = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) void loadWebsiteAnswers().then(setAnswers, () => undefined)
    })
    watch.observe(el)
    return () => { watch.disconnect() }
  }, [answers])

  if (failed && answers === null) return null
  const list = (answers ?? []).filter((a) => a.topic === 'distributors').toSorted(order).slice(0, 6)
  if (list.length === 0) return null
  return (
    <section ref={section} className="forPage__section forPage__side" aria-labelledby="questions">
      <h2 id="questions" className="forPage__heading">Questions</h2>
      <div className="forPage__questionsBox">
        {list.map((a) => {
          const open = shown === a.id
          return (
            <div key={a.id} className="forPage__question">
              <button type="button" className="forPage__questionButton" aria-expanded={open} aria-controls={`answer-${a.id}`} onClick={() => { setShown(open ? null : a.id) }}>
                {a.question}
                <BsChevronDown aria-hidden="true" style={{ transform: open ? 'rotate(180deg)' : undefined }} />
              </button>
              <div id={`answer-${a.id}`} className="forPage__questionAnswer" hidden={!open}>
                <p>{a.answer}</p>
                <Buttons keys={a.buttons} path={pathname} />
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
