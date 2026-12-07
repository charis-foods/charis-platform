export type TextRun = Readonly<{ type: 'text'; text: string }>
export type LinkRun = Readonly<{ type: 'link'; text: string; href: string; internal: boolean }>
export type InnerRun = TextRun | LinkRun
export type Run = InnerRun | Readonly<{ type: 'bold' | 'italic'; runs: readonly InnerRun[] }>

export type Block =
  | Readonly<{ type: 'heading' | 'subheading' | 'paragraph' | 'quote'; runs: readonly Run[] }>
  | Readonly<{ type: 'list' | 'numbered'; items: readonly (readonly Run[])[] }>
  | Readonly<{ type: 'picture'; path: string; alt: string }>

const pictureLine = /^[ \t]*!\[([^\]\n]*)\]\(([^)\s]+)\)[ \t]*$/
const linkMark = /\[([^\]\n]+)\]\(([^)\s]+)\)/g
const pictureShape = /^posts\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png)$/
const outsideShape = /^https:\/\/[^\s()<>"'\\]+$/
const sitePath = /^\/(?![/\\])[^\s()<>"'\\]*$/
const contactHost = /(^|\.)(wa\.me|wa\.link|whatsapp\.com)$/
const ownHosts = new Set(['foodsfromcharis.com', 'www.foodsfromcharis.com'])

export const pictureOk = (address: string): boolean => pictureShape.test(address)

export const contactLink = (address: string): boolean => {
  if (!/^https:\/\//i.test(address)) return false
  const host = address.slice('https://'.length).split(/[/?#]/, 1).join('')
  return host.includes('@') || contactHost.test(host.toLowerCase().replace(/:[0-9]*$/, '').replace(/\.+$/, ''))
}

export const linkOk = (address: string): boolean => (outsideShape.test(address) && !contactLink(address)) || sitePath.test(address)

const hostOf = (address: string): string => address.slice('https://'.length).split(/[/?#]/, 1).join('')

export const isInternal = (address: string): boolean => address.startsWith('/') || ownHosts.has(hostOf(address))

export const servedByWorker = (address: string): boolean => /\.xml$/i.test(inAppPath(address).split(/[?#]/, 1).join(''))

export const inAppPath = (address: string): string => address.startsWith('/') ? address : address.slice('https://'.length + hostOf(address).length) || '/'

type Finder = Readonly<{ next: (token: string, from: number) => number; space: (from: number) => number }>

const finder = (text: string): Finder => {
  const seen = new Map<string, readonly [number, number]>()
  const spaces = new Int32Array(text.length + 1).fill(-1)
  let next = -1
  for (let i = text.length - 1; i >= 0; i -= 1) {
    if (/\s/.test(text.charAt(i))) next = i
    spaces[i] = next
  }
  return {
    next: (token, from) => {
      const last = seen.get(token)
      if (last !== undefined && last[0] <= from && (last[1] === -1 || last[1] >= from)) return last[1]
      const at = text.indexOf(token, from)
      seen.set(token, [from, at])
      return at
    },
    space: (from) => Number(spaces[from]),
  }
}

type Link = Readonly<{ words: string; address: string; end: number }>

const readLink = (text: string, at: number, find: Finder): Link | null => {
  const close = find.next(']', at + 1)
  if (close <= at + 1 || text[close + 1] !== '(') return null
  const line = find.next('\n', at + 1)
  if (line !== -1 && line < close) return null
  const end = find.next(')', close + 2)
  if (end <= close + 2) return null
  const space = find.space(close + 2)
  if (space !== -1 && space < end) return null
  return { words: text.slice(at + 1, close), address: text.slice(close + 2, end), end: end + 1 }
}

const addInner = (runs: InnerRun[], run: InnerRun): void => {
  const last = runs.at(-1)
  if (run.type === 'text' && last?.type === 'text') runs[runs.length - 1] = { type: 'text', text: last.text + run.text }
  else runs.push(run)
}

const linkRun = (link: Link): InnerRun => linkOk(link.address)
  ? { type: 'link', text: link.words, href: link.address, internal: isInternal(link.address) }
  : { type: 'text', text: link.words }

const inner = (text: string): InnerRun[] => {
  const runs: InnerRun[] = []
  const find = finder(text)
  let plain = ''
  let i = 0
  const flush = (): void => {
    if (plain !== '') addInner(runs, { type: 'text', text: plain })
    plain = ''
  }
  while (i < text.length) {
    const link = text[i] === '[' ? readLink(text, i, find) : null
    if (link === null) {
      plain += text.charAt(i)
      i += 1
      continue
    }
    flush()
    addInner(runs, linkRun(link))
    i = link.end
  }
  flush()
  return runs
}

const between = (at: number, end: number): boolean => at !== -1 && at < end

const plainBetween = (find: Finder, from: number, end: number): boolean => !between(find.next('\n', from), end)

export const runsOf = (text: string): Run[] => {
  const runs: Run[] = []
  const find = finder(text)
  let start = 0
  let i = 0
  const flush = (to: number): void => {
    if (to > start) runs.push(...inner(text.slice(start, to)))
  }
  while (i < text.length) {
    if (text.startsWith('**', i)) {
      const close = find.next('**', i + 2)
      if (close > i + 2 && plainBetween(find, i + 2, close) && !between(find.next('*', i + 2), close)) {
        flush(i)
        runs.push({ type: 'bold', runs: inner(text.slice(i + 2, close)) })
        i = close + 2
        start = i
        continue
      }
    } else if (text[i] === '*') {
      const close = find.next('*', i + 1)
      if (close > i + 1 && plainBetween(find, i + 1, close)) {
        flush(i)
        runs.push({ type: 'italic', runs: inner(text.slice(i + 1, close)) })
        i = close + 1
        start = i
        continue
      }
    } else if (text[i] === '[') {
      const link = readLink(text, i, find)
      if (link !== null) {
        i = link.end
        continue
      }
    }
    i += 1
  }
  flush(text.length)
  return runs
}

type Grouped = 'paragraph' | 'quote' | 'list' | 'numbered'
type Line =
  | Readonly<{ kind: 'blank' }>
  | Readonly<{ kind: 'heading' | 'subheading' | Grouped; text: string }>
  | Readonly<{ kind: 'picture'; alt: string; path: string }>

const prefixes = [['## ', 'heading'], ['### ', 'subheading'], ['- ', 'list'], ['> ', 'quote']] as const

const lineOf = (line: string): Line => {
  if (line.trim() === '') return { kind: 'blank' }
  for (const [mark, kind] of prefixes) if (line.startsWith(mark)) return { kind, text: line.slice(mark.length) }
  const number = /^\d+\. /.exec(line)
  if (number !== null) return { kind: 'numbered', text: line.slice(number[0].length) }
  const picture = pictureLine.exec(line)
  if (picture !== null) return { kind: 'picture', alt: String(picture[1]), path: String(picture[2]) }
  return { kind: 'paragraph', text: line }
}

type Open = { kind: Grouped; lines: string[] }

const blockOf = (open: Open): Block => open.kind === 'list' || open.kind === 'numbered'
  ? { type: open.kind, items: open.lines.map(runsOf) }
  : { type: open.kind, runs: runsOf(open.lines.join('\n')) }

export const readMarks = (body: string): Block[] => {
  const blocks: Block[] = []
  let open: Open | null = null
  for (const text of body.split(/\r?\n/)) {
    const line = lineOf(text)
    if (open !== null && line.kind === open.kind && 'text' in line) {
      open.lines.push(line.text)
      continue
    }
    if (open !== null) blocks.push(blockOf(open))
    open = null
    if (line.kind === 'heading' || line.kind === 'subheading') blocks.push({ type: line.kind, runs: runsOf(line.text) })
    else if (line.kind === 'picture') {
      if (pictureOk(line.path)) blocks.push({ type: 'picture', path: line.path, alt: line.alt })
    } else if (line.kind !== 'blank') open = { kind: line.kind, lines: [line.text] }
  }
  if (open !== null) blocks.push(blockOf(open))
  return blocks
}

export const visibleText = (body: string): string =>
  body.split('\n').map((line) => line.replace(pictureLine, '$1').replace(/^(### |## |- |> |\d+\. )/, '')).join('\n').replace(linkMark, '$1').replaceAll('*', '')

export const readMinutes = (body: string): number => Math.max(1, Math.ceil((visibleText(body).match(/\S+/g) ?? []).length / 200))
