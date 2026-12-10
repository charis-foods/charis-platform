import { useEffect, type ReactElement } from 'react'
import { useLocation } from 'react-router-dom'
import About from '../components/About/About'
import Contact from '../components/Contact/Contact'
import Footer from '../components/Footer/Footer'
import Home from '../components/Home/Home'
import { HomeWhere, HomeWork } from '../components/HomeSections/HomeSections'
import Products from '../components/Products/Products'
import Why from '../components/Why/Why'
import { usePageTitle } from '../pageTitle'

export default function HomePage(): ReactElement {
  const { hash, key } = useLocation()
  usePageTitle('Charis Foods | Functional and wholesome foods')
  useEffect(() => {
    const target = hash === '' ? null : document.getElementById(hash.slice(1))
    if (target === null) window.scrollTo(0, 0)
    else target.scrollIntoView()
  }, [hash, key])
  return (
    <div style={{ width: '100%', overflowX: 'hidden' }}>
      <main>
        <Home />
        <div id="products">
          <Products />
        </div>
        <About />
        <Why />
        <HomeWhere />
        <HomeWork />
        <div className="homeContact">
          <Contact />
        </div>
      </main>
      <Footer />
    </div>
  )
}
