const zone = 'Africa/Lagos'
const shortDay = new Intl.DateTimeFormat('en-GB', { timeZone: zone, day: 'numeric', month: 'short', year: 'numeric' })
const fullDay = new Intl.DateTimeFormat('en-GB', { timeZone: zone, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const time = new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: 'numeric', minute: '2-digit', hour12: true })
const isoDay = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' })

const noon = (date: string): Date => new Date(`${date}T11:00:00Z`)

export const lagosDay = (iso: string): string => shortDay.format(new Date(iso))
export const lagosTime = (iso: string): string => `${shortDay.format(new Date(iso))}, ${time.format(new Date(iso))}`
export const lagosDate = (iso: string): string => isoDay.format(new Date(iso))
export const today = (): string => isoDay.format(new Date())
export const dateWords = (date: string): string => fullDay.format(noon(date))
export const shortDate = (date: string): string => shortDay.format(noon(date))
export const addDays = (date: string, days: number): string => isoDay.format(new Date(noon(date).getTime() + days * 86_400_000))
export const laterOf = (a: string, b: string): string => (a > b ? a : b)

export const age = (iso: string, now: number = Date.now()): Readonly<{ words: string; late: boolean }> => {
  const minutes = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60_000))
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  const words = minutes < 60 ? `${String(minutes)} min` : hours < 48 ? `${String(hours)} ${hours === 1 ? 'hour' : 'hours'}` : `${String(days)} days`
  return { words, late: now - new Date(iso).getTime() > 24 * 60 * 60_000 }
}
