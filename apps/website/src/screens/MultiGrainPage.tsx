import { useEffect, type ReactElement } from 'react'
import { usePageTitle } from '../pageTitle'
import Contact from '../components/Contact/Contact'
import Footer from '../components/Footer/Footer'
import MultiGrainCereal from '../components/MultiGrainCereal/MultiGrainCereal'
import ProductsScroller from '../components/ProductsScroller/ProductsScroller'

export default function MultiGrainPage(): ReactElement {
  usePageTitle('Multi Grain Cereal | Charis Foods')
  useEffect(() => { window.scrollTo(0, 0) }, [])
  return (
    <div style={{ width: '100%', overflow: 'hidden' }}>
      <main>
        <MultiGrainCereal />
        <ProductsScroller headerText="You may also like" page="grains" />
        <Contact />
      </main>
      <Footer />
    </div>
  )
}
