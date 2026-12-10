import { useEffect, type ReactElement } from 'react'
import { usePageTitle } from '../pageTitle'
import Footer from '../components/Footer/Footer'
import WhereTo from '../components/WhereTo/WhereTo'

export default function WhereToBuy(): ReactElement {
  usePageTitle('Where To Buy | Charis Foods')
  useEffect(() => { window.scrollTo(0, 0) }, [])
  return (
    <div style={{ width: '100%' }}>
      <main>
        <WhereTo />
      </main>
      <Footer />
    </div>
  )
}
