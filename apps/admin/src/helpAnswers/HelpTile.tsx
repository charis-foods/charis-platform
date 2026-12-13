import { age } from '@charis/shared/lib/dates'
import type { ReactElement } from 'react'
import { Link } from 'react-router-dom'
import { useTeamQuestions } from './data'

export const HelpTile = (): ReactElement | null => {
  const questions = useTeamQuestions()
  const found = questions.data
  if (found === undefined || found.waiting <= 0) return null
  const old = found.oldest_waiting_at === null ? null : age(found.oldest_waiting_at)
  return (
    <nav className="tiles" aria-label="Help answers">
      <Link className="tile" to="/help-answers/questions">
        <span className="tile-label">Questions for the team</span>
        <span className="tile-count">{found.waiting}</span>
        {old !== null && <span className={old.late ? 'tile-age tile-late' : 'tile-age'}>Oldest {old.words}{old.late ? ', over 24 hours' : ''}</span>}
      </Link>
    </nav>
  )
}
