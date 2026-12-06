import { z } from 'zod'
import { callDatabase, download, parseJson, readServer, readToken, reply, type Env } from '../_shared/server.ts'

export type Dependencies = Readonly<{ env: Env; timeoutMs: number }>

const requestSchema = z.object({ id: z.uuid() })
const fileSchema = z.object({ storage_path: z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\/[0-9a-f-]{36}$/), mime_type: z.enum(['application/pdf', 'image/jpeg', 'image/png']) })

export const handle = async (request: Request, { env, timeoutMs }: Dependencies): Promise<Response> => {
  const server = readServer(env)
  if (server === null) return reply(request, null, 500)
  if (request.method === 'OPTIONS') return reply(request, server, 204)
  const token = readToken(request)
  if (request.method !== 'POST' || token === null) return reply(request, server, 401)
  const body = requestSchema.safeParse(parseJson(await request.text()))
  if (!body.success) return reply(request, server, 400)
  try {
    const allowed = await callDatabase(server, { name: 'can_read_record_file', args: { file_id: body.data.id }, token }, timeoutMs)
    if (allowed !== true) return reply(request, server, 403)
    const file = fileSchema.parse(await callDatabase(server, { name: 'record_file', args: { file_id: body.data.id } }, timeoutMs))
    const bytes = await download(server, 'records', file.storage_path, timeoutMs)
    return bytes === null ? reply(request, server, 404) : reply(request, server, 200, bytes, { 'content-type': file.mime_type })
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'get-record-file stopped')
    return reply(request, server, 500)
  }
}
