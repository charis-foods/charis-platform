import { lagosTime } from '@charis/shared/lib/dates'
import { Filters } from '@charis/shared/components/Layout'
import { useState, type ReactElement } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { SelectInput, TextInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { useSaid } from './useSaid'
import { Page } from '../ui/Page'
import { cardPath, pictureUrl, statusWords, topics, topicWords, usePosts, type PostListItem, type PostStatus } from './data'
import './blog.css'

const shows = [['', 'All'], ['draft', 'Drafts'], ['published', 'Live'], ['unpublished', 'Taken down']] as const

export const StatusBadge = ({ status }: Readonly<{ status: PostStatus }>): ReactElement => <span className={`badge badge-status blog-badge-${status}`}>{statusWords[status]}</span>

const matches = (p: PostListItem, text: string): boolean => {
  const t = text.trim().toLowerCase()
  return t === '' || [p.title, p.summary ?? ''].some((part) => part.toLowerCase().includes(t))
}

const PostRow = ({ post: p }: Readonly<{ post: PostListItem }>): ReactElement => {
  const topicShown = p.topic === null ? 'No topic' : topicWords[p.topic] ?? p.topic
  const changed = lagosTime(p.last_changed_at ?? p.updated_at)
  return (
    <tr className="blog-row">
      <td className="card-hide blog-row-cover">{p.cover_path === null ? <span className="blog-thumb blog-share-empty" aria-hidden /> : <img className="blog-thumb" src={pictureUrl(cardPath(p.cover_path))} alt="" />}</td>
      <td className="card-name">
        <Link className="name" to={`/blog/${p.id}`}>{p.title}</Link>
        <span className="second-line">{p.status_line}</span>
        <span className="card-line">{topicShown} · {p.author_name ?? 'No author'} · {changed}</span>
      </td>
      <td className="card-status"><StatusBadge status={p.status} /></td>
      <td className="card-hide">{p.topic === null ? 'None' : topicWords[p.topic] ?? p.topic}</td>
      <td className="card-hide">{p.author_name ?? 'None'}</td>
      <td className="card-hide blog-meta">{changed}</td>
    </tr>
  )
}

export const Posts = (): ReactElement => {
  const [search, setSearch] = useSearchParams()
  const [text, setText] = useState('')
  const show = search.get('show') ?? ''
  const topic = search.get('topic') ?? ''
  const all = usePosts()
  useSaid()
  const set = (key: string, value: string): void => {
    setSearch((was) => {
      const next = new URLSearchParams(was)
      if (value === '') next.delete(key)
      else next.set(key, value)
      return next
    })
  }
  return (
    <Page title="Blog posts" action={<div className="actions"><Link className="button-link" to="/blog/profile">My blog profile</Link><Link className="button" to="/blog/new">+ New post</Link></div>}>
      <p className="lead">Posts on foodsfromcharis.com/blog. Changes show on the website within about 10 minutes.</p>
      <section className="work-panel table-scope" aria-label="Blog posts">
        <Filters>
          <TextInput label="Search titles and summaries" type="search" value={text} change={setText} />
          <SelectInput label="Show" value={show} change={(v) => { set('show', v) }} options={shows} />
          <SelectInput label="Topic" value={topic} change={(v) => { set('topic', v) }} options={[['', 'All topics'], ...topics]} />
        </Filters>
        <Load query={all}>
          {(list) => {
            if (list.length === 0) return <div className="stack"><p className="muted">Nothing here yet.</p><Link className="button" to="/blog/new">New post</Link></div>
            const found = list.filter((p) => (show === '' || p.status === show) && (topic === '' || p.topic === topic) && matches(p, text))
            return (
              <>
                {found.length === 0 ? <p className="muted">No posts match. Change the search or the filters.</p> : (
                  <table className="table table-cards table-wide blog-table">
                    <thead><tr><th scope="col" className="card-hide"><span className="visually-hidden">Cover</span></th><th scope="col">Title</th><th scope="col">Status</th><th scope="col" className="card-hide">Topic</th><th scope="col" className="card-hide">Author</th><th scope="col" className="card-hide">Last change</th></tr></thead>
                    <tbody>{found.map((p) => <PostRow key={p.id} post={p} />)}</tbody>
                  </table>
                )}
                <div className="table-foot"><span role="status">{found.length === 1 ? '1 post.' : `${String(found.length)} posts.`}</span></div>
              </>
            )
          }}
        </Load>
      </section>
    </Page>
  )
}
