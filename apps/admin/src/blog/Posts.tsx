import { lagosTime } from '@charis/shared/lib/dates'
import { useEffect, useRef, useState, type ReactElement } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { SelectInput, TextInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { useNotice } from '../ui/notice'
import { Page, Work } from '../ui/Page'
import { cardPath, pictureUrl, statusWords, topics, topicWords, usePosts, type Post, type PostStatus } from './data'
import './blog.css'

const shows = [['', 'All'], ['draft', 'Drafts'], ['published', 'Live'], ['unpublished', 'Taken down']] as const

export const StatusBadge = ({ status }: Readonly<{ status: PostStatus }>): ReactElement => <span className={`badge badge-status blog-badge-${status}`}>{statusWords[status]}</span>

const matches = (p: Post, text: string): boolean => {
  const t = text.trim().toLowerCase()
  return t === '' || [p.title, p.summary ?? ''].some((part) => part.toLowerCase().includes(t))
}

const PostRow = ({ post: p }: Readonly<{ post: Post }>): ReactElement => (
  <li className="blog-row">
    <span className="blog-row-cover">{p.cover_path === null ? <span className="blog-thumb blog-share-empty" aria-hidden /> : <img className="blog-thumb" src={pictureUrl(cardPath(p.cover_path))} alt="" />}</span>
    <span className="blog-row-title">
      <Link to={`/blog/${p.id}`}>{p.title}</Link>
      <span className="blog-meta">{p.status_line}</span>
    </span>
    <span className="blog-row-cell"><span className="blog-row-label">Status</span><StatusBadge status={p.status} /></span>
    <span className="blog-row-cell"><span className="blog-row-label">Topic</span>{p.topic === null ? 'None' : topicWords[p.topic] ?? p.topic}</span>
    <span className="blog-row-cell"><span className="blog-row-label">Author</span>{p.author_name ?? 'None'}</span>
    <span className="blog-row-cell blog-meta"><span className="blog-row-label">Last change</span>{lagosTime(p.last_changed_at ?? p.updated_at)}</span>
  </li>
)

const saidSchema = z.object({ said: z.string() })

export const Posts = (): ReactElement => {
  const [search, setSearch] = useSearchParams()
  const [text, setText] = useState('')
  const show = search.get('show') ?? ''
  const topic = search.get('topic') ?? ''
  const all = usePosts()
  const location = useLocation()
  const navigate = useNavigate()
  const said = saidSchema.safeParse(location.state).data?.said
  const told = useRef(false)
  const { show: tell } = useNotice()
  useEffect(() => {
    if (said === undefined || told.current) return
    told.current = true
    tell({ look: 'success', words: said })
    void navigate(`${location.pathname}${location.search}`, { replace: true, state: null })
  }, [said, tell, navigate, location.pathname, location.search])
  const set = (key: string, value: string): void => {
    setSearch((was) => {
      const next = new URLSearchParams(was)
      if (value === '') next.delete(key)
      else next.set(key, value)
      return next
    })
  }
  return (
    <Page title="Blog posts">
      <p className="muted">Posts on foodsfromcharis.com/blog. Changes show on the website within about 10 minutes.</p>
      <div className="actions">
        <Link className="button button-start" to="/blog/new">New post</Link>
        <Link className="button button-secondary" to="/blog/profile">My blog profile</Link>
      </div>
      <Work>
        <div className="search">
          <SelectInput label="Show" value={show} change={(v) => { set('show', v) }} options={shows} />
          <SelectInput label="Topic" value={topic} change={(v) => { set('topic', v) }} options={[['', 'All topics'], ...topics]} />
          <div role="search"><TextInput label="Search titles and summaries" type="search" value={text} change={setText} /></div>
        </div>
        <Load query={all}>
          {(list) => {
            if (list.length === 0) return <div className="stack"><p>Nothing here yet.</p><Link className="button button-start" to="/blog/new">New post</Link></div>
            const found = list.filter((p) => (show === '' || p.status === show) && (topic === '' || p.topic === topic) && matches(p, text))
            return (
              <>
                {found.length > 0 && <div className="blog-head" aria-hidden><span>Cover</span><span>Title</span><span>Status</span><span>Topic</span><span>Author</span><span>Last change</span></div>}
                <ul className="plain-list blog-list">{found.map((p) => <PostRow key={p.id} post={p} />)}</ul>
                <p className="muted" role="status">{found.length === 1 ? '1 post.' : `${String(found.length)} posts.`}</p>
              </>
            )
          }}
        </Load>
      </Work>
    </Page>
  )
}
