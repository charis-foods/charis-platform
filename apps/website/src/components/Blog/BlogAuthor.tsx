import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react'
import { useParams } from 'react-router-dom'
import { useAos } from '../../aos'
import { usePageTitle } from '../../pageTitle'
import NotFoundPage from '../../screens/NotFoundPage'
import Footer from '../Footer/Footer'
import { cursorOf, loadAuthor, pictureUrl, type Author } from './api'
import { CantLoad, Cards, firstName, LoadingCards, LoadMore } from './PostCard'

type Shown = Readonly<{ author: Author; focusFrom: number | null }>
type State = Readonly<{ kind: 'loading' }> | Readonly<{ kind: 'failed' }> | Readonly<{ kind: 'missing' }> | Readonly<{ kind: 'ready'; shown: Shown }>

export default function BlogAuthor(): ReactElement {
  const { slug = '' } = useParams()
  useAos()
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [moreFailed, setMoreFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const generation = useRef(0)
  usePageTitle(state.kind === 'ready' ? `${state.shown.author.name} | Charis Foods` : state.kind === 'missing' ? 'Page not found | Charis Foods' : 'The Charis Blog | Charis Foods')

  useEffect(() => { window.scrollTo(0, 0) }, [slug])

  useEffect(() => {
    let live = true
    generation.current += 1
    setState({ kind: 'loading' })
    setMoreFailed(false)
    setBusy(false)
    loadAuthor(slug, null).then((author) => {
      if (live) setState(author === null ? { kind: 'missing' } : { kind: 'ready', shown: { author, focusFrom: null } })
    }, () => {
      if (live) setState({ kind: 'failed' })
    })
    return () => { live = false }
  }, [slug, attempt])

  const shown = state.kind === 'ready' ? state.shown : null

  const loadMore = useCallback(() => {
    if (shown === null || busy) return
    const after = cursorOf(shown.author.posts)
    if (after === null) return
    const asked = generation.current
    setBusy(true)
    loadAuthor(slug, after).then((page) => {
      if (asked !== generation.current) return
      if (page === null) throw new Error('gone')
      setMoreFailed(false)
      setState({ kind: 'ready', shown: { author: { ...shown.author, posts: [...shown.author.posts, ...page.posts], more: page.more }, focusFrom: shown.author.posts.length } })
    }).catch(() => { if (asked === generation.current) setMoreFailed(true) }).finally(() => { if (asked === generation.current) setBusy(false) })
  }, [shown, busy, slug])

  if (state.kind === 'missing') return <NotFoundPage />

  const author = shown?.author ?? null
  const role = author?.role_title ?? ''
  const bio = author?.bio ?? ''
  const photo = author?.photo_path ?? ''

  return (
    <div className="forPage blogPage">
      <main className="forPage__inner blogMain">
        {state.kind === 'loading' && <div className="blogArticle"><LoadingCards featured={false} /></div>}
        {state.kind === 'failed' && <div className="blogArticle"><CantLoad retry={() => { setAttempt((n) => n + 1) }} /></div>}
        {author !== null && shown !== null && (
          <>
            <section className="forPage__top forPage__side blogTop blogAuthorTop">
              <div className="forPage__topText">
                {role !== '' && <span className="forPage__label">{role}</span>}
                <h1 className="forPage__title">{author.name}</h1>
                {bio !== '' && <p className="forPage__lead">{bio}</p>}
                <p className="blogAuthorTop__count">{author.post_count === 1 ? '1 post' : `${String(author.post_count)} posts`}</p>
              </div>
              <div className="forPage__topPhoto">
                <span className="blogAuthorTop__photo" data-aos="zoom-in">
                  {photo !== ''
                    ? <img src={pictureUrl(photo)} alt="" width={300} height={300} decoding="async" />
                    : <span aria-hidden="true">{author.name.trim().charAt(0).toUpperCase()}</span>}
                </span>
              </div>
            </section>
            <section className="forPage__section forPage__side blogLatest" aria-labelledby="posts">
              <h2 id="posts" className="blogHeading">Posts by {firstName(author.name)}</h2>
              <Cards cards={author.posts} focusFrom={shown.focusFrom} />
              <LoadMore more={author.more} failed={moreFailed} busy={busy} onMore={loadMore} />
            </section>
          </>
        )}
      </main>
      <Footer />
    </div>
  )
}
