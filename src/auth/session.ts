import { clearUserProfile, loadUserProfile } from '../api/user-profile-resource'
import { HttpError, request } from '../api/http'
import {
  clearStoredToken,
  readStoredToken,
  readClaims,
  storeToken,
  tokenStorageKey,
} from './token-storage'

export type AccountAction = 'UPDATE_PROFILE' | 'UPDATE_PASSWORD' | 'UPDATE_EMAIL'
type Session = { status: 'loading' | 'guest' | 'authenticated'; error: string | null }

export type AuthResponse = { accessToken: string; tokenType: string; expiresAt: string }
let session: Session = { status: 'loading', error: null }
let token: string | null = null
let timer: ReturnType<typeof setTimeout> | undefined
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
export function invalidateSession(expectedToken?: string) {
  if (expectedToken && token !== expectedToken) return
  clearTimeout(timer)
  token = null
  clearUserProfile()
  clearStoredToken()
  publish({ status: 'guest', error: 'Сессия завершена. Войдите снова.' })
}

function acceptToken(value: string) {
  const claims = readClaims(value)
  if (!claims) {
    invalidateSession()
    throw new Error('Сервер вернул некорректный токен.')
  }
  clearTimeout(timer)
  token = value
  storeToken(value)
  timer = setTimeout(
    () => invalidateSession(value),
    Math.min(claims.exp * 1000 - Date.now(), 2147483647),
  )
  publish({ status: 'authenticated', error: null })
}

export function initAuth(): Promise<void> {
  initialization ??= (async () => {
    const saved = readStoredToken()
    if (!saved) {
      publish({ status: 'guest', error: null })
      return
    }
    try {
      await loadUserProfile(saved)
      if (session.status !== 'loading') return
      acceptToken(saved)
    } catch (error) {
      if (session.status !== 'loading') return
      if (error instanceof HttpError && (error.status === 401 || error.status === 403))
        invalidateSession()
      else acceptToken(saved)
    }
  })()
  return initialization
}

export async function login(email: string, password: string) {
  const result = await request<AuthResponse>('/api/v1/auth/login', {
    method: 'POST',
    body: { email, password },
  })
  acceptToken(result.accessToken)
}

export async function register(input: {
  email: string
  password: string
  firstName: string
  lastName: string
}) {
  const result = await request<AuthResponse>('/api/v1/auth/register', {
    method: 'POST',
    body: input,
  })
  acceptToken(result.accessToken)
}

export function replaceAccessToken(response: AuthResponse) {
  acceptToken(response.accessToken)
}

export async function logout() {
  clearTimeout(timer)
  token = null
  clearUserProfile()
  clearStoredToken()
  publish({ status: 'guest', error: null })
}

export async function getAccessToken(): Promise<string> {
  if (!token || !readClaims(token)) {
    invalidateSession()
    throw new Error('Сессия завершена. Войдите снова.')
  }
  return token
}
window.addEventListener('storage', (event) => {
  if (event.key !== tokenStorageKey && event.key !== null) return
  const saved = readStoredToken()
  if (saved) acceptToken(saved)
  else {
    clearTimeout(timer)
    token = null
    clearUserProfile()
    publish({ status: 'guest', error: null })
  }
})
