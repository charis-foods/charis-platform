const naira = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' })

export const money = (kobo: number): string => naira.format(kobo / 100)

export const parseNaira = (text: string): number | null => {
  const plain = text.replace(/[₦,\s]/g, '')
  const match = /^(\d{1,12})(?:\.(\d{1,2}))?$/.exec(plain)
  if (match === null) return null
  return Number(match[1] ?? '') * 100 + Number((match[2] ?? '').padEnd(2, '0'))
}
