import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react'
import { useAos } from '../../aos'
import photo from '../../assets/AboutUs.png'
import { usePageTitle } from '../../pageTitle'
import Footer from '../Footer/Footer'
import { cursorOf, loadPosts, type Card } from './api'
import { CantLoad, Cards, LoadingCards, LoadMore, ProductsPill } from './PostCard'

type Shown = Readonly<{ cards: readonly Card[]; more: boolean; focusFrom: number | null }>
type State = Readonly<{ kind: 'loading' }> | Readonly<{ kind: 'failed' }> | Readonly<{ kind: 'ready'; shown: Shown }>

function Empty(): ReactElement {
  return (
    <div className="blogState forPage__side">
      <p className="blogState__text">No posts yet. Come back soon.</p>
      <ProductsPill />
    </div>
  )
}

export default function BlogHome(): ReactElement {
  usePageTitle('The Charis Blog | Charis Foods')
  useAos()
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [moreFailed, setMoreFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const generation = useRef(0)

  useEffect(() => { window.scrollTo(0, 0) }, [])

  useEffect(() => {
    let live = true
    generation.current += 1
    setState({ kind: 'loading' })
    setMoreFailed(false)
    setBusy(false)
    loadPosts(null).then((page) => {
      if (live) setState({ kind: 'ready', shown: { cards: page.posts, more: page.more, focusFrom: null } })
    }, () => {
      if (live) setState({ kind: 'failed' })
    })
    return () => { live = false }
  }, [attempt])

  const shown = state.kind === 'ready' ? state.shown : null

  const loadMore = useCallback(() => {
    if (shown === null || busy) return
    const after = cursorOf(shown.cards)
    if (after === null) return
    const asked = generation.current
    setBusy(true)
    loadPosts(after).then((page) => {
      if (asked !== generation.current) return
      setMoreFailed(false)
      setState({ kind: 'ready', shown: { cards: [...shown.cards, ...page.posts], more: page.more, focusFrom: page.posts.length > 0 ? shown.cards.length : null } })
    }, () => { if (asked === generation.current) setMoreFailed(true) }).finally(() => { if (asked === generation.current) setBusy(false) })
  }, [shown, busy])

  return (
    <div className="forPage blogPage">
      <main className="forPage__inner blogMain">
        <section className="forPage__top forPage__side blogTop">
          <div className="forPage__topText">
            <span className="forPage__label">Stories, recipes and news</span>
            <h1 className="forPage__title">The Charis Blog</h1>
          </div>
          <div className="forPage__topPhoto">
            <span className="forPage__ring"><img src={photo} alt="" className="forPage__ringImage" /></span>
          </div>
        </section>

        {state.kind === 'loading' && <LoadingCards />}
        {state.kind === 'failed' && <CantLoad retry={() => { setAttempt((n) => n + 1) }} />}
        {shown !== null && shown.cards.length === 0 && <Empty />}
        {shown !== null && shown.cards.length > 0 && (
          <section className="forPage__side blogLatest blogList" aria-labelledby="latest">
            <h2 id="latest" className="blogHidden">All posts</h2>
            <Cards cards={shown.cards} focusFrom={shown.focusFrom} />
            <LoadMore more={shown.more} failed={moreFailed} busy={busy} onMore={loadMore} />
          </section>
        )}
      </main>
      <Footer />
    </div>
  )
}
