import logo from '@charis/shared/assets/CharisLogo.svg'
import type { ReactElement } from 'react'
import { Link } from 'react-router-dom'
import { websiteUrl } from '@charis/shared/links'

const columns = [
  {
    title: 'Discover',
    links: [
      { label: 'Premium Date Fruit Syrup', href: `${websiteUrl}/product/syrup` },
      { label: 'Multi Grain Cereal', href: `${websiteUrl}/product/grain` },
      { label: 'Multi Grain Whole Meal', href: `${websiteUrl}/product/meal` },
      { label: 'Oats Cereal Mix', href: `${websiteUrl}/product/oats` },
      { label: 'Dates Seed Tea', href: `${websiteUrl}/product/date` },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About Us', href: `${websiteUrl}/about` },
      { label: 'Where To Buy', href: `${websiteUrl}/where` },
      { label: 'Become a distributor', href: '/register' },
      { label: 'Contact Us', href: `${websiteUrl}/contact` },
    ],
  },
] as const

export const Footer = (): ReactElement => (
  <footer className="footer">
    <div className="footer-columns">
      <div className="footer-brand">
        <img src={logo} alt="" className="footer-logo" />
        <span className="footer-name">Charis Foods</span>
        <span>Functional and wholesome foods.</span>
      </div>
      {columns.map(({ title, links }) => (
        <nav key={title} className="footer-column" aria-label={title}>
          <strong className="footer-title">{title}</strong>
          {links.map(({ label, href }) => href.startsWith('/') ? <Link key={href} to={href}>{label}</Link> : <a key={href} href={href}>{label}</a>)}
        </nav>
      ))}
    </div>
    <div className="footer-bottom"><Link to="/terms">Terms and privacy</Link></div>
  </footer>
)
