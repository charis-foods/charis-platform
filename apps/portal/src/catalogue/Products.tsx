import { noConnection } from '@charis/shared/auth/messages'
import { money } from '@charis/shared/lib/money'
import { unitWords } from '@charis/shared/lib/status'
import { useState, type ReactElement } from 'react'
import { Link } from 'react-router-dom'
import { useAccount } from '../auth/account'
import { useCartChange, useProducts, type Product, type Variant } from '../data/data'
import { Load } from '../data/Load'
import { Page } from '../layout/Page'
import { Photo } from './Photo'
import { Quantity, validQty } from './Quantity'

const VariantRow = ({ product, variant: v, approved }: Readonly<{ product: Product; variant: Variant; approved: boolean }>): ReactElement => {
  const min = v.min_qty ?? 1
  const step = v.qty_increment ?? 1
  const [qty, setQty] = useState(String(min))
  const change = useCartChange()
  const name = `${product.name}, ${v.label}`
  const price = v.variant_prices
  if (!v.available || v.ordering_unit === null || v.units_per_ordering_unit === null || (approved && price === null)) return <div className="variant"><strong>{v.label}</strong><span className="muted">Currently unavailable. Check back soon.</span></div>
  const good = validQty(qty, min, step)
  return (
    <div className="variant">
      <strong>{v.label}</strong>
      <span>{unitWords(v.ordering_unit, v.units_per_ordering_unit)}</span>
      {approved && price !== null ? <span className="price">{money(price.price_kobo)} per {v.ordering_unit}</span> : <span className="muted">Price shown after approval, sold per {v.ordering_unit}</span>}
      <span className="muted">Minimum {min}{step > 1 ? `, in steps of ${String(step)}` : ''}</span>
      <Quantity name={name} value={qty} min={min} step={step} change={(value) => { setQty(value); change.reset() }} disabled={change.isPending} error={good ? undefined : `Order ${String(min)} or more${step > 1 ? `, in steps of ${String(step)}` : ''}`} />
      <button type="button" className="button button-start" aria-label={`Add ${name} to cart`} disabled={change.isPending || !good} onClick={() => { change.mutate({ variantId: v.id, qty: Number(qty), add: true }) }}>Add to cart</button>
      {change.isSuccess && <div role="status"><span>Added to your cart.</span> <Link to="/cart" className="button button-secondary">View cart</Link></div>}
      {change.isError && <span className="field-error" role="alert">{noConnection}</span>}
    </div>
  )
}

export const Products = (): ReactElement => {
  const account = useAccount()
  const approved = account.state === 'member' && account.account.status === 'approved'
  const products = useProducts()
  const [text, setText] = useState('')
  const [category, setCategory] = useState('')
  return (
    <Page title="Products">
      <h1>Products</h1>
      <p>{approved ? 'Distributor prices in NGN.' : 'Prices appear once Charis approves your account.'}</p>
      <Load query={products}>
        {(list) => {
          const categories = [...new Set(list.map((p) => p.category))].sort()
          const shown = list.filter((p) => (category === '' || p.category === category) && `${p.name} ${p.category} ${p.product_variants.map((v) => v.label).join(' ')}`.toLowerCase().includes(text.trim().toLowerCase()))
          return (
            <>
              <div className="field search-field"><label htmlFor="search">Search products</label><input id="search" type="search" value={text} onChange={(event) => { setText(event.target.value) }} /></div>
              <div className="tabs" role="group" aria-label="Category">
                {['', ...categories].map((c) => <button key={c} type="button" aria-pressed={c === category} onClick={() => { setCategory(c) }}>{c === '' ? 'All products' : c}</button>)}
              </div>
              {shown.length === 0 ? <p className="muted">Nothing here yet.</p> : (
                <ul className="products" aria-label="Products">
                  {shown.map((p) => (
                    <li key={p.id} className="card product">
                      <Photo name={p.name} path={p.image_path} className="product-photo" />
                      <div className="product-body">
                        <h2>{p.name}</h2>
                        {p.description !== null && <p>{p.description}</p>}
                        {p.product_variants.length === 0 && <span className="muted">Currently unavailable. Check back soon.</span>}
                        {[...p.product_variants].sort((a, b) => a.label.localeCompare(b.label)).map((v) => <VariantRow key={v.id} product={p} variant={v} approved={approved} />)}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )
        }}
      </Load>
    </Page>
  )
}
