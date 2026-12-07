import { websiteUrl } from '@charis/shared/links'
import type { ReactElement } from 'react'
import { cardPath, pictureUrl, topicWords } from './data'
import { readMarks, type Inner, type Run } from './marks'

const Link = ({ run }: Readonly<{ run: Extract<Inner, { type: 'link' }> }>): ReactElement => {
  const href = run.href.startsWith('/') ? `${websiteUrl}${run.href}` : run.href
  return <a href={href} target="_blank" rel="noopener noreferrer" data-place={run.internal ? 'our-site' : 'outside'}>{run.text}</a>
}

const Inners = ({ runs }: Readonly<{ runs: readonly Inner[] }>): ReactElement => (
  <>{runs.map((run, i) => (run.type === 'text' ? <span key={i}>{run.text}</span> : <Link key={i} run={run} />))}</>
)

const Runs = ({ runs }: Readonly<{ runs: readonly Run[] }>): ReactElement => (
  <>{runs.map((run, i) => {
    switch (run.type) {
      case 'bold': return <strong key={i}><Inners runs={run.runs} /></strong>
      case 'italic': return <em key={i}><Inners runs={run.runs} /></em>
      case 'text': return <span key={i}>{run.text}</span>
      case 'link': return <Link key={i} run={run} />
    }
  })}</>
)

export const Marks = ({ body }: Readonly<{ body: string }>): ReactElement => (
  <div className="blog-reading">
    {readMarks(body).map((block, i) => {
      switch (block.type) {
        case 'heading': return <h2 key={i}><Runs runs={block.runs} /></h2>
        case 'subheading': return <h3 key={i}><Runs runs={block.runs} /></h3>
        case 'paragraph': return <p key={i}><Runs runs={block.runs} /></p>
        case 'quote': return <blockquote key={i}><p><Runs runs={block.runs} /></p></blockquote>
        case 'list': return <ul key={i}>{block.items.map((item, j) => <li key={j}><Runs runs={item} /></li>)}</ul>
        case 'numbered': return <ol key={i}>{block.items.map((item, j) => <li key={j}><Runs runs={item} /></li>)}</ol>
        case 'picture': return (
          <figure key={i}>
            <img src={pictureUrl(block.path)} alt={block.alt} loading="lazy" decoding="async" />
            {block.alt !== '' && block.alt.length < 120 && <figcaption>{block.alt}</figcaption>}
          </figure>
        )
      }
    })}
  </div>
)

export const Face = ({ name, photo, size }: Readonly<{ name: string; photo: string | null; size: 'small' | 'large' }>): ReactElement => (
  photo === null
    ? <span className={`blog-face blog-face-${size} blog-face-letter`} aria-hidden>{name.trim().charAt(0).toUpperCase() || 'C'}</span>
    : <img className={`blog-face blog-face-${size}`} src={pictureUrl(photo)} alt="" />
)

type CardProps = Readonly<{ title: string; summary: string; cover: string; coverAlt: string; topic: string; author: Readonly<{ name: string; photo: string | null }> | null; minutes: number }>

export const ShareCard = ({ title, summary, cover }: Pick<CardProps, 'title' | 'summary' | 'cover'>): ReactElement => (
  <div className="blog-share">
    {cover === '' ? <div className="blog-share-cover blog-share-empty" aria-hidden /> : <img className="blog-share-cover" src={pictureUrl(cover)} alt="" />}
    <div className="blog-share-words">
      <span className="blog-share-site">foodsfromcharis.com</span>
      <strong>{title.trim() === '' ? 'Your title' : title}</strong>
      <span>{summary.trim() === '' ? 'Your short summary' : summary}</span>
    </div>
  </div>
)

export const BlogCard = ({ title, summary, cover, coverAlt, topic, author, minutes }: CardProps): ReactElement => (
  <div className="blog-card">
    {cover === '' ? <div className="blog-card-cover blog-share-empty" aria-hidden /> : <img className="blog-card-cover" src={pictureUrl(cardPath(cover))} alt={coverAlt} />}
    <div className="blog-card-words">
      {topic !== '' && <span className="blog-tag">{topicWords[topic] ?? topic}</span>}
      <strong className="blog-card-title">{title.trim() === '' ? 'Your title' : title}</strong>
      <span className="blog-card-summary">{summary.trim() === '' ? 'Your short summary' : summary}</span>
      <span className="blog-card-by">
        {author !== null && <Face name={author.name} photo={author.photo} size="small" />}
        <span><strong>{author?.name ?? 'No author yet'}</strong><span className="blog-meta">{minutes} min read</span></span>
      </span>
    </div>
  </div>
)

export const AuthorBox = ({ name, role, bio, photo }: Readonly<{ name: string; role: string; bio: string; photo: string | null }>): ReactElement => (
  <div className="blog-author-box">
    <Face name={name} photo={photo} size="large" />
    <div className="blog-author-words">
      <span className="blog-meta">Written by</span>
      <strong className="blog-author-name">{name.trim() === '' ? 'Your name' : name}</strong>
      {role.trim() !== '' && <span className="blog-meta">{role}</span>}
      {bio.trim() !== '' && <span>{bio}</span>}
      <span className="blog-author-more">More posts by {name.trim().split(/\s+/)[0] || 'you'}</span>
    </div>
  </div>
)
