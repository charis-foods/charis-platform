import { privacy, terms, termsNotice } from '@charis/shared/lib/terms'
import type { ReactElement } from 'react'
import { Page } from '../layout/Page'

const Clauses = ({ items }: Readonly<{ items: typeof terms }>): ReactElement =>
  <ol className="terms-list">{items.map(({ title, text }) => <li key={title}><strong>{title}</strong> {text}</li>)}</ol>

export const Terms = (): ReactElement => (
  <Page title="Terms and privacy" className="terms-page">
    <div className="terms-top">
      <h1>Distributor terms and privacy notice</h1>
      <p className="terms-lead"><strong>{termsNotice}</strong></p>
    </div>
    <section className="terms-section">
      <h2>Terms</h2>
      <Clauses items={terms} />
    </section>
    <section className="terms-section">
      <h2>Privacy notice</h2>
      <Clauses items={privacy} />
    </section>
  </Page>
)
