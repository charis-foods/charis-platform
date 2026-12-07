import { useRef, useState, type KeyboardEvent, type ReactElement, type RefObject } from 'react'
import { BiBold, BiImageAdd, BiItalic, BiLink, BiListOl, BiListUl, BiSolidQuoteAltLeft } from 'react-icons/bi'
import { Field } from '@charis/shared/components/Field'
import { TextInput } from '../ui/Inputs'
import { errorWords } from './data'
import { contactLink, linkOk, pictureCount } from './marks'
import { addPicture, pictureTypes } from './pictures'

type Edit = Readonly<{ text: string; start: number; end: number }>

const lineStart = (text: string, at: number): number => text.lastIndexOf('\n', at - 1) + 1
const lineEnd = (text: string, at: number): number => {
  const end = text.indexOf('\n', at)
  return end === -1 ? text.length : end
}

const prefixLines = (edit: Edit, mark: (n: number) => string): Edit => {
  const from = lineStart(edit.text, edit.start)
  const to = lineEnd(edit.text, Math.max(edit.start, edit.end - (edit.end > edit.start ? 1 : 0)))
  const lines = edit.text.slice(from, to).split('\n').map((line, i) => `${mark(i + 1)}${line.replace(/^(#{2,3} |- |[0-9]+\. |> )/, '')}`)
  const changed = lines.join('\n')
  return { text: edit.text.slice(0, from) + changed + edit.text.slice(to), start: from, end: from + changed.length }
}

const wrap = (edit: Edit, mark: string, empty: string): Edit => {
  const chosen = edit.text.slice(edit.start, edit.end) || empty
  return { text: `${edit.text.slice(0, edit.start)}${mark}${chosen}${mark}${edit.text.slice(edit.end)}`, start: edit.start + mark.length, end: edit.start + mark.length + chosen.length }
}

const ownLine = (edit: Edit, line: string): Edit => {
  const before = edit.text.slice(0, edit.start)
  const after = edit.text.slice(edit.end)
  const head = before === '' || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n'
  const tail = after.startsWith('\n\n') ? '' : after.startsWith('\n') ? '\n' : '\n\n'
  const text = `${before}${head}${line}${tail}${after}`
  const at = before.length + head.length + line.length
  return { text, start: at, end: at }
}

type Props = Readonly<{ area: RefObject<HTMLTextAreaElement | null>; body: string; change: (body: string) => void; disabled: boolean }>

