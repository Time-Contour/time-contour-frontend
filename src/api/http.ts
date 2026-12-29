const DEFAULT_HTTP_REQUEST_TIMEOUT_MS = 25_000
const HTTP_REQUEST_TIMEOUT_MS = Number(
  import.meta.env.VITE_HTTP_TIMEOUT_MS ?? DEFAULT_HTTP_REQUEST_TIMEOUT_MS,
)

if (!Number.isSafeInteger(HTTP_REQUEST_TIMEOUT_MS) || HTTP_REQUEST_TIMEOUT_MS <= 0) {
  throw new Error('VITE_HTTP_TIMEOUT_MS must be a positive integer')
}

const configuredApiOrigin = import.meta.env.VITE_API_URL?.trim()

// Local development may use a separate backend. Production defaults to the same
// origin so deployments behind a reverse proxy do not accidentally call localhost.
export const apiOrigin = (
  configuredApiOrigin || (import.meta.env.DEV ? 'http://localhost:8080' : '')
).replace(/\/$/, '')
export class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export async function request<T>(
  path: string,
  options: { method?: string; body?: unknown; token?: string; signal?: AbortSignal } = {},
): Promise<T> {
  if (!path.startsWith('/api/')) throw new Error('Некорректный адрес API.')
  const response = await fetch(apiOrigin + path, {
    method: options.method || 'GET',
    signal: options.signal
      ? AbortSignal.any([options.signal, AbortSignal.timeout(HTTP_REQUEST_TIMEOUT_MS)])
      : AbortSignal.timeout(HTTP_REQUEST_TIMEOUT_MS),
    headers: {
      Accept: 'application/json',
      ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(options.token ? { Authorization: 'Bearer ' + options.token } : {}),
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    cache: 'no-store',
  })
  if (!response.ok) {
    const problem = await response.json().catch(() => null)
    throw new HttpError(
      response.status,
      response.status >= 500
        ? 'Непредвиденная ошибка. Попробуйте ещё раз.'
        : typeof problem?.detail === 'string'
          ? problem.detail
          : response.status === 401
            ? 'Сессия завершена. Войдите снова.'
            : response.status === 403
              ? 'Недостаточно прав для этого действия.'
              : 'Не удалось выполнить запрос. Попробуйте ещё раз.',
    )
  }
  if (response.status === 204) return undefined as T
  // A successful creation may return a JSON ID or an empty body.
  if (response.status === 201) {
    const body = await response.text()
    return body ? (JSON.parse(body) as T) : (undefined as T)
  }
  return response.json() as Promise<T>
}
