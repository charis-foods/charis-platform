import type { ReactElement, ReactNode } from 'react'

type Props = Readonly<{ title: string; className?: string; children: ReactNode }>

export const Page = ({ title, className = 'page', children }: Props): ReactElement => (
  <main className={className}>
    <title>{`${title} | Charis distributor portal`}</title>
    {children}
  </main>
)

export const Narrow = ({ title, heading = title, children }: Readonly<{ title: string; heading?: string; children: ReactNode }>): ReactElement => (
  <Page title={title} className="page page-soft">
    <section className="card narrow">
      <h1>{heading}</h1>
      {children}
    </section>
  </Page>
)
