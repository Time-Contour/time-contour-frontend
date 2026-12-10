import { getAccessToken, invalidateSession } from '../auth/session'
import { HttpError, request } from './http'

export async function apiRequest<T>(
  path: string,
  options: { method?: string; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  const token = await getAccessToken()
  try {
    return await request<T>(path, { ...options, token })
  } catch (error) {
    if (error instanceof HttpError && error.status === 401) invalidateSession(token)
    throw error
  }
}

export function api<T>(path: string, signal?: AbortSignal): Promise<T> {
  return apiRequest<T>(path, { signal })
}
