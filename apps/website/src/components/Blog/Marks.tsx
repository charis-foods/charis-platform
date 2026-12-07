import type { ReactElement, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { pictureUrl } from './api'
import { inAppPath, readMarks, servedByWorker, type Block, type Run } from './marks.ts'

const lines = (text: string, key: string): ReactNode[] =>
  text.split('\n').flatMap((part, index) => index === 0 ? [part] : [<br key={`${key}-${String(index)}`} />, part])

const run = (item: Run, key: string): ReactNode => {
  switch (item.type) {
    case 'text': return <span key={key}>{lines(item.text, key)}</span>
    case 'bold': return <strong key={key}>{item.runs.map((inner, i) => run(inner, `${key}.${String(i)}`))}</strong>
    case 'italic': return <em key={key}>{item.runs.map((inner, i) => run(inner, `${key}.${String(i)}`))}</em>
    case 'link':
      if (!item.internal) return <a key={key} href={item.href} target="_blank" rel="noopener noreferrer">{item.text}</a>
      return servedByWorker(item.href) ? <a key={key} href={item.href}>{item.text}</a> : <Link key={key} to={inAppPath(item.href)}>{item.text}</Link>
  }
}

const runs = (items: readonly Run[], key: string): ReactNode[] => items.map((item, i) => run(item, `${key}.${String(i)}`))

const block = (item: Block, index: number): ReactElement => {
  const key = String(index)
  switch (item.type) {
    case 'heading': return <h2 key={key}>{runs(item.runs, key)}</h2>
    case 'subheading': return <h3 key={key}>{runs(item.runs, key)}</h3>
    case 'paragraph': return <p key={key}>{runs(item.runs, key)}</p>
    case 'quote': return <blockquote key={key}><p>{runs(item.runs, key)}</p></blockquote>
    case 'list': return <ul key={key}>{item.items.map((entry, i) => <li key={String(i)}>{runs(entry, `${key}.${String(i)}`)}</li>)}</ul>
    case 'numbered': return <ol key={key}>{item.items.map((entry, i) => <li key={String(i)}>{runs(entry, `${key}.${String(i)}`)}</li>)}</ol>
    case 'picture': return (
      <figure key={key} className="blogProse__figure">
        <img className="blogProse__picture" src={pictureUrl(item.path)} alt={item.alt} loading="lazy" decoding="async" />
        {item.alt.trim() !== '' && item.alt.length < 120 && <figcaption className="blogProse__caption">{item.alt}</figcaption>}
      </figure>
    )
  }
}

export function Marks({ body }: Readonly<{ body: string }>): ReactElement {
  return <div className="blogProse">{readMarks(body).map(block)}</div>
}
