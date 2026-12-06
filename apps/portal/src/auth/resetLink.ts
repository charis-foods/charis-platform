import { emailJustSent } from '@charis/shared/auth/messages'
import { useMutation, type UseMutationResult } from '@tanstack/react-query'
import { db } from './client'
import { normalEmail } from './draft'

export const useResetLink = (email: string): UseMutationResult<void, Error, void> => useMutation({
  mutationFn: async () => {
    const { error } = await db.auth.resetPasswordForEmail(normalEmail(email), { redirectTo: `${location.origin}/update-password` })
    if (error !== null && !emailJustSent(error)) throw error
  },
})
