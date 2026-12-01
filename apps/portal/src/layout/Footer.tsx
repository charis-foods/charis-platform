import logo from '@charis/shared/assets/CharisLogo.svg'
import type { ReactElement } from 'react'
import { Link } from 'react-router-dom'

const columns = [
  {
    title: 'Discover',
    links: [
      { label: 'Premium Date Fruit Syrup', href: 'https://foodsfromcharis.com/product/syrup' },
      { label: 'Multi Grain Cereal', href: 'https://foodsfromcharis.com/product/grain' },
      { label: 'Multi Grain Whole Meal', href: 'https://foodsfromcharis.com/product/meal' },
      { label: 'Oats Cereal Mix', href: 'https://foodsfromcharis.com/product/oats' },
      { label: 'Dates Seed Tea', href: 'https://foodsfromcharis.com/product/date' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About Us', href: 'https://foodsfromcharis.com/about' },
      { label: 'Distributors', href: 'https://foodsfromcharis.com/where' },
      { label: 'Contact Us', href: 'https://foodsfromcharis.com/contact' },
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
          {links.map(({ label, href }) => <a key={href} href={href}>{label}</a>)}
        </nav>
      ))}
    </div>
    <div className="footer-bottom"><Link to="/terms">Terms and privacy</Link></div>
  </footer>
)
