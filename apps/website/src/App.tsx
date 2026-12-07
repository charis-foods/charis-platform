import './App.css'
import type { ReactElement } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AskCharis } from './components/AskCharis/AskCharis'
import BlogAuthor from './components/Blog/BlogAuthor'
import BlogHome from './components/Blog/BlogHome'
import BlogPost from './components/Blog/BlogPost'
import Header from './components/Header/Header'
import AboutUsPage from './screens/AboutUsPage'
import ContactUsPage from './screens/ContactUsPage'
import DatesPage from './screens/DatesPage'
import DistributorsPage from './screens/DistributorsPage'
import HomePage from './screens/HomePage'
import MultiGrainPage from './screens/MultiGrainPage'
import NotFoundPage from './screens/NotFoundPage'
import OatsPage from './screens/OatsPage'
import SupermarketsPage from './screens/SupermarketsPage'
import SyrupPage from './screens/SyrupPage'
import WhereToBuy from './screens/WhereToBuy'
import WholeMealPage from './screens/WholeMealPage'

export function App(): ReactElement {
  return (
    <BrowserRouter useTransitions={false}>
      <div className="app">
        <div className="appHeader">
          <Header />
        </div>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutUsPage />} />
          <Route path="/contact" element={<ContactUsPage />} />
          <Route path="/where" element={<WhereToBuy />} />
          <Route path="/distributors" element={<DistributorsPage />} />
          <Route path="/supermarkets" element={<SupermarketsPage />} />
          <Route path="/product/oats" element={<OatsPage />} />
          <Route path="/product/grain" element={<MultiGrainPage />} />
          <Route path="/product/syrup" element={<SyrupPage />} />
          <Route path="/product/meal" element={<WholeMealPage />} />
          <Route path="/product/date" element={<DatesPage />} />
          <Route path="/blog" element={<BlogHome />} />
          <Route path="/blog/author/:slug" element={<BlogAuthor />} />
          <Route path="/blog/:slug" element={<BlogPost />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        <AskCharis />
      </div>
    </BrowserRouter>
  )
}
