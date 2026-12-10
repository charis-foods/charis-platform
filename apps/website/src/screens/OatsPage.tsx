import { useEffect, type ReactElement } from 'react'
import { usePageTitle } from '../pageTitle'
import Contact from '../components/Contact/Contact'
import Footer from '../components/Footer/Footer'
import OatsCerealMix from '../components/OatsCerealMix/OatsCerealMix'
import ProductsScroller from '../components/ProductsScroller/ProductsScroller'

export default function OatsPage(): ReactElement {
  usePageTitle('Oats Cereal Mix | Charis Foods')
  useEffect(() => { window.scrollTo(0, 0) }, [])
  return (
    <div style={{ width: '100%', overflow: 'hidden' }}>
      <main>
        <OatsCerealMix />
        <ProductsScroller headerText="You may also like" page="oats" />
        <Contact />
      </main>
      <Footer />
    </div>
  )
}
