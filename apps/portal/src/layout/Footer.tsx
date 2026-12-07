import logo from '@charis/shared/assets/CharisLogo.svg'
import type { ReactElement } from 'react'
import { Link } from 'react-router-dom'
import { websiteUrl } from '@charis/shared/links'

export const showFooterSignIn = false

export const showFooterBlog = false

type FooterLink = Readonly<{ label: string; href: string }>

const discover: readonly FooterLink[] = [
  { label: 'Premium Date Fruit Syrup', href: `${websiteUrl}/product/syrup` },
  { label: 'Multi Grain Cereal', href: `${websiteUrl}/product/grain` },
  { label: 'Multi Grain Whole Meal', href: `${websiteUrl}/product/meal` },
  { label: 'Oats Cereal Mix', href: `${websiteUrl}/product/oats` },
  { label: 'Dates Seed Tea', href: `${websiteUrl}/product/date` },
]

const company = (launched: boolean, blog: boolean): readonly FooterLink[] => [
  { label: 'About Us', href: `${websiteUrl}/about` },
  ...(blog ? [{ label: 'Blog', href: `${websiteUrl}/blog` }] : []),
  { label: 'Where To Buy', href: `${websiteUrl}/where` },
  ...(launched ? [{ label: 'Distributors', href: `${websiteUrl}/distributors` }, { label: 'Supermarkets', href: `${websiteUrl}/supermarkets` }] : []),
  { label: 'Become a distributor', href: '/register' },
  ...(launched ? [{ label: 'Distributor sign in', href: '/sign-in' }] : []),
  { label: 'Contact Us', href: `${websiteUrl}/contact` },
]

export const Footer = ({ launched = showFooterSignIn, blog = showFooterBlog }: Readonly<{ launched?: boolean; blog?: boolean }>): ReactElement => (
  <footer className="footer">
    <div className="footer-columns">
      <div className="footer-brand">
        <img src={logo} alt="" className="footer-logo" />
        <span className="footer-name">Charis Foods</span>
        <span>Functional and wholesome foods.</span>
      </div>
      {[{ title: 'Discover', links: discover }, { title: 'Company', links: company(launched, blog) }].map(({ title, links }) => (
        <nav key={title} className="footer-column" aria-label={title}>
          <strong className="footer-title">{title}</strong>
          {links.map(({ label, href }) => href.startsWith('/') ? <Link key={href} to={href}>{label}</Link> : <a key={href} href={href}>{label}</a>)}
        </nav>
      ))}
    </div>
    <div className="footer-bottom"><Link to="/terms">Terms and privacy</Link></div>
  </footer>
)
