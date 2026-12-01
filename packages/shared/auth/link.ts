import { keepSignedIn } from '../lib/session'

const recoveryKey = 'charis-recovery'

const hash = new URLSearchParams(location.hash.slice(1))
export const linkFailed = hash.has('error')

if (hash.has('access_token')) {
  keepSignedIn(false)
  if (hash.get('type') === 'recovery') sessionStorage.setItem(recoveryKey, 'yes')
  else sessionStorage.removeItem(recoveryKey)
}
if (linkFailed) history.replaceState(null, '', location.pathname + location.search)

export const inRecovery = (): boolean => sessionStorage.getItem(recoveryKey) === 'yes'
export const endRecovery = (): void => { sessionStorage.removeItem(recoveryKey) }
