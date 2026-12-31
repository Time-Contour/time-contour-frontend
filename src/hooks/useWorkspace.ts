import { useState, useEffect, useRef, useCallback } from 'react'
import { apiRequest } from '../api/client'
import { HttpError } from '../api/http'
import { useAppLayout } from '../layouts/useAppLayout'

const SEARCH_DEBOUNCE_MS = 260

export const projectsPath = '/api/v1/projects'
export function useProjectPath() {
  const { selectedProject } = useAppLayout()
  return selectedProject ? projectsPath + '/' + selectedProject.id : ''
}
export function useDebounce(value: string) {
  const [stable, set] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => set(value), SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [value])
  return stable
}
function message(e: unknown) {
  return e instanceof HttpError
    ? e.message + (e.status === 409 ? ' Обновите данные.' : '')
    : 'Не удалось выполнить запрос. Проверьте соединение и повторите попытку.'
}
export function useResource<T>(url: string | null) {
  const [revision, set] = useState(0)
  const reload = useCallback(() => set((v) => v + 1), [])
  const [result, store] = useState<{ url: string; revision: number; data?: T; error?: string }>()
  useEffect(() => {
    if (!url) return
    const c = new AbortController()
    void apiRequest<T>(url, { signal: c.signal })
      .then((data) => {
        if (!c.signal.aborted) store({ url, revision, data })
      })
      .catch((e) => {
        if (!c.signal.aborted)
          store((previous) => ({
            url,
            revision,
            data:
              e instanceof HttpError && [401, 403, 404].includes(e.status)
                ? undefined
                : previous?.url === url
                  ? previous.data
                  : undefined,
            error: message(e),
          }))
      })
    return () => c.abort()
  }, [url, revision])
  const current = result?.url === url ? result : undefined
  return {
    data: current?.data,
    error: current?.revision === revision ? current?.error : undefined,
    loading: !!url && current?.revision !== revision,
    reload,
  }
}
export function useMutation() {
  const { notify, reloadProjects } = useAppLayout()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const busy = useRef(false)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  async function save<T = void>(
    path: string,
    method: string,
    body: unknown,
    success: (data: T) => void,
    label = 'Сохранено',
  ) {
    if (busy.current) return
    busy.current = true
    setPending(true)
    setError('')
    try {
      const response = await apiRequest<T>(path, { method, body })
      if (!mounted.current) return
      success(response)
      notify(label, 'success')
    } catch (e) {
      if (!mounted.current) return
      setError(message(e))
      notify(message(e))
      if (e instanceof HttpError && e.status === 403) void reloadProjects()
    } finally {
      busy.current = false
      setPending(false)
    }
  }
  return { save, pending, error }
}
