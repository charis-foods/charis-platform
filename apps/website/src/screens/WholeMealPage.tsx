import { useEffect, type ReactElement } from 'react'
import { usePageTitle } from '../pageTitle'
import Contact from '../components/Contact/Contact'
import Footer from '../components/Footer/Footer'
import MultiGrainWholeMeal from '../components/MultiGrainWholeMeal/MultiGrainWholeMeal'
import ProductsScroller from '../components/ProductsScroller/ProductsScroller'

export default function WholeMealPage(): ReactElement {
  usePageTitle('Multi Grain Whole Meal | Charis Foods')
  useEffect(() => { window.scrollTo(0, 0) }, [])
  return (
    <div style={{ width: '100%', overflow: 'hidden' }}>
      <main>
        <MultiGrainWholeMeal />
        <ProductsScroller headerText="You may also like" page="meal" />
        <Contact />
      </main>
      <Footer />
    </div>
  )
}
