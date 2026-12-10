import { useEffect, type ReactElement } from 'react'
import { usePageTitle } from '../pageTitle'
import ContactUs from '../components/ContactUs/ContactUs'
import Footer from '../components/Footer/Footer'

export default function ContactUsPage(): ReactElement {
  usePageTitle('Contact Us | Charis Foods')
  useEffect(() => { window.scrollTo(0, 0) }, [])
  return (
    <div style={{ width: '100%', overflow: 'hidden' }}>
      <main>
        <ContactUs />
      </main>
      <Footer />
    </div>
  )
}
