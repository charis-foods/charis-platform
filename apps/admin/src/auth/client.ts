import '@charis/shared/auth/link'
import { connect } from '@charis/shared/lib/supabase'

export const db = connect(import.meta.env, 'charis-admin')
export const projectUrl = String(import.meta.env['VITE_SUPABASE_URL'])
