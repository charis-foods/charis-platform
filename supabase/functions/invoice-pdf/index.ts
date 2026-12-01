import { handle } from './handler.ts'

const read = (name: string): Promise<Uint8Array> => Deno.readFile(new URL(name, import.meta.url))

Deno.serve((request) => handle(request, {
  env: (name) => Deno.env.get(name),
  timeoutMs: 20_000,
  assets: async () => {
    const [regular, bold, logo] = await Promise.all([read('./Nunito-Regular.ttf'), read('./Nunito-Bold.ttf'), read('./CharisLogo.png')])
    return { regular, bold, logo }
  },
}))
