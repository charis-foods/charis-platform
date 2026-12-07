import { db } from '../auth/client'

export const pictureTypes = 'image/jpeg,image/png,image/webp'
const allowed = ['image/jpeg', 'image/png', 'image/webp']
const megabyte = 1024 * 1024

export type Picked = Readonly<{ ok: true; path: string; width: number; height: number }> | Readonly<{ ok: false; words: string }>

type Shrunk = Readonly<{ blob: Blob; width: number; height: number }>

const load = (file: File): Promise<HTMLImageElement> => new Promise((resolve, reject) => {
  const url = URL.createObjectURL(file)
  const image = new Image()
  image.onload = () => { URL.revokeObjectURL(url); resolve(image) }
  image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('unreadable')) }
  image.src = url
})

const shrink = (image: HTMLImageElement, wide: number, type: 'image/jpeg' | 'image/png'): Promise<Shrunk> => new Promise((resolve, reject) => {
  const width = Math.min(wide, image.naturalWidth)
  const height = Math.max(1, Math.round(image.naturalHeight * (width / image.naturalWidth)))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const paint = canvas.getContext('2d')
  if (paint === null) { reject(new Error('no canvas')); return }
  if (type === 'image/jpeg') {
    paint.fillStyle = '#FFFFFF'
    paint.fillRect(0, 0, width, height)
  }
  paint.drawImage(image, 0, 0, width, height)
  canvas.toBlob((blob) => { if (blob === null) reject(new Error('no picture')); else resolve({ blob, width, height }) }, type, 0.85)
})

const put = async (path: string, shrunk: Shrunk, type: string): Promise<boolean> => {
  const { error } = await db.storage.from('blog-images').upload(path, shrunk.blob, { contentType: type, upsert: false })
  return error === null
}

export const addPicture = async (file: File, kind: Readonly<{ cover: boolean } | { author: string }>): Promise<Picked> => {
  if (file.size > 20 * megabyte) return { ok: false, words: `${file.name} is over 20 MB. Choose a smaller picture.` }
  const refused = { ok: false, words: `${file.name} couldn't be added. Use JPG, PNG or WebP. On an iPhone, take a screenshot of the photo and choose that.` } as const
  if (!allowed.includes(file.type)) return refused
  const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg'
  const end = type === 'image/png' ? 'png' : 'jpg'
  let image: HTMLImageElement
  try {
    image = await load(file)
  } catch {
    return refused
  }
  try {
    const main = await shrink(image, 'author' in kind ? 400 : 1600, type)
    if (main.blob.size > 5 * megabyte) return { ok: false, words: `${file.name} is still over 5 MB after shrinking. Save it as a JPEG and try again.` }
    const name = crypto.randomUUID()
    const path = 'author' in kind ? `authors/${kind.author}/${name}.${end}` : `posts/${name}.${end}`
    const card = 'cover' in kind && kind.cover ? await shrink(image, 640, type) : null
    const uploaded = await put(path, main, type) && (card === null || await put(`posts/${name}-card.${end}`, card, type))
    return uploaded ? { ok: true, path, width: main.width, height: main.height } : { ok: false, words: `${file.name} didn't upload. Check the connection and try again.` }
  } catch {
    return { ok: false, words: `${file.name} didn't upload. Check the connection and try again.` }
  }
}
