import { useEffect, type ReactElement } from 'react'
import { Link } from 'react-router-dom'
import Footer from '../components/Footer/Footer'
import { usePageTitle } from '../pageTitle'
import './NotFoundPage.css'

export default function NotFoundPage(): ReactElement {
  usePageTitle('Page not found | Charis Foods')
  useEffect(() => {
    const robots = document.createElement('meta')
    robots.name = 'robots'
    robots.content = 'noindex'
    document.head.append(robots)
    return () => { robots.remove() }
  }, [])
  return (
    <div style={{ width: '100%', overflow: 'hidden' }}>
      <main className="notFound">
        <h1 className="notFound__title">Page not found</h1>
        <p className="notFound__text">We could not find this page. The address may be wrong, or the page may have moved.</p>
        <div className="notFound__links">
          <Link className="notFound__link" to="/">Go to the home page</Link>
          <Link className="notFound__link notFound__link--light" to="/where">Where To Buy</Link>
        </div>
      </main>
      <Footer />
    </div>
  )
}
