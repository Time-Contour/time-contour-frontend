import type { KeycloakInitOptions } from 'keycloak-js'

const env = import.meta.env
export const tokenStorageKey = `time-contour:tokens:${env.VITE_KEYCLOAK_REALM || 'time-contour'}:${env.VITE_KEYCLOAK_CLIENT_ID || 'time-contour-frontend'}`

type StoredTokens = { version: 1; token: string; refreshToken: string; server: string }
const server = env.VITE_KEYCLOAK_URL || 'http://localhost:8081'

export function clearStoredTokens() {
  try {
    localStorage.removeItem(tokenStorageKey)
  } catch {
    /* Storage can be blocked by the browser. */
  }
}

export function readStoredTokens(): Pick<KeycloakInitOptions, 'token' | 'refreshToken'> {
  try {
    const raw = localStorage.getItem(tokenStorageKey)
    if (!raw) return {}
    const stored: Partial<StoredTokens> = JSON.parse(raw)
    if (
      stored.version !== 1 ||
      stored.server !== server ||
      typeof stored.token !== 'string' ||
      !stored.token ||
      typeof stored.refreshToken !== 'string' ||
      !stored.refreshToken
    ) {
      clearStoredTokens()
      return {}
    }
    return { token: stored.token, refreshToken: stored.refreshToken }
  } catch {
    clearStoredTokens()
    return {}
  }
}

export function storeTokens(token?: string, refreshToken?: string) {
  if (!token || !refreshToken) {
    clearStoredTokens()
    return
  }
  try {
    localStorage.setItem(
      tokenStorageKey,
      JSON.stringify({ version: 1, token, refreshToken, server } satisfies StoredTokens),
    )
  } catch {
    /* Authentication continues in memory when persistent storage is unavailable. */
  }
}
