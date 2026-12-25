import { request } from './http'
import type { UserProfile } from './users'

// One in-memory result per token, shared by session restoration and the layout.
let current: { token: string; promise: Promise<UserProfile> } | undefined

export function clearUserProfile() {
  current = undefined
}

export function loadUserProfile(token: string): Promise<UserProfile> {
  if (current?.token === token) return current.promise
  const entry = {
    token,
    promise: request<UserProfile>('/api/v1/users/me', { token }),
  }
  current = entry
  // Failures must remain retryable; an older request must not clear a newer one.
  void entry.promise.catch(() => {
    if (current === entry) current = undefined
  })
  return entry.promise
}
