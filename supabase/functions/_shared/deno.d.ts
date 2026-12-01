declare namespace Deno {
  const env: { get(name: string): string | undefined }
  function readFile(path: URL): Promise<Uint8Array>
  function serve(handler: (request: Request) => Promise<Response>): unknown
}
