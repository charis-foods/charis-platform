import { useEffect, useRef, type ReactElement, type ReactNode, type Ref } from 'react'
import { BsArrowClockwise, BsArrowDown, BsArrowUpRight } from 'react-icons/bs'
import { Link } from 'react-router-dom'
import { PageButton } from '../ForPages/ForPages'
import { cardPictureUrl, dateShort, minutes, pictureUrl, topicName, type Card } from './api'
import './Blog.css'

export function Tag({ topic }: Readonly<{ topic: string }>): ReactElement {
  return <span className="blogTag">{topicName(topic)}</span>
}

type AvatarProps = Readonly<{ name: string; photo: string | null | undefined; size: 'small' | 'line' }>

export function Avatar({ name, photo, size }: AvatarProps): ReactElement {
  const className = `blogAvatar blogAvatar--${size}`
  return photo !== null && photo !== undefined && photo !== ''
    ? <img className={className} src={pictureUrl(photo)} alt="" width={size === 'small' ? 36 : 56} height={size === 'small' ? 36 : 56} loading="lazy" decoding="async" />
    : <span className={className} aria-hidden="true">{name.trim().charAt(0).toUpperCase()}</span>
}

export const firstName = (name: string): string => name.trim().split(/\s+/)[0] ?? name

type CardProps = Readonly<{ card: Card; index: number; ref?: Ref<HTMLAnchorElement> | undefined }>

export function PostCard({ card, index, ref }: CardProps): ReactElement {
  return (
    <li className="blogCard">
      <Link ref={ref} className="blogCard__link" to={`/blog/${card.slug}`}>
        <span className="blogCard__picture" data-aos="fade-up" data-aos-delay={(index % 3) * 100}>
          <img className="blogCard__image" src={cardPictureUrl(card.cover_path)} alt={card.cover_alt ?? ''} width={640} height={360} loading="lazy" decoding="async" />
        </span>
        <span className="blogCard__body">
          <Tag topic={card.topic} />
          <h3 className="blogCard__title">{card.title}</h3>
          {card.summary !== null && card.summary !== undefined && <span className="blogCard__summary">{card.summary}</span>}
          <span className="blogByline">
            <Avatar name={card.author.name} photo={card.author.photo_path} size="small" />
            <span className="blogByline__text">
              <span className="blogByline__name">{card.author.name}</span>
              <span className="blogMeta">{dateShort(card.published_at)} · {minutes(card.read_minutes)}</span>
            </span>
          </span>
        </span>
      </Link>
    </li>
  )
}

type CardsProps = Readonly<{ cards: readonly Card[]; focusFrom: number | null }>

export function Cards({ cards, focusFrom }: CardsProps): ReactElement {
  const focus = useRef<HTMLAnchorElement | null>(null)
  useEffect(() => {
    if (focusFrom !== null) focus.current?.focus()
  }, [focusFrom])
  return (
    <ul className="blogCards">
      {cards.map((card, index) => <PostCard key={card.id} card={card} index={index} ref={index === focusFrom ? focus : undefined} />)}
    </ul>
  )
}

type PillProps = Readonly<{ onClick: () => void; icon: ReactNode; children: ReactNode; aos?: string | undefined; busy?: boolean }>

export function PillButton({ onClick, icon, children, aos, busy = false }: PillProps): ReactElement {
  return (
    <button type="button" className="about__button forPage__button blogPill" onClick={onClick} data-aos={aos} data-bottom-cta="" disabled={busy}>
      <span className="about__buttonIconContainer forPage__buttonIcon" aria-hidden="true">{icon}</span>
      <span className="about__buttonText forPage__buttonText">{children}</span>
    </button>
  )
}

export function ProductsPill({ aos }: Readonly<{ aos?: string | undefined }>): ReactElement {
  return <PageButton to="/#products" icon={<BsArrowUpRight />} aos={aos}>See our products</PageButton>
}

export function CantLoad({ retry }: Readonly<{ retry: () => void }>): ReactElement {
  return (
    <div className="blogState forPage__side">
      <p className="blogState__text">We can't load the blog right now.</p>
      <PillButton onClick={retry} icon={<BsArrowClockwise />}>Try again</PillButton>
    </div>
  )
}

type MoreProps = Readonly<{ more: boolean; failed: boolean; busy: boolean; onMore: () => void }>

export function LoadMore({ more, failed, busy, onMore }: MoreProps): ReactElement | null {
  if (failed) {
    return (
      <div className="blogMore">
        <p className="blogState__text" role="alert">We can't load more posts right now.</p>
        <PillButton onClick={onMore} icon={<BsArrowClockwise />} busy={busy}>Try again</PillButton>
      </div>
    )
  }
  if (!more) return null
  return (
    <div className="blogMore">
      <PillButton onClick={onMore} icon={<BsArrowDown />} aos="fade-up" busy={busy}>{busy ? 'Loading more posts' : 'Load more posts'}</PillButton>
    </div>
  )
}

export function LoadingCards({ featured }: Readonly<{ featured: boolean }>): ReactElement {
  return (
    <div className="blogLoading forPage__side" role="status">
      <span className="blogHidden">Loading posts</span>
      {featured && <span className="blogShape blogShape--featured" aria-hidden="true"></span>}
      <span className="blogLoading__cards" aria-hidden="true">
        <span className="blogShape blogShape--card"></span>
        <span className="blogShape blogShape--card"></span>
        <span className="blogShape blogShape--card"></span>
      </span>
    </div>
  )
}
