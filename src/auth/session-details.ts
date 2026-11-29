import { keycloak } from './keycloak'

// Only session metadata is exposed here. Personal profile fields come from the service API.
export function currentSessionDetails() {
  const claims = keycloak.tokenParsed
  const authenticatedAt = typeof claims?.auth_time === 'number' ? claims.auth_time : null
  return {
    authenticated: Boolean(keycloak.authenticated),
    authenticatedAt:
      authenticatedAt &&
      Number.isFinite(authenticatedAt) &&
      authenticatedAt > 0 &&
      authenticatedAt < 8640000000000
        ? new Date(authenticatedAt * 1000).toISOString()
        : null,
  }
}

export function currentDevice(userAgent: string) {
  const browser = /Edg\//.test(userAgent)
    ? 'Edge'
    : /Firefox\//.test(userAgent)
      ? 'Firefox'
      : /Chrome\//.test(userAgent)
        ? 'Chrome'
        : /Safari\//.test(userAgent)
          ? 'Safari'
          : 'Браузер'
  const system = /Android/.test(userAgent)
    ? 'Android'
    : /iPhone|iPad/.test(userAgent)
      ? 'iOS'
      : /Windows/.test(userAgent)
        ? 'Windows'
        : /Macintosh/.test(userAgent)
          ? 'macOS'
          : /Linux/.test(userAgent)
            ? 'Linux'
            : null
  return system ? `${browser} · ${system}` : browser
}
