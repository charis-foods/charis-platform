import { useEffect, type ReactElement } from 'react'
import { usePageTitle } from '../pageTitle'
import Contact from '../components/Contact/Contact'
import Footer from '../components/Footer/Footer'
import ProductsScroller from '../components/ProductsScroller/ProductsScroller'
import Syrup from '../components/Syrup/Syrup'

export default function SyrupPage(): ReactElement {
  usePageTitle('Premium Date Fruit Syrup | Charis Foods')
  useEffect(() => { window.scrollTo(0, 0) }, [])
  return (
    <div style={{ width: '100%', overflow: 'hidden' }}>
      <main>
        <Syrup />
        <ProductsScroller headerText="You may also like" page="syrup" />
        <Contact />
      </main>
      <Footer />
    </div>
  )
}
