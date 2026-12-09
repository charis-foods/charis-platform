import { useEffect, type ReactElement } from 'react'
import { usePageTitle } from '../pageTitle'
import AboutUs from '../components/AboutUs/AboutUs'
import Contact from '../components/Contact/Contact'
import Footer from '../components/Footer/Footer'
import ProductsScroller from '../components/ProductsScroller/ProductsScroller'

export default function AboutUsPage(): ReactElement {
  usePageTitle('About Us | Charis Foods')
  useEffect(() => { window.scrollTo(0, 0) }, [])
  return (
    <div style={{ width: '100%', overflow: 'hidden' }}>
      <main>
        <AboutUs />
        <ProductsScroller headerText="Learn more about our products" />
        <Contact />
      </main>
      <Footer />
    </div>
  )
}
