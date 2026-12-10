import { useState, type ReactElement } from 'react'
import { addPicture, pictureTypes, type Picked } from './pictures'

type Upload = Readonly<{ busy: boolean; words: string | null; note: string | null; clear: () => void; pick: (file: File | undefined, done: (added: Extract<Picked, { ok: true }>) => void) => Promise<void> }>

export function usePictureUpload(kind: Parameters<typeof addPicture>[1]): Upload {
  const [busy, setBusy] = useState(false)
  const [words, setWords] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const clear = (): void => { setWords(null); setNote(null) }
  const pick = async (file: File | undefined, done: (added: Extract<Picked, { ok: true }>) => void): Promise<void> => {
    if (file === undefined) return
    setBusy(true)
    clear()
    const added = await addPicture(file, kind)
    setBusy(false)
    if (added.ok) {
      done(added)
      setNote(`${file.name}, shrunk to ${String(added.width)} by ${String(added.height)}`)
    } else setWords(added.words)
  }
  return { busy, words, note, clear, pick }
}

type Props = Readonly<{ label: string; disabled: boolean; help?: string; invalid?: boolean; pick: (file: File | undefined) => Promise<void> }>

export function PicturePicker({ label, disabled, help, invalid, pick }: Props): ReactElement {
  return (
    <label className="button button-secondary blog-pick">
      {label}
      <input className="visually-hidden" type="file" accept={pictureTypes} aria-describedby={help} aria-invalid={invalid} disabled={disabled} onChange={(event) => { const chosen = event.target.files?.[0]; event.target.value = ''; void pick(chosen) }} />
    </label>
  )
}
