import { useEffect, type ReactElement } from 'react'
import { usePageTitle } from '../pageTitle'
import Contact from '../components/Contact/Contact'
import Dates from '../components/Dates/Dates'
import Footer from '../components/Footer/Footer'
import ProductsScroller from '../components/ProductsScroller/ProductsScroller'

export default function DatesPage(): ReactElement {
  usePageTitle('Dates Seed Tea | Charis Foods')
  useEffect(() => { window.scrollTo(0, 0) }, [])
  return (
    <div style={{ width: '100%', overflow: 'hidden' }}>
      <main>
        <Dates />
        <ProductsScroller headerText="Our Products" page="date" />
        <Contact />
      </main>
      <Footer />
    </div>
  )
}
