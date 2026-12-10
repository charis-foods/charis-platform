export type PostMeta = Readonly<{
  slug: string
  title: string
  summary: string
  cover_path: string
}>

export type AuthorMeta = Readonly<{
  slug: string
  name: string
  bio: string
  photo_path: string | null
}>

export type SlugRow = Readonly<{
  slug: string
  title: string
  summary: string
  published_at: string
  updated_at: string
  author_slug: string
  author_name: string
}>

export type Sites = Readonly<{ siteUrl: string; supabaseUrl: string }>

export const homeTitle = 'The Charis Blog | Charis Foods'
export const homeDescription = 'Breakfast ideas, how our foods are made, and news from our kitchen in Port Harcourt.'

export const realPages: readonly string[] = ['/', '/about', '/where', '/contact', '/distributors', '/supermarkets', '/product/syrup', '/product/grain', '/product/meal', '/product/oats', '/product/date']

const escapeMarkup = (text: string, apostrophe: string): string =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", apostrophe)

export const escapeHtml = (text: string): string => escapeMarkup(text, '&#39;')

export const escapeXml = (text: string): string => escapeMarkup(text, '&apos;')

export const pictureUrl = (supabaseUrl: string, path: string): string => `${supabaseUrl}/storage/v1/object/public/blog-images/${path}`

type Tags = Readonly<{ title: string; description: string; url: string; ogTitle: string; image: string; type: 'article' | 'profile' | 'website' }>

const tagsHtml = (tags: Tags): string => {
  const meta = (attr: 'name' | 'property', key: string, value: string): string => `<meta ${attr}="${key}" content="${escapeHtml(value)}">`
  return [
    `<title>${escapeHtml(tags.title)}</title>`,
    meta('name', 'description', tags.description),
    `<link rel="canonical" href="${escapeHtml(tags.url)}">`,
    meta('property', 'og:title', tags.ogTitle),
    meta('property', 'og:description', tags.description),
    meta('property', 'og:image', tags.image),
    meta('property', 'og:url', tags.url),
    meta('property', 'og:type', tags.type),
    meta('property', 'og:site_name', 'Charis Foods'),
    meta('name', 'twitter:card', 'summary_large_image'),
  ].join('')
}

const logo = (siteUrl: string): string => `${siteUrl}/logo512.png`

export const homeTags = ({ siteUrl }: Sites): string =>
  tagsHtml({ title: homeTitle, description: homeDescription, url: `${siteUrl}/blog`, ogTitle: 'The Charis Blog', image: logo(siteUrl), type: 'website' })

export const postTags = (post: PostMeta, { siteUrl, supabaseUrl }: Sites): string =>
  tagsHtml({
    title: `${post.title} | Charis Foods`,
    description: post.summary,
    url: `${siteUrl}/blog/${post.slug}`,
    ogTitle: post.title,
    image: pictureUrl(supabaseUrl, post.cover_path.replace(/\.(jpg|png)$/, '-card.$1')),
    type: 'article',
  })

export const authorDescription = (author: AuthorMeta): string => author.bio.trim() === '' ? `Posts by ${author.name} on the Charis Blog.` : author.bio

export const authorTags = (author: AuthorMeta, { siteUrl, supabaseUrl }: Sites): string =>
  tagsHtml({
    title: `${author.name} | Charis Foods`,
    description: authorDescription(author),
    url: `${siteUrl}/blog/author/${author.slug}`,
    ogTitle: author.name,
    image: author.photo_path === null ? logo(siteUrl) : pictureUrl(supabaseUrl, author.photo_path),
    type: 'profile',
  })

const day = (stamp: string): string => new Date(stamp).toISOString().slice(0, 10)

export const sitemapXml = (rows: readonly SlugRow[], siteUrl: string): string => {
  const authors = [...new Set(rows.map((row) => row.author_slug))]
  const plain = [...realPages, '/blog'].map((path) => ({ loc: `${siteUrl}${path}`, lastmod: null }))
  const posts = rows.map((row) => ({ loc: `${siteUrl}/blog/${row.slug}`, lastmod: day(row.updated_at) }))
  const people = authors.map((slug) => ({ loc: `${siteUrl}/blog/author/${slug}`, lastmod: null }))
  const urls = [...plain, ...posts, ...people].map(({ loc, lastmod }) =>
    `<url><loc>${escapeXml(loc)}</loc>${lastmod === null ? '' : `<lastmod>${lastmod}</lastmod>`}</url>`)
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
}

export const rssLimit = 20

export const rssXml = (rows: readonly SlugRow[], siteUrl: string): string => {
  const items = rows.slice(0, rssLimit).map((row) => {
    const link = escapeXml(`${siteUrl}/blog/${row.slug}`)
    return `<item><title>${escapeXml(row.title)}</title><link>${link}</link><guid isPermaLink="true">${link}</guid>`
      + `<description>${escapeXml(row.summary)}</description><dc:creator>${escapeXml(row.author_name)}</dc:creator>`
      + `<pubDate>${new Date(row.published_at).toUTCString()}</pubDate></item>`
  })
  const newest = rows[0]
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">\n<channel>`
    + `<title>The Charis Blog</title><link>${escapeXml(`${siteUrl}/blog`)}</link><description>${escapeXml(homeDescription)}</description><language>en</language>`
    + `<atom:link href="${escapeXml(`${siteUrl}/blog/rss.xml`)}" rel="self" type="application/rss+xml"/>`
    + (newest === undefined ? '' : `<lastBuildDate>${new Date(newest.published_at).toUTCString()}</lastBuildDate>`)
    + `\n${items.join('\n')}\n</channel>\n</rss>\n`
}
