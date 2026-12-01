import * as files from '@charis/shared/lib/files'
import { db } from './auth/client'

export const openFile = (name: 'get-receipt' | 'invoice-pdf', body: Readonly<Record<string, string>>): Promise<Blob> => files.openFile(db, import.meta.env, name, body)
export const makePdf = (id: string): Promise<void> => files.makePdf(db, import.meta.env, id)
export { saveBlob } from '@charis/shared/lib/files'
