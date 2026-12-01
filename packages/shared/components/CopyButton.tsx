import { useState, type ReactElement } from 'react'
import { BiCopy } from 'react-icons/bi'

type Props = Readonly<{ label: string; value: string }>

export const CopyButton = ({ label, value }: Props): ReactElement => {
  const [said, setSaid] = useState('')
  const copy = (): void => {
    navigator.clipboard.writeText(value).then(() => { setSaid('Copied') }, () => { setSaid('Copy it by hand') })
  }
  return (
    <div className="copy">
      <button type="button" className="button button-copy" onClick={copy}><BiCopy size={18} aria-hidden />{label}</button>
      <span role="status">{said}</span>
    </div>
  )
}
