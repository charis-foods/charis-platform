import { noConnection } from '@charis/shared/auth/messages'
import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactElement, ReactNode } from 'react'

type Props<T> = Readonly<{ query: UseQueryResult<T>; children: (data: T) => ReactNode }>

export const Load = <T,>({ query, children }: Props<T>): ReactElement => {
  if (query.data !== undefined) return <>{children(query.data)}</>
  if (query.isError && !query.isFetching) return (
    <div className="panel panel-error" role="alert">
      {noConnection} <button type="button" className="button button-secondary" onClick={() => { void query.refetch() }}>Try again</button>
    </div>
  )
  return <p role="status" className="muted">Loading…</p>
}
