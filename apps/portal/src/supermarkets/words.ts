const formatter = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' })
export const naira = (kobo: number): string => formatter.format(kobo / 100)

export const counted = (count: number, word: string): string => `${String(count)} ${word}${count === 1 ? '' : 's'}`

const same = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase()

export const placeName = (account: string, branch: string | null, label: string | null): string =>
  [account, ...(branch === null || branch.trim() === '' || same(branch, account) ? [] : [branch]), ...(label === null || label.trim() === '' || same(label, account) ? [] : [label])].join(', ')

type Owed = Readonly<{ share_status: string; owed_kobo: number }>
export type Due = Readonly<{ count: number; due: number; adjustment: number }>

export const dueOf = (shares: readonly Owed[]): Due => {
  const due = shares.filter((s) => s.share_status === 'due')
  return { count: due.length, due: due.reduce((sum, s) => sum + s.owed_kobo, 0), adjustment: shares.filter((s) => s.share_status === 'adjusted').reduce((sum, s) => sum - s.owed_kobo, 0) }
}

export const nextPayout = ({ due, adjustment }: Due): string | null => {
  if (due <= 0) return null
  if (adjustment <= 0) return `You'll receive ${naira(due)} next payout`
  return `You'll receive ${naira(Math.max(due - adjustment, 0))} next payout (${naira(due)} due, less ${naira(adjustment)} adjustment)`
}

export const howCharisPays = 'Charis pays your share into your payout account once the supermarket has paid its invoice in full. Charis will phone you to confirm this account before paying.'
