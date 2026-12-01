import type { ReactElement, ReactNode } from 'react'
import { PageNotice } from './notice'

type Props = Readonly<{ title: string; heading?: ReactNode; children: ReactNode }>

export const Page = ({ title, heading = title, children }: Props): ReactElement => (
  <main className="page">
    <title>{`${title} | Charis staff admin`}</title>
    <h1>{heading}</h1>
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

export const Work = ({ title, children }: Readonly<{ title?: string; children: ReactNode }>): ReactElement => (
  <section className="work-panel">{title !== undefined && <h2>{title}</h2>}{children}</section>
)
