import { useEffect, useRef, useState, type ReactElement } from 'react'
import { BsArrowLeft, BsArrowUpRight, BsFacebook, BsLink45Deg, BsTwitterX, BsWhatsapp } from 'react-icons/bs'
import { Link, useParams } from 'react-router-dom'
import { useAos } from '../../aos'
import productPhoto from '../../assets/Oats1.webp'
import { usePageTitle } from '../../pageTitle'
import NotFoundPage from '../../screens/NotFoundPage'
import Footer from '../Footer/Footer'
import { PageButton } from '../ForPages/ForPages'
import { cardPictureUrl, dateLong, loadPost, minutes, pictureUrl, type Post } from './api'
import { Marks } from './Marks.tsx'
import { Avatar, CantLoad, Cards, firstName, ProductsPill, Tag } from './PostCard'

type State = Readonly<{ kind: 'loading' }> | Readonly<{ kind: 'failed' }> | Readonly<{ kind: 'missing' }> | Readonly<{ kind: 'ready'; post: Post }>

const shareLinks = (title: string, address: string): readonly (readonly [string, string, ReactElement])[] => [
  ['WhatsApp', `https://wa.me/?text=${encodeURIComponent(`${title} ${address}`)}`, <BsWhatsapp key="w" />],
  ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(address)}`, <BsFacebook key="f" />],
  ['X', `https://x.com/intent/post?url=${encodeURIComponent(address)}&text=${encodeURIComponent(title)}`, <BsTwitterX key="x" />],
]

function Share({ title, address }: Readonly<{ title: string; address: string }>): ReactElement {
  const [copy, setCopy] = useState<'idle' | 'copied' | 'refused'>('idle')
  const field = useRef<HTMLInputElement | null>(null)
  useEffect(() => {
    if (copy === 'copied') {
      const timer = setTimeout(() => { setCopy('idle') }, 3000)
      return () => { clearTimeout(timer) }
    }
    if (copy === 'refused') {
      field.current?.focus()
      field.current?.select()
    }
    return undefined
  }, [copy])
  const copyLink = (): void => {
    const write = typeof navigator.clipboard === 'undefined' ? Promise.reject(new Error('no clipboard')) : navigator.clipboard.writeText(address)
    write.then(() => { setCopy('copied') }, () => { setCopy('refused') })
  }
  return (
    <section className="blogShare" aria-labelledby="share">
      <h2 id="share" className="blogShare__title">Share this post</h2>
      <div className="blogShare__links">
        {shareLinks(title, address).map(([name, href, icon]) => (
          <a key={name} className="blogShare__link" href={href} target="_blank" rel="noopener noreferrer" aria-label={`Share on ${name}`}>
            <span className="blogShare__icon" aria-hidden="true">{icon}</span>{name}
          </a>
        ))}
        <button type="button" className="blogShare__link" onClick={copyLink}>
          <span className="blogShare__icon" aria-hidden="true"><BsLink45Deg /></span>Copy link
        </button>
      </div>
      <p className="blogShare__done" role="status">{copy === 'copied' ? 'Link copied.' : ''}</p>
      {copy === 'refused' && (
        <label className="blogShare__fallback">
          <span>Copy this link</span>
          <input ref={field} className="blogShare__address" type="text" readOnly value={address} onFocus={(event) => { event.currentTarget.select() }} />
        </label>
      )}
    </section>
  )
}

function Closing({ business }: Readonly<{ business: boolean }>): ReactElement {
  return (
    <section className="forPage__section forPage__band forPage__side blogClosing" aria-labelledby="try">
      <div className="forPage__bandText">
        <span className="forPage__label">Made in Port Harcourt</span>
        <h2 id="try" className="blogHeading">{business ? 'Work with Charis' : 'Try Charis at home'}</h2>
        <p className="forPage__lead">{business ? 'Bring Charis foods to your customers as a distributor or supermarket.' : 'See all five Charis foods, then find a shop near you.'}</p>
        <div className="forPage__buttons">
          {business ? <>
            <PageButton to="/distributors" icon={<BsArrowUpRight />} aos="fade-up">For distributors</PageButton>
            <PageButton to="/supermarkets" icon={<BsArrowUpRight />} outline aos="fade-up">For supermarkets</PageButton>
          </> : <>
            <ProductsPill aos="fade-up" />
            <PageButton to="/where" icon={<BsArrowUpRight />} outline aos="fade-up">Where To Buy</PageButton>
          </>}
        </div>
      </div>
      <div className="forPage__bandSide" data-aos="fade-left">
        <img className="blogClosing__image" src={productPhoto} alt="A pack of Charis Oats Cereal Mix" />
      </div>
    </section>
  )
}

