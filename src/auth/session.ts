import { keycloak } from './keycloak'
import { clearStoredTokens, readStoredTokens, storeTokens, tokenStorageKey } from './token-storage'

export type AccountAction = 'UPDATE_PROFILE' | 'UPDATE_PASSWORD' | 'UPDATE_EMAIL'
type Session = { status: 'loading' | 'guest' | 'authenticated'; error: string | null }
let session: Session = { status: 'loading', error: null }
let initialization: Promise<void> | undefined
const listeners = new Set<() => void>()

function publish(next: Session) {
  session = next
  listeners.forEach((listener) => listener())
}

export function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
export const getSession = () => session

function syncSession() {
  if (keycloak.authenticated && keycloak.token) {
    storeTokens(keycloak.token, keycloak.refreshToken)
    publish({ status: 'authenticated', error: null })
  } else {
    clearStoredTokens()
    publish({ status: 'guest', error: null })
  }
}

async function expireSession() {
  clearStoredTokens()
  await keycloak.clearToken()
  publish({ status: 'guest', error: 'Сессия завершена. Войдите в аккаунт ещё раз.' })
}

keycloak.onAuthSuccess = syncSession
keycloak.onAuthRefreshSuccess = syncSession
keycloak.onAuthLogout = syncSession
keycloak.onTokenExpired = () => {
  void getAccessToken().catch(() => undefined)
}

window.addEventListener('storage', (event) => {
  if (event.key === tokenStorageKey && event.newValue === null && keycloak.authenticated) {
    void keycloak.clearToken()
  }
})

export function initAuth(): Promise<void> {
  initialization ??= keycloak
    .init({
      flow: 'standard',
      pkceMethod: 'S256',
      scope: 'profile email',
      checkLoginIframe: false,
      ...readStoredTokens(),
    })
    .then(syncSession)
    .catch(async () => {
      clearStoredTokens()
      await keycloak.clearToken()
      publish({ status: 'guest', error: 'Не удалось восстановить сессию. Повторите вход.' })
    })
  return initialization
}

export function login(email?: string) {
  return keycloak.login({
    redirectUri: new URL('/home', location.origin).href,
    loginHint: email || undefined,
    locale: 'ru',
  })
}

export function register() {
  return keycloak.register({ redirectUri: new URL('/home', location.origin).href, locale: 'ru' })
}

export function updateAccount(action: AccountAction, tab: string) {
  const redirect = new URL('/profile', location.origin)
  if (tab !== 'profile') redirect.searchParams.set('tab', tab)
  return keycloak.login({ action, redirectUri: redirect.href, locale: 'ru' })
}

export function logout() {
  clearStoredTokens()
  return keycloak.logout({ redirectUri: new URL('/login', location.origin).href })
}

export async function getAccessToken(forceRefresh = false): Promise<string> {
  if (!keycloak.authenticated) throw new Error('Войдите в аккаунт, чтобы продолжить.')
  try {
    await keycloak.updateToken(forceRefresh ? -1 : 30)
  } catch {
    await expireSession()
    throw new Error('Сессия завершена. Войдите в аккаунт ещё раз.')
  }
  if (!keycloak.authenticated || !keycloak.token)
    throw new Error('Сессия завершена. Войдите в аккаунт ещё раз.')
  return keycloak.token
}
