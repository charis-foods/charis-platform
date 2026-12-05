import { z } from 'zod'

const envSchema = z.object({ VITE_SUPABASE_URL: z.url(), VITE_SUPABASE_ANON_KEY: z.string().min(1) })

const count = z.number()
const text = z.string()
const maybe = text.nullish()

const townRow = z.object({ state: text, state_slug: text, town: text, town_slug: text, count })
const stateRow = z.object({ state: text, state_slug: text, count })
const areaRow = z.object({ area: text, area_slug: text, count })
const shopRow = z.object({ name: text, branch_label: maybe, area: maybe, town: text, state: text, state_slug: text })

const placesSchema = z.object({ towns: z.array(townRow), states: z.array(stateRow), areas: z.array(areaRow), shops: z.array(shopRow) })

const option = z.object({
  kind: z.enum(['town', 'state', 'area', 'name']),
  town: maybe, town_slug: maybe, state: maybe, state_slug: maybe, area: maybe, area_slug: maybe, name: maybe, count,
})

const placeSchema = z.object({
  state: maybe, state_slug: maybe, town: maybe, town_slug: maybe, area: maybe, area_slug: maybe, name: maybe, text: maybe,
  same_name: z.boolean().nullish(), options: z.array(option).nullish(),
})

const outletSchema = z.object({
  name: text, branch_label: maybe, type: text, type_slug: text, description: maybe, area: maybe, address: text,
  town: text, town_slug: text, state: text, state_slug: text, phone: maybe, whatsapp: maybe, email: maybe, web_url: maybe,
  products: z.array(text),
})

const searchSchema = z.object({
  kind: z.enum(['all', 'town', 'state', 'area', 'name', 'none', 'choose']),
  place: placeSchema,
  fallback: z.boolean(),
  total: count,
  outlets: z.array(outletSchema),
  type_counts: z.array(z.object({ slug: text, name: text, count })),
  product_counts: z.array(z.object({ id: text, name: text, count })),
})

export type Places = z.infer<typeof placesSchema>
export type Outlet = z.infer<typeof outletSchema>
export type SearchResult = z.infer<typeof searchSchema>
export type Option = z.infer<typeof option>
export type SearchParams = Readonly<Record<'q' | 'state' | 'town' | 'name' | 'area' | 'type' | 'product', string>>

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

const errorBody = z.object({ message: z.string() })

const call = async <S extends z.ZodType>(name: string, params: Readonly<Record<string, string>>, schema: S): Promise<z.infer<S>> => {
  const env = envSchema.safeParse(import.meta.env)
  if (!env.success) throw new ApiError('not_configured', 0)
  const query = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) if (v !== '') query.set(k, v)
  const reply = await fetch(`${env.data.VITE_SUPABASE_URL}/rest/v1/rpc/${name}?${query.toString()}`, { headers: { apikey: env.data.VITE_SUPABASE_ANON_KEY } })
  const body: unknown = await reply.json().catch(() => null)
  if (!reply.ok) {
    const parsed = errorBody.safeParse(body)
    throw new ApiError(parsed.success ? parsed.data.message : 'failed', reply.status)
  }
  return schema.parse(body)
}

export const places = (q?: string): Promise<Places> => call('outlet_places', q === undefined ? {} : { q }, placesSchema)

export const search = (params: SearchParams): Promise<SearchResult> => call('search_outlets', params, searchSchema)

export const isRefusedText = (error: unknown): boolean => error instanceof ApiError && error.status === 400 && error.message === 'invalid_fields'

export const phoneShown = (e164: string): string => `0${e164.slice(4, 7)} ${e164.slice(7, 10)} ${e164.slice(10)}`

export const directions = (outlet: Outlet): string =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    [outlet.name, outlet.branch_label, outlet.address, outlet.area, outlet.town, outlet.state].filter((part): part is string => typeof part === 'string' && part !== '').join(', '),
  )}`

export const whatsapp = (e164: string): string => `https://wa.me/${e164.replace('+', '')}`

export const siteName = (url: string): string => {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '')
    if (host.endsWith('facebook.com')) return 'Facebook'
    if (host.endsWith('instagram.com')) return 'Instagram'
    return 'Website'
  } catch {
    return 'Website'
  }
}
