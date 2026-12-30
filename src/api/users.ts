import { apiRequest } from './client'
import { getAccessToken, invalidateSession } from '../auth/session'
import { HttpError } from './http'
import { loadUserProfile } from './user-profile-resource'

export type UserProfile = {
  id: string
  email: string
  firstName: string | null
  lastName: string | null
  createdAt: string
  roleNames?: string[]
}

export async function getCurrentUser() {
  const token = await getAccessToken()
  try {
    return await loadUserProfile(token)
  } catch (error) {
    if (error instanceof HttpError && error.status === 401) invalidateSession(token)
    throw error
  }
}

export function deleteCurrentUser() {
  return apiRequest<void>('/api/v1/users/me', { method: 'DELETE' })
}
