import { contactUrl } from '@charis/shared/auth/messages'
import type { ReactElement } from 'react'

const ending = 'Contact Charis.'

export const WithContact = ({ text }: Readonly<{ text: string }>): ReactElement =>
  text.endsWith(ending) ? <>{text.slice(0, -ending.length)}<a href={contactUrl}>Contact Charis</a>.</> : <>{text}</>
