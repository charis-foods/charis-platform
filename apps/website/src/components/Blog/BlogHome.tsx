import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react'
import { BsArrowRight } from 'react-icons/bs'
import { Link, useSearchParams } from 'react-router-dom'
import { useAos } from '../../aos'
import photo from '../../assets/AboutUs.png'
import { usePageTitle } from '../../pageTitle'
import Footer from '../Footer/Footer'
import { PageButton } from '../ForPages/ForPages'
import { cursorOf, dateLong, loadPosts, minutes, pictureUrl, topicName, topics, type Card, type Topic } from './api'
import { Avatar, CantLoad, Cards, LoadingCards, LoadMore, ProductsPill, Tag } from './PostCard'

type Shown = Readonly<{ featured: Card | null; cards: readonly Card[]; more: boolean; focusFrom: number | null }>
type State = Readonly<{ kind: 'loading' }> | Readonly<{ kind: 'failed' }> | Readonly<{ kind: 'ready'; shown: Shown }>

function Topics({ topic }: Readonly<{ topic: Topic | null }>): ReactElement {
  return (
    <nav className="blogTopics forPage__side" aria-label="Topics">
      <Link className="blogTopic" to="/blog" aria-current={topic === null ? 'true' : undefined}>All posts</Link>
      {topics.map((t) => (
        <Link key={t.value} className="blogTopic" to={`/blog?topic=${t.value}`} aria-current={topic === t.value ? 'true' : undefined}>{t.name}</Link>
      ))}
    </nav>
  )
}

function Featured({ card }: Readonly<{ card: Card }>): ReactElement {
  return (
    <section className="forPage__band forPage__side blogFeatured" aria-labelledby="featured">
      <div className="blogFeatured__picture" data-aos="fade-right">
        <img className="blogFeatured__image" src={pictureUrl(card.cover_path)} alt={card.cover_alt ?? ''} width={1600} height={1000} decoding="async" />
      </div>
      <div className="blogFeatured__text">
        <span className="forPage__label">Newest post</span>
        <Tag topic={card.topic} />
        <h2 id="featured" className="blogFeatured__title"><Link to={`/blog/${card.slug}`}>{card.title}</Link></h2>
        {card.summary !== null && card.summary !== undefined && <p className="blogFeatured__summary">{card.summary}</p>}
        <span className="blogByline">
          <Avatar name={card.author.name} photo={card.author.photo_path} size="small" />
          <span className="blogByline__text">
            <span className="blogByline__name">{card.author.name}</span>
            <span className="blogMeta">{dateLong(card.published_at)} · {minutes(card.read_minutes)}</span>
          </span>
        </span>
        <div className="forPage__buttons">
          <PageButton to={`/blog/${card.slug}`} icon={<BsArrowRight />} aos="fade-up" label={`Read the post: ${card.title}`}>Read the post</PageButton>
        </div>
      </div>
    </section>
  )
}

function Empty({ topic }: Readonly<{ topic: Topic | null }>): ReactElement {
  return (
    <div className="blogState forPage__side">
      {topic === null
        ? <><p className="blogState__text">No posts yet. Come back soon.</p><ProductsPill /></>
        : <><p className="blogState__text">No posts in {topicName(topic)} yet.</p><PageButton to="/blog" icon={<BsArrowRight />}>All posts</PageButton></>}
    </div>
  )
}

export default function BlogHome(): ReactElement {
  usePageTitle('The Charis Blog | Charis Foods')
  useAos()
  const [params] = useSearchParams()
  const topic = topics.find((t) => t.value === params.get('topic'))?.value ?? null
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
    loadPosts(topic, null).then((page) => {
      if (!live) return
      const [featured = null, ...cards] = page.posts
      setState({ kind: 'ready', shown: { featured, cards, more: page.more, focusFrom: null } })
    }, () => {
      if (live) setState({ kind: 'failed' })
    })
    return () => { live = false }
  }, [topic, attempt])

  const shown = state.kind === 'ready' ? state.shown : null

  const loadMore = useCallback(() => {
    if (shown === null || busy) return
    const after = cursorOf(shown.featured === null ? shown.cards : [shown.featured, ...shown.cards])
    if (after === null) return
    const asked = generation.current
    setBusy(true)
    loadPosts(topic, after).then((page) => {
      if (asked !== generation.current) return
      setMoreFailed(false)
      setState({ kind: 'ready', shown: { ...shown, cards: [...shown.cards, ...page.posts], more: page.more, focusFrom: page.posts.length > 0 ? shown.cards.length : null } })
    }, () => { if (asked === generation.current) setMoreFailed(true) }).finally(() => { if (asked === generation.current) setBusy(false) })
  }, [shown, busy, topic])

  return (
    <div className="forPage blogPage">
      <main className="forPage__inner blogMain">
        <section className="forPage__top forPage__side blogTop">
          <div className="forPage__topText">
            <span className="forPage__label">Stories, recipes and news</span>
            <h1 className="forPage__title">The Charis Blog</h1>
            <p className="forPage__lead">Breakfast ideas, how our foods are made, and news from our kitchen in Port Harcourt.</p>
            <div className="forPage__buttons"><ProductsPill aos="fade-up" /></div>
          </div>
          <div className="forPage__topPhoto">
            <span className="forPage__ring"><img src={photo} alt="" className="forPage__ringImage" /></span>
          </div>
        </section>

        <Topics topic={topic} />

        {state.kind === 'loading' && <LoadingCards featured />}
        {state.kind === 'failed' && <CantLoad retry={() => { setAttempt((n) => n + 1) }} />}
        {shown !== null && shown.featured === null && <Empty topic={topic} />}
        {shown?.featured !== null && shown?.featured !== undefined && <Featured card={shown.featured} />}
        {shown !== null && shown.cards.length > 0 && (
          <section className="forPage__section forPage__side blogLatest" aria-labelledby="latest">
            <span className="forPage__label">{topic === null ? 'All posts' : topicName(topic)}</span>
            <h2 id="latest" className="blogHeading">Latest from Charis</h2>
            <Cards cards={shown.cards} focusFrom={shown.focusFrom} />
            <LoadMore more={shown.more} failed={moreFailed} busy={busy} onMore={loadMore} />
          </section>
        )}
      </main>
      <Footer />
    </div>
  )
}
