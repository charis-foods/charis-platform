import { handle } from './handler.ts'

Deno.serve((request) => handle(request, { env: (name) => Deno.env.get(name), timeoutMs: 10_000 }))
