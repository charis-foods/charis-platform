import { privacy, terms, termsNotice } from '@charis/shared/lib/terms'
import type { ReactElement } from 'react'
import { Page } from '../layout/Page'

export const Terms = (): ReactElement => (
  <Page title="Terms and privacy" className="page page-soft">
    <section className="card narrow narrow-wide">
      <h1>Distributor terms and privacy notice</h1>
      <p><strong>{termsNotice}</strong></p>
      <h2>Terms</h2>
      <ol>{terms.map(({ title, text }) => <li key={title}><strong>{title}</strong> {text}</li>)}</ol>
      <h2>Privacy notice</h2>
      <ol>{privacy.map(({ title, text }) => <li key={title}><strong>{title}</strong> {text}</li>)}</ol>
    </section>
  </Page>
)
