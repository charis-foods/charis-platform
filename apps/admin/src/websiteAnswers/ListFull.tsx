import type { ReactElement } from 'react'
import { Link } from 'react-router-dom'
import { useUnanswered } from './data'

export const ListFull = (): ReactElement | null => {
  const kept = useUnanswered(true)
  if (kept.data === undefined || kept.data.count < 5000) return null
  return (
    <nav className="tiles" aria-label="Website answers">
      <Link className="tile" to="/website-answers/unanswered"><span className="tile-label">Questions with no answer: list full</span><span className="tile-count">5,000</span></Link>
    </nav>
  )
}
