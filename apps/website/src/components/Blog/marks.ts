export * from '../../../../../packages/blog/marks.ts'

const hostOf = (address: string): string => address.slice('https://'.length).split(/[/?#]/, 1).join('')

export const inAppPath = (address: string): string => address.startsWith('/') ? address : address.slice('https://'.length + hostOf(address).length) || '/'

export const servedByWorker = (address: string): boolean => /\.xml$/i.test(inAppPath(address).split(/[?#]/, 1).join(''))
