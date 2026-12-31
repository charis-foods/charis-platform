import { sql } from '../../auth/local'
import { afterTest } from './cleanup'

export const variants = { syrup: '00000000-0000-4000-8000-00000000b001', oats: '00000000-0000-4000-8000-00000000b002' } as const

export type TestProduct = Readonly<{ product: string; variant: string }>

const removeOrHide = (category: string): void => {
  sql(`update public.products set active = false where category = '${category}'`)
  for (const table of ['variant_mm_prices', 'variant_sm_prices', 'variant_restrictions']) sql(`delete from public.${table} where variant_id in (select v.id from public.product_variants v join public.products p on p.id = v.product_id where p.category = '${category}' and not exists (select 1 from public.order_items i where i.variant_id = v.id) and not exists (select 1 from public.sm_order_lines l where l.variant_id = v.id))`)
  sql(`delete from public.variant_prices where variant_id in (select v.id from public.product_variants v join public.products p on p.id = v.product_id where p.category = '${category}' and not exists (select 1 from public.order_items i where i.variant_id = v.id))`)
  sql(`delete from public.product_variants v using public.products p where p.id = v.product_id and p.category = '${category}' and not exists (select 1 from public.order_items i where i.variant_id = v.id)`)
  sql(`delete from public.products p where p.category = '${category}' and not exists (select 1 from public.product_variants v where v.product_id = p.id)`)
}

export const catalogue = {
  setPrice: (variant: string, kobo: number): void => {
    const was = sql(`select price_kobo from public.variant_prices where variant_id = '${variant}'`)
    afterTest(() => { sql(`update public.variant_prices set price_kobo = ${was} where variant_id = '${variant}'`) })
    sql(`update public.variant_prices set price_kobo = ${String(kobo)} where variant_id = '${variant}'`)
  },
  setAvailable: (variant: string, available: boolean): void => {
    const was = sql(`select available from public.product_variants where id = '${variant}'`)
    afterTest(() => { sql(`update public.product_variants set available = ${was === 't' ? 'true' : 'false'} where id = '${variant}'`) })
    sql(`update public.product_variants set available = ${String(available)} where id = '${variant}'`)
  },
  restrictInLagos: (variant: string): void => {
    afterTest(() => { sql(`delete from public.variant_restrictions where variant_id = '${variant}'`) })
    sql(`insert into public.variant_restrictions (variant_id, zone_id) select '${variant}', id from public.delivery_zones where state = 'Lagos' and location_id is null`)
  },
  unrestrict: (variant: string): void => { sql(`delete from public.variant_restrictions where variant_id = '${variant}'`) },
  addToCart: (distributorId: string, variant: string, qty: number): void => { sql(`insert into public.carts (distributor_id) values ('${distributorId}') on conflict do nothing; insert into public.cart_items (cart_id, variant_id, qty) select id, '${variant}', ${String(qty)} from public.carts where distributor_id = '${distributorId}'`) },
  addProduct: (name: string, category: string): string => {
    afterTest(() => { removeOrHide(category) })
    return sql(`insert into public.products (name, category, description, active) values ('${name}', '${category}', 'TEST', true) returning id`).split('\n')[0] ?? ''
  },
  addVariant: (product: string, label: string, kobo: number): string => {
    const variant = sql(`insert into public.product_variants (product_id, label, ordering_unit, units_per_ordering_unit, available, min_qty, qty_increment) values ('${product}', '${label}', 'carton', 12, true, 1, 1) returning id`).split('\n')[0] ?? ''
    sql(`insert into public.variant_prices (variant_id, price_kobo) values ('${variant}', ${String(kobo)}); insert into public.variant_mm_prices (variant_id, price_kobo) values ('${variant}', ${String(kobo)})`)
    return variant
  },
  dropSmPriceAfter: (variant: string): void => { afterTest(() => { sql(`delete from public.variant_sm_prices where variant_id = '${variant}'`) }) },
  retireAfter: (name: string): void => { afterTest(() => { sql(`update public.products set active = false, name = name || ' (old)' where name = '${name}'`) }) },
  variantAvailable: (name: string): string => sql(`select v.available from public.product_variants v join public.products p on p.id = v.product_id where p.name = '${name}'`),
  restrictions: (name: string): string => sql(`select count(*) from public.variant_restrictions r join public.product_variants v on v.id = r.variant_id join public.products p on p.id = v.product_id where p.name = '${name}'`),
  prices: (name: string): string => sql(`select concat_ws(' ', (select price_kobo from public.variant_prices x where x.variant_id = v.id), (select price_kobo from public.variant_mm_prices x where x.variant_id = v.id), (select price_kobo from public.variant_sm_prices x where x.variant_id = v.id)) from public.product_variants v join public.products p on p.id = v.product_id where p.name = '${name}'`),
  shown: (name: string): string => sql(`select active from public.products where name = '${name}'`),
  productName: (id: string): string => sql(`select name from public.products where id = '${id}'`),
  imagePath: (id: string): string => sql(`select image_path from public.products where id = '${id}'`),
  hasImage: (id: string): string => sql(`select image_path is not null from public.products where id = '${id}'`),
  moveTo: (distributorId: string, state: string, city?: string): void => { sql(`update public.distributors set location_id = (select min(id) from public.locations where state = '${state}'${city === undefined ? '' : ` and city_lga = '${city}'`}) where id = '${distributorId}'`) },
} as const