function Article({ post }: Readonly<{ post: Post }>): ReactElement {
  const address = `${window.location.origin}/blog/${post.slug}`
  const role = post.author.role_title
  return (
    <>
      <article className="blogArticle">
        <div className="blogColumn">
          <Link className="blogBack" to="/blog"><BsArrowLeft aria-hidden="true" /> All posts</Link>
          <Tag topic={post.topic} />
          <h1 className="blogArticle__title">{post.title}</h1>
          <p className="blogArticle__summary">{post.summary}</p>
          <div className="blogByline blogByline--post">
            <Avatar name={post.author.name} photo={post.author.photo_path} size="line" />
            <span className="blogByline__text">
              <Link className="blogByline__name blogByline__author" to={`/blog/author/${post.author.slug}`}>{post.author.name}</Link>
              <span className="blogMeta">{[role, dateLong(post.published_at), minutes(post.read_minutes)].filter((part) => part !== '').join(' · ')}</span>
            </span>
          </div>
        </div>
        <div className="blogCover" data-aos="fade-up">
          <picture>
            <source media="(max-width: 649px)" srcSet={cardPictureUrl(post.cover_path)} />
            <img className="blogCover__image" src={pictureUrl(post.cover_path)} alt={post.cover_alt} width={1600} height={1000} decoding="async" />
          </picture>
        </div>
        <div className="blogColumn">
          <Marks body={post.body} />
          <Share title={post.title} address={address} />
          <aside className="blogAuthorBox" aria-label="About the author">
            <Avatar name={post.author.name} photo={post.author.photo_path} size="box" />
            <span className="blogAuthorBox__text">
              <span className="forPage__label">Written by</span>
              <span className="blogAuthorBox__name">{post.author.name}</span>
              {role !== '' && <span className="blogMeta">{role}</span>}
              {post.author.bio !== '' && <span className="blogAuthorBox__bio">{post.author.bio}</span>}
              <Link className="blogAuthorBox__more" to={`/blog/author/${post.author.slug}`}>More posts by {firstName(post.author.name)}</Link>
            </span>
          </aside>
        </div>
      </article>
      {post.more.length > 0 && (
        <section className="forPage__section forPage__side blogLatest" aria-labelledby="more">
          <span className="forPage__label">Keep reading</span>
          <h2 id="more" className="blogHeading">More from Charis</h2>
          <Cards cards={post.more} focusFrom={null} />
        </section>
      )}
      <Closing business={post.topic === 'distributors-and-supermarkets'} />
    </>
  )
}

export default function BlogPost(): ReactElement {
  const { slug = '' } = useParams()
  useAos()
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)
  usePageTitle(state.kind === 'ready' ? `${state.post.title} | Charis Foods` : state.kind === 'missing' ? 'Page not found | Charis Foods' : 'The Charis Blog | Charis Foods')

  useEffect(() => { window.scrollTo(0, 0) }, [slug])

  useEffect(() => {
    let live = true
    setState({ kind: 'loading' })
    loadPost(slug).then((post) => {
      if (live) setState(post === null ? { kind: 'missing' } : { kind: 'ready', post })
    }, () => {
      if (live) setState({ kind: 'failed' })
    })
    return () => { live = false }
  }, [slug, attempt])

  if (state.kind === 'missing') return <NotFoundPage />

  return (
    <div className="forPage blogPage">
      <main className="forPage__inner blogMain">
        {state.kind === 'loading' && (
          <div className="blogColumn blogArticle" role="status">
            <Link className="blogBack" to="/blog"><BsArrowLeft aria-hidden="true" /> All posts</Link>
            <span className="blogHidden">Loading the post</span>
            <span className="blogShape blogShape--title" aria-hidden="true"></span>
            <span className="blogShape blogShape--cover" aria-hidden="true"></span>
          </div>
        )}
        {state.kind === 'failed' && (
          <div className="blogArticle">
            <div className="blogColumn"><Link className="blogBack" to="/blog"><BsArrowLeft aria-hidden="true" /> All posts</Link></div>
            <CantLoad retry={() => { setAttempt((n) => n + 1) }} />
          </div>
        )}
        {state.kind === 'ready' && <Article post={state.post} />}
      </main>
      <Footer />
    </div>
  )
}
