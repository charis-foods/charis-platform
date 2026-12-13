import type { ReactElement, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { PageNotice } from './notice'

type Props = Readonly<{ title: string; heading?: ReactNode; back?: Readonly<{ to: string; words: string }> | undefined; action?: ReactNode; status?: ReactNode; children: ReactNode }>

export const Page = ({ title, heading = title, back, action, status, children }: Props): ReactElement => (
  <main className="page">
    <title>{`${title} | Charis staff admin`}</title>
    {back !== undefined && <Link className="back" to={back.to}>← {back.words}</Link>}
    {action === undefined && status === undefined ? <h1>{heading}</h1> : <div className="title-row">{status === undefined ? <h1>{heading}</h1> : <div className="title-with"><h1>{heading}</h1>{status}</div>}{action}</div>}
    <PageNotice />
    {children}
  </main>
)

export const Narrow = ({ title, children }: Readonly<{ title: string; children: ReactNode }>): ReactElement => (
  <main className="page">
    <title>{`${title} | Charis staff admin`}</title>
    <section className="card narrow"><h1>{title}</h1>{children}</section>
  </main>
)

export const Work = ({ title, children, id }: Readonly<{ title?: string; children: ReactNode; id?: string }>): ReactElement => (
  <section className="work-panel" id={id} tabIndex={id === undefined ? undefined : -1}>{title !== undefined && <h2>{title}</h2>}{children}</section>
)
