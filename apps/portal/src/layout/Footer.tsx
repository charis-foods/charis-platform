import logo from '@charis/shared/assets/CharisLogo.svg'
import type { ReactElement } from 'react'
import { Link } from 'react-router-dom'
import { websiteUrl } from '@charis/shared/links'

export const showFooterSignIn = true

export const showFooterBlog = false

type FooterLink = Readonly<{ label: string; href: string }>

const explore = (blog: boolean): readonly FooterLink[] => [
  { label: 'Our Products', href: `${websiteUrl}/#products` },
  { label: 'Where To Buy', href: `${websiteUrl}/where` },
  { label: 'About Us', href: `${websiteUrl}/about` },
  ...(blog ? [{ label: 'Blog', href: `${websiteUrl}/blog` }] : []),
  { label: 'Contact Us', href: `${websiteUrl}/contact` },
]

const workWithUs = (launched: boolean): readonly FooterLink[] => launched
  ? [
      { label: 'Distributors', href: `${websiteUrl}/distributors` },
      { label: 'Supermarkets', href: `${websiteUrl}/supermarkets` },
      { label: 'Distributor sign in', href: '/sign-in' },
    ]
  : [{ label: 'Become a distributor', href: '/register' }]

export const Footer = ({ launched = showFooterSignIn, blog = showFooterBlog }: Readonly<{ launched?: boolean; blog?: boolean }>): ReactElement => (
  <footer className="footer">
    <div className="footer-columns">
      <div className="footer-brand">
        <img src={logo} alt="" className="footer-logo" />
        <span className="footer-name">Charis Foods</span>
        <span>Functional and wholesome foods.</span>
      </div>
      {[{ title: 'Explore', links: explore(blog) }, { title: 'Work with us', links: workWithUs(launched) }].map(({ title, links }) => (
        <nav key={title} className="footer-column" aria-label={title}>
          <strong className="footer-title">{title}</strong>
          {links.map(({ label, href }) => href.startsWith('/') ? <Link key={href} to={href}>{label}</Link> : <a key={href} href={href}>{label}</a>)}
        </nav>
      ))}
    </div>
    <div className="footer-bottom"><Link to="/terms">Terms and privacy</Link></div>
  </footer>
)
