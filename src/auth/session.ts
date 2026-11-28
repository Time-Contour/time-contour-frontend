import type { KeycloakTokenParsed } from 'keycloak-js'
import { keycloak } from './keycloak'

export type Identity = Pick<KeycloakTokenParsed, 'realm_access'> & {
  sub: string
  email?: string
  given_name?: string
  family_name?: string
  preferred_username?: string
  name?: string
}
export type AccountAction = 'UPDATE_PROFILE' | 'UPDATE_PASSWORD' | 'UPDATE_EMAIL'

type Session =
  | { status: 'loading' | 'guest'; user: null; error: string | null }
  | { status: 'authenticated'; user: Identity; error: null }

let session: Session = { status: 'loading', user: null, error: null }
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
  const claims = keycloak.idTokenParsed
  if (keycloak.authenticated && claims?.sub) {
    publish({
      status: 'authenticated',
      user: { ...claims, sub: claims.sub, realm_access: keycloak.realmAccess },
      error: null,
    })
  } else {
    publish({ status: 'guest', user: null, error: null })
  }
}

async function expireSession() {
  await keycloak.clearToken()
  publish({ status: 'guest', user: null, error: 'Сессия завершена. Войдите в аккаунт ещё раз.' })
}

// Register callbacks before init. The adapter owns tokens, refresh and SSO monitoring.
keycloak.onAuthSuccess = syncSession
keycloak.onAuthRefreshSuccess = syncSession
keycloak.onAuthLogout = syncSession
keycloak.onTokenExpired = () => {
  void getAccessToken().catch(() => undefined)
}

// Shared promise also prevents duplicate initialization under React StrictMode.
export function initAuth(): Promise<void> {
  initialization ??= keycloak
    .init({
      onLoad: 'check-sso',
      silentCheckSsoRedirectUri: new URL('/silent-check-sso.html', location.origin).href,
      flow: 'standard',
      pkceMethod: 'S256',
      scope: 'profile email',
      redirectUri: new URL(
        location.pathname === '/' || location.pathname === '/login'
          ? '/home'
          : location.pathname + location.search,
        location.origin,
      ).href,
    })
    .then(syncSession)
    .catch(() => {
      publish({
        status: 'guest',
        user: null,
        error: 'Не удалось подключиться к Keycloak. Обновите страницу, чтобы повторить попытку.',
      })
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
  return keycloak.register({
    redirectUri: new URL('/home', location.origin).href,
    locale: 'ru',
  })
}

export function updateAccount(action: AccountAction, tab: string) {
  const redirect = new URL('/profile', location.origin)
  if (tab !== 'profile') redirect.searchParams.set('tab', tab)
  return keycloak.login({ action, redirectUri: redirect.href, locale: 'ru' })
}

export function logout() {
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
  if (!keycloak.authenticated || !keycloak.token) {
    throw new Error('Сессия завершена. Войдите в аккаунт ещё раз.')
  }
  return keycloak.token
}
