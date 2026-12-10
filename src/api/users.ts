import { api } from './client'

export type UserProfile = {
  id: string
  email: string
  firstName: string | null
  lastName: string | null
  createdAt: string
}

export function getCurrentUser(signal?: AbortSignal) {
  return api<UserProfile>('/api/v1/users/me', signal)
}
