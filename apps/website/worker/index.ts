import { decide } from './decide.ts'

const marked = (response: Response): Response => {
  const copy = new Response(response.body, response)
  copy.headers.set('x-charis-worker', '1')
  return copy
}

const page = async (request: Request, env: Env, status: 200 | 404, cache: string, tags: string | null): Promise<Response> => {
  const built = await env.ASSETS.fetch(new Request(new URL('/', request.url)))
  const body = tags === null
    ? built.body
    : new HTMLRewriter()
      .on('title', { element: (element) => { element.remove() } })
      .on('meta[name="description"]', { element: (element) => { element.remove() } })
      .on('head', { element: (element) => { element.append(tags, { html: true }) } })
      .transform(built).body
  const headers = new Headers(built.headers)
  for (const name of ['etag', 'content-length', 'last-modified']) headers.delete(name)
  headers.set('cache-control', cache)
  headers.set('x-charis-worker', '1')
  return new Response(body, { status, headers })
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const decision = await decide(request, {
      vars: env,
      fetch: (url, init) => fetch(url, init),
      log: (line) => { console.error(line) },
    })
    switch (decision.kind) {
      case 'assets':
        return marked(await env.ASSETS.fetch(request))
      case 'xml':
        return marked(decision.response)
      case 'page':
        return page(request, env, decision.status, decision.cache, decision.tags)
    }
  },
} satisfies ExportedHandler<Env>
