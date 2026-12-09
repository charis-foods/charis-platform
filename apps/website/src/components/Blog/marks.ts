export type Inner = Readonly<{ type: 'text'; text: string }> | Readonly<{ type: 'link'; text: string; href: string; internal: boolean }>
export type Run = Inner | Readonly<{ type: 'bold' | 'italic'; runs: readonly Inner[] }>
export type Block =
  | Readonly<{ type: 'heading' | 'subheading' | 'paragraph' | 'quote'; runs: readonly Run[] }>
  | Readonly<{ type: 'list' | 'numbered'; items: readonly (readonly Run[])[] }>
  | Readonly<{ type: 'picture'; path: string; alt: string }>

const pictureLine = /^[ \t]*!\[([^\]\n]*)\]\(([^)\s]+)\)[ \t]*$/
const pictureLines = /^[ \t]*!\[([^\]\n]*)\]\(([^)\s]+)\)[ \t]*$/gm
const linkMarks = /\[([^\]\n]+)\]\(([^)\s]+)\)/g
const ourSite = /^https:\/\/(www\.)?foodsfromcharis\.com([/?#]|$)/

export const contactLink = (address: string): boolean => {
  const host = /^[A-Za-z]+:\/\/([^/?#]*)/.exec(address)?.[1] ?? ''
  return /^https:\/\//i.test(address) && (host.includes('@') || /(^|\.)(wa\.me|wa\.link|whatsapp\.com)$/.test(host.toLowerCase().replace(/:[0-9]*$/, '').replace(/\.+$/, '')))
}

export const linkOk = (address: string): boolean =>
  (/^https:\/\/[^\s()<>"'\\]+$/.test(address) && !contactLink(address)) || /^\/(?![/\\])[^\s()<>"'\\]*$/.test(address)

export const pictureOk = (path: string): boolean => /^posts\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png)$/.test(path)

export const isInternal = (address: string): boolean => address.startsWith('/') || ourSite.test(address)

export const cleanText = (text: string): string => text.replace(/\r\n/g, '\n').trim()

export const visibleText = (body: string): string =>
  body.replace(pictureLines, '$1').replace(/^(### |## |- |> |\d+\. )/gm, '').replace(linkMarks, '$1').replaceAll('*', '')

export const wordCount = (body: string): number => visibleText(body).match(/\S+/g)?.length ?? 0

export const readMinutes = (body: string): number => Math.max(1, Math.ceil(wordCount(body) / 200))

export const pictureCount = (body: string): number => body.match(pictureLines)?.length ?? 0

const nextOf = (text: string, hit: (c: string) => boolean): Int32Array => {
  const next = new Int32Array(text.length + 1).fill(text.length)
  let found = text.length
  for (let i = text.length - 1; i >= 0; i -= 1) {
    if (hit(text.charAt(i))) found = i
    next[i] = found
  }
  return next
}

type Finder = Readonly<{ close: Int32Array; line: Int32Array; paren: Int32Array; space: Int32Array; star: Int32Array }>

const finder = (text: string): Finder => ({
  close: nextOf(text, (c) => c === ']'),
  line: nextOf(text, (c) => c === '\n'),
  paren: nextOf(text, (c) => c === ')'),
  space: nextOf(text, (c) => /\s/.test(c)),
  star: nextOf(text, (c) => c === '*'),
})

const at = (list: Int32Array, i: number): number => Number(list[i])

const linkAt = (text: string, find: Finder, i: number): Readonly<{ words: string; href: string; end: number }> | null => {
  const close = at(find.close, i + 1)
  if (close === i + 1 || close >= text.length || at(find.line, i + 1) < close || text.charAt(close + 1) !== '(') return null
  const paren = at(find.paren, close + 2)
  if (paren === close + 2 || paren >= text.length || at(find.space, close + 2) < paren) return null
  return { words: text.slice(i + 1, close), href: text.slice(close + 2, paren), end: paren + 1 }
}

function inline(text: string, marks: true): Run[]
function inline(text: string, marks: false): Inner[]
function inline(text: string, marks: boolean): Run[] {
  const runs: Run[] = []
  const find = finder(text)
  let plain = ''
  const flush = (): void => {
    if (plain !== '') runs.push({ type: 'text', text: plain })
    plain = ''
  }
  let i = 0
  while (i < text.length) {
    const c = text.charAt(i)
    const link = c === '[' ? linkAt(text, find, i) : null
    if (link !== null) {
      if (linkOk(link.href)) {
        flush()
        runs.push({ type: 'link', text: link.words, href: link.href, internal: isInternal(link.href) })
      } else plain += link.words
      i = link.end
      continue
    }
    if (marks && c === '*') {
      const size = text.charAt(i + 1) === '*' ? 2 : 1
      const start = i + size
      const end = at(find.star, start)
      if (end > start && end < text.length && at(find.line, start) > end && (size === 1 || text.charAt(end + 1) === '*')) {
        flush()
        runs.push({ type: size === 2 ? 'bold' : 'italic', runs: inline(text.slice(start, end), false) })
        i = end + size
        continue
      }
    }
    plain += c
    i += 1
  }
  flush()
  return runs
}

type Open = Readonly<{ type: 'paragraph' | 'quote' | 'list' | 'numbered'; lines: string[] }>

const lineKind = (line: string): Readonly<{ type: 'heading' | 'subheading' | 'list' | 'numbered' | 'quote' | 'paragraph'; rest: string }> => {
  if (line.startsWith('## ')) return { type: 'heading', rest: line.slice(3) }
  if (line.startsWith('### ')) return { type: 'subheading', rest: line.slice(4) }
  if (line.startsWith('- ')) return { type: 'list', rest: line.slice(2) }
  const numbered = /^[0-9]+\. /.exec(line)
  if (numbered !== null) return { type: 'numbered', rest: line.slice(numbered[0].length) }
  if (line.startsWith('> ')) return { type: 'quote', rest: line.slice(2) }
  return { type: 'paragraph', rest: line }
}

export const readMarks = (body: string): readonly Block[] => {
  const blocks: Block[] = []
  const held: { open: Open | null } = { open: null }
  const close = (): void => {
    const open = held.open
    if (open === null) return
    if (open.type === 'list' || open.type === 'numbered') blocks.push({ type: open.type, items: open.lines.map((line) => inline(line, true)) })
    else blocks.push({ type: open.type, runs: inline(open.lines.join('\n'), true) })
    held.open = null
  }
  for (const line of body.replace(/\r\n/g, '\n').split('\n')) {
    const picture = pictureLine.exec(line)
    if (line.trim() === '' || picture !== null) {
      close()
      const [, alt = '', path = ''] = picture ?? []
      if (picture !== null && pictureOk(path)) blocks.push({ type: 'picture', path, alt })
      continue
    }
    const kind = lineKind(line)
    if (kind.type === 'heading' || kind.type === 'subheading') {
      close()
      blocks.push({ type: kind.type, runs: inline(kind.rest, true) })
      continue
    }
    if (held.open?.type !== kind.type) close()
    const open: Open = held.open ?? { type: kind.type, lines: [] }
    held.open = open
    open.lines.push(kind.rest)
  }
  close()
  return blocks
}

const hostOf = (address: string): string => address.slice('https://'.length).split(/[/?#]/, 1).join('')

export const inAppPath = (address: string): string => address.startsWith('/') ? address : address.slice('https://'.length + hostOf(address).length) || '/'

export const servedByWorker = (address: string): boolean => /\.xml$/i.test(inAppPath(address).split(/[?#]/, 1).join(''))
