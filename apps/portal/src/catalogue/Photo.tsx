import dates from '@charis/shared/assets/datesseed.png'
import grain from '@charis/shared/assets/multigrain1.png'
import oats from '@charis/shared/assets/oats1.png'
import syrup from '@charis/shared/assets/syrup1.png'
import meal from '@charis/shared/assets/wholemeal1.png'
import type { ReactElement } from 'react'
import { imageUrl } from '../data/data'

const website: ReadonlyMap<string, string> = new Map([
  ['premium date fruit syrup', syrup],
  ['oats cereal mix', oats],
  ['multi grain cereal', grain],
  ['multi grain whole meal', meal],
  ['dates seed tea', dates],
])

export const Photo = ({ name, path, className }: Readonly<{ name: string; path: string | null; className: string }>): ReactElement => {
  const source = path === null ? website.get(name.trim().toLowerCase()) : imageUrl(path)
  return <span className={`photo ${className}`}>{source !== undefined && <img src={source} alt="" />}</span>
}
