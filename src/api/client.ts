import { getAccessToken } from '../auth/session'

// GET requests only: retry once after a forced token refresh on HTTP 401.
export async function api<T>(path: string, signal?: AbortSignal): Promise<T> {
  if (!path.startsWith('/api/')) throw new Error('Некорректный адрес API.')

  const send = async (forceRefresh = false) => {
    const token = await getAccessToken(forceRefresh)
    const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/$/, '')
    return fetch(`${baseUrl}${path}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal,
    })
  }

  let response = await send()
  if (response.status === 401) response = await send(true)
  if (!response.ok) {
    throw new Error(
      response.status === 403
        ? 'Недостаточно прав для просмотра профиля. Обратитесь к администратору.'
        : 'Профиль в сервисе пока недоступен. Повторите загрузку через несколько секунд.',
    )
  }
  return response.json() as Promise<T>
}
