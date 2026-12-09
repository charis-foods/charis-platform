import { useEffect, type ReactElement } from 'react'
import { useAos } from '../../aos'
import photo from '../../assets/AboutUs.webp'
import { usePageTitle } from '../../pageTitle'
import Footer from '../Footer/Footer'
import { loadPosts } from './api'
import { usePosts } from './usePosts'
import { CantLoad, Cards, LoadingCards, LoadMore, ProductsPill } from './PostCard'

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
  const { state, moreFailed, busy, loadMore, reload } = usePosts(loadPosts)
  const shown = state.kind === 'ready' ? { cards: state.page.posts, more: state.page.more, focusFrom: state.focusFrom } : null
  useEffect(() => { window.scrollTo(0, 0) }, [])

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
        {state.kind === 'failed' && <CantLoad retry={reload} />}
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
