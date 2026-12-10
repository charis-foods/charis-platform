import { useCallback, useEffect, type ReactElement } from 'react'
import { useParams } from 'react-router-dom'
import { useAos } from '../../aos'
import { usePageTitle } from '../../pageTitle'
import NotFoundPage from '../../screens/NotFoundPage'
import Footer from '../Footer/Footer'
import { loadAuthor, type Cursor } from './api'
import { usePosts } from './usePosts'
import { Avatar, CantLoad, Cards, firstName, LoadingCards, LoadMore } from './PostCard'

export default function BlogAuthor(): ReactElement {
  const { slug = '' } = useParams()
  useAos()
  const load = useCallback((after: Cursor | null) => loadAuthor(slug, after), [slug])
  const { state, moreFailed, busy, loadMore, reload } = usePosts(load)
  const shown = state.kind === 'ready' ? { author: state.page, focusFrom: state.focusFrom } : null
  usePageTitle(shown !== null ? `${shown.author.name} | Charis Foods` : state.kind === 'missing' ? 'Page not found | Charis Foods' : 'The Charis Blog | Charis Foods')
  useEffect(() => { window.scrollTo(0, 0) }, [slug])

  if (state.kind === 'missing') return <NotFoundPage />

  const author = shown?.author ?? null
  const role = author?.role_title ?? ''
  const bio = author?.bio ?? ''

  return (
    <div className="forPage blogPage">
      <main className="forPage__inner blogMain">
        {state.kind === 'loading' && <div className="blogArticle"><LoadingCards /></div>}
        {state.kind === 'failed' && <div className="blogArticle"><CantLoad retry={reload} /></div>}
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
                <Avatar name={author.name} photo={author.photo_path} size="hero" />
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