export const Toolbar = ({ area, body, change, disabled }: Props): ReactElement => {
  const bar = useRef<HTMLDivElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const [asking, setAsking] = useState<'link' | 'picture' | null>(null)
  const [address, setAddress] = useState('')
  const [addressError, setAddressError] = useState<string | undefined>(undefined)
  const [picture, setPicture] = useState<string | null>(null)
  const [description, setDescription] = useState('')
  const [describeError, setDescribeError] = useState<string | undefined>(undefined)
  const [said, setSaid] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const now = (): Edit => {
    const box = area.current
    return box === null ? { text: body, start: body.length, end: body.length } : { text: body, start: box.selectionStart, end: box.selectionEnd }
  }
  const apply = (edit: Edit): void => {
    change(edit.text)
    requestAnimationFrame(() => {
      const box = area.current
      if (box === null) return
      box.focus()
      box.setSelectionRange(edit.start, edit.end)
    })
  }
  const tools: readonly (readonly [string, ReactElement, () => void])[] = [
    ['Heading', <span key="h" aria-hidden className="blog-tool-text">H2</span>, () => { apply(prefixLines(now(), () => '## ')) }],
    ['Small heading', <span key="s" aria-hidden className="blog-tool-text">H3</span>, () => { apply(prefixLines(now(), () => '### ')) }],
    ['Bold', <BiBold key="b" aria-hidden size={22} />, () => { apply(wrap(now(), '**', 'bold words')) }],
    ['Italic', <BiItalic key="i" aria-hidden size={22} />, () => { apply(wrap(now(), '*', 'slanted words')) }],
    ['List', <BiListUl key="l" aria-hidden size={22} />, () => { apply(prefixLines(now(), () => '- ')) }],
    ['Numbered list', <BiListOl key="n" aria-hidden size={22} />, () => { apply(prefixLines(now(), (n) => `${String(n)}. `)) }],
    ['Quote', <BiSolidQuoteAltLeft key="q" aria-hidden size={22} />, () => { apply(prefixLines(now(), () => '> ')) }],
    ['Link', <BiLink key="k" aria-hidden size={22} />, () => { setAddress(''); setAddressError(undefined); setSaid(null); setAsking('link') }],
    ['Picture', <BiImageAdd key="p" aria-hidden size={22} />, () => {
      setSaid(null)
      if (pictureCount(body) >= 10) { setSaid('A post can have up to 10 pictures.'); return }
      file.current?.click()
    }],
  ]
  const move = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return
    const buttons = Array.from(bar.current?.querySelectorAll('button') ?? [])
    const index = buttons.findIndex((b) => b === document.activeElement)
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length
    event.preventDefault()
    buttons[next]?.focus()
  }
  const [focus, setFocus] = useState(0)
  const pick = async (chosen: File | undefined): Promise<void> => {
    if (chosen === undefined) return
    setLoading(true)
    const added = await addPicture(chosen, { cover: false })
    setLoading(false)
    if (!added.ok) { setSaid(added.words); return }
    setPicture(added.path)
    setDescription('')
    setAsking('picture')
  }
  const addLink = (): void => {
    const trimmed = address.trim().replace(/^[A-Za-z][A-Za-z0-9+.-]*:/, (scheme) => scheme.toLowerCase())
    if (!linkOk(trimmed)) { setAddressError(errorWords('body', contactLink(trimmed) ? 'contact_link' : 'bad_link')); return }
    const at = now()
    const words = body.slice(at.start, at.end).replace(/[[\]\n]/g, ' ') || 'link words'
    apply({ text: `${body.slice(0, at.start)}[${words}](${trimmed})${body.slice(at.end)}`, start: at.start + 1, end: at.start + 1 + words.length })
    setAsking(null)
  }
  const addMark = (): void => {
    if (picture === null) return
    if (description.trim().length < 3) { setDescribeError('Describe the picture in 3 or more characters.'); return }
    setDescribeError(undefined)
    const at = now()
    apply(ownLine({ text: body, start: at.end, end: at.end }, `![${description.trim().replace(/[[\]\n]/g, ' ')}](${picture})`))
    setPicture(null)
    setAsking(null)
  }
  return (
    <div className="blog-tools">
      <div ref={bar} className="blog-toolbar" role="toolbar" aria-label="Marks" onKeyDown={move}>
        {tools.map(([name, icon, run], i) => (
          <button key={name} type="button" className="blog-tool" aria-label={name} title={name} disabled={disabled || loading} tabIndex={i === focus ? 0 : -1} onFocus={() => { setFocus(i) }} onClick={run}>{icon}</button>
        ))}
      </div>
      <input ref={file} className="visually-hidden" type="file" accept={pictureTypes} tabIndex={-1} aria-label="Choose a picture for the post" onChange={(event) => { const chosen = event.target.files?.[0]; event.target.value = ''; void pick(chosen) }} />
      {loading && <p role="status" className="muted">Shrinking and uploading the picture…</p>}
      {said !== null && <p className="field-error" role="alert">{said}</p>}
      {asking === 'link' && (
        <div className="blog-ask">
          <Field label="Link address" help="Starts with https:// or is a page on our website, such as /where." error={addressError}>
            {(props) => <input {...props} type="text" inputMode="url" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={address} onChange={(event) => { setAddress(event.target.value) }} />}
          </Field>
          <div className="actions">
            <button type="button" className="button" onClick={addLink}>Add link</button>
            <button type="button" className="button button-secondary" onClick={() => { setAsking(null) }}>Cancel</button>
          </div>
        </div>
      )}
      {asking === 'picture' && picture !== null && (
        <div className="blog-ask">
          <TextInput label="Describe this picture" help={"For people who can't see it. For example, \"A bowl of oats on a table\"."} value={description} change={setDescription} error={describeError} />
          <div className="actions">
            <button type="button" className="button" onClick={addMark}>Add picture</button>
            <button type="button" className="button button-secondary" onClick={() => { setPicture(null); setAsking(null) }}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  )
}
