export const tokenStorageKey = 'time-contour:access-token'
export type TokenClaims = { sub: string; roles: string[]; exp: number }
// Decoding is only for local expiry handling. The server verifies signature and permissions.
export function readClaims(token: string): TokenClaims | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3 || !parts[0] || !parts[2]) return null
    const payload = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const claims = JSON.parse(atob(payload.padEnd(Math.ceil(payload.length / 4) * 4, '=')))
    if (
      typeof claims.sub !== 'string' ||
      !claims.sub ||
      !Array.isArray(claims.roles) ||
      !claims.roles.every((role: unknown) => typeof role === 'string') ||
      !Number.isFinite(claims.exp) ||
      claims.exp * 1000 <= Date.now()
    )
      return null
    return { sub: claims.sub, roles: claims.roles, exp: claims.exp }
  } catch {
    return null
  }
}

export function clearStoredToken() {
  try {
    localStorage.removeItem(tokenStorageKey)
  } catch {
    /* Storage may be disabled. */
  }
}

export function readStoredToken(): string | null {
  try {
    const token = localStorage.getItem(tokenStorageKey)
    if (token && readClaims(token)) return token
  } catch {
    /* Continue without persistent storage. */
  }
  clearStoredToken()
  return null
}

export function storeToken(token: string) {
  try {
    localStorage.setItem(tokenStorageKey, token)
  } catch {
    /* Session remains in memory. */
  }
}
