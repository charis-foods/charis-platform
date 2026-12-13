import { distributorLinks } from './distributorLinks'
import type { HelpLink } from './HelpBox'
import { staffLinks } from './staffLinks'

export type Audience = 'staff' | 'distributors'

export const helpLinks: Readonly<Record<Audience, Readonly<Record<string, HelpLink>>>> = { staff: staffLinks, distributors: distributorLinks }
