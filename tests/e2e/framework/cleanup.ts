import { newEmail, removeEverythingFor } from '../../auth/local'

const emails: string[] = []

const undos: (() => void)[] = []

export const remember = (email: string): void => { emails.push(email) }

export const newAddress = (): string => {
  const email = newEmail()
  remember(email)
  return email
}

export const afterTest = (undo: () => void): void => { undos.push(undo) }

export const removeRemembered = (): void => { for (const email of emails.splice(0)) removeEverythingFor(email) }

export const undoChanges = (): void => { for (const undo of undos.splice(0).reverse()) undo() }
