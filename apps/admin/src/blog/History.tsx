import { lagosTime } from '@charis/shared/lib/dates'
import type { ReactElement, ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { z } from 'zod'
import { Load } from '../ui/Load'
import { Page, Work } from '../ui/Page'
import { pictureUrl, topicWords, useAuthorNames, usePost, usePostEvents, type AuthorName, type PostEvent } from './data'
import './blog.css'

const fieldNames: Readonly<Record<string, string>> = {
  title: 'Title', summary: 'Short summary', body: 'Post', cover_path: 'Cover picture', cover_alt: 'Describe the cover picture', topic: 'Topic', author_id: 'Author', slug: 'Address',
}
const eventWords: Readonly<Record<PostEvent['type'], string>> = { created: 'Created', edited: 'Edited', published: 'Published', unpublished: 'Taken down', deleted: 'Deleted' }
const pairSchema = z.object({ before: z.unknown(), after: z.unknown() })

const Value = ({ field, value, names }: Readonly<{ field: string; value: unknown; names: readonly AuthorName[] }>): ReactNode => {
  if (value === null || value === undefined || value === '') return <span className="blog-meta">None</span>
  const text = typeof value === 'string' ? value : JSON.stringify(value)
  if (field === 'cover_path') return <span className="blog-history-picture"><img className="blog-thumb" src={pictureUrl(text)} alt="" /><span>{text}</span></span>
  if (field === 'topic') return topicWords[text] ?? text
  if (field === 'author_id') return names.find((n) => n.user_id === text)?.name ?? 'A former author'
  return <span className="blog-history-text">{text}</span>
}

const Changes = ({ changes, names }: Readonly<{ changes: Readonly<Record<string, unknown>>; names: readonly AuthorName[] }>): ReactElement => (
  <div className="stack">
    {Object.entries(changes).map(([field, raw]) => {
      const pair = pairSchema.safeParse(raw)
      if (!pair.success) return null
      return (
        <div key={field} className="blog-change">
          <strong>{fieldNames[field] ?? field}</strong>
          <div className="blog-before"><span className="blog-box-label">Before</span><Value field={field} value={pair.data.before} names={names} /></div>
          <div className="blog-after"><span className="blog-box-label">After</span><Value field={field} value={pair.data.after} names={names} /></div>
        </div>
      )
    })}
  </div>
)

export const History = (): ReactElement => {
  const id = useParams()['id'] ?? ''
  const post = usePost(id)
  const events = usePostEvents(id)
  const names = useAuthorNames()
  return (
    <Page title="Post history" heading={post.data?.title === undefined ? 'Post history' : `History: ${post.data.title}`} back={post.data === null ? { to: '/blog', words: 'Blog posts' } : { to: `/blog/${id}`, words: 'Back to the post' }}>
      {post.data === null ? <Work><p>There is no such post. <Link to="/blog">Back to all blog posts</Link></p></Work> : (
      <section className="work-panel panel-fit panel-m" aria-label="Post history">
        <p className="muted">Newest first. Times are Nigerian time. History can't be edited or deleted.</p>
        <Load query={events}>
          {(list) => list.length === 0 ? <p>Nothing here yet.</p> : (
            <ul className="plain-list">
              {list.map((e) => (
                <li key={e.id} className="event">
                  <strong>{eventWords[e.type]} by {e.actor_name ?? 'Charis'}, {lagosTime(e.at)}</strong>
                  {e.type === 'edited' && Object.keys(e.changes).length > 0 && (
                    <details>
                      <summary>Show what changed</summary>
                      <Changes changes={e.changes} names={names.data ?? []} />
                    </details>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Load>
      </section>
      )}
    </Page>
  )
}
