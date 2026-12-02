const naira = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' })

export const money = (kobo: number): string => naira.format(kobo / 100)

export const parseNaira = (text: string): number | null => {
  const plain = text.replace(/[₦,\s]/g, '')
  if (!/^\d{1,12}(?:\.\d{1,2})?$/.test(plain)) return null
  const point = plain.includes('.') ? plain.indexOf('.') : plain.length
  return Number(plain.slice(0, point)) * 100 + Number(plain.slice(point + 1).padEnd(2, '0'))
}
