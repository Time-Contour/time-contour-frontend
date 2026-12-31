import { useState, useEffect, useRef, useCallback } from 'react'
import { apiRequest } from '../api/client'
import { HttpError } from '../api/http'

type Page = { items: unknown[]; total: number }
type State<T> = {
  key: string
  page: number
  count: number
  data?: T
  loading: boolean
  error?: string
  exhausted?: boolean
  failedPage?: number
}

function mergePages<T extends Page>(previous: T, next: T): T {
  const items = [...previous.items, ...next.items]
  const seen = new Set<string>()
  return {
    ...next,
    items: items.filter((item) => {
      if (!item || typeof item !== 'object') return true
      const id =
        'id' in item
          ? item.id
          : 'person' in item &&
              item.person &&
              typeof item.person === 'object' &&
              'id' in item.person
            ? item.person.id
            : undefined
      if (typeof id !== 'string') return true
      if (seen.has(id)) return false
      seen.add(id)
      return true
    }),
  }
}

function pageUrl(url: string, page: number) {
  return url + (url.includes('?') ? '&' : '?') + 'page=' + page
}

/** Loads successive server pages without losing earlier results. Changes in filters invalidate pending requests. */
export function usePagedResource<T extends Page>(url: string | null, merge = mergePages<T>) {
  const key = url ?? ''
  const [state, setState] = useState<State<T>>()
  const controller = useRef<AbortController | null>(null)
  const current = state?.key === key ? state : undefined
  const activeKey = useRef(key)

  const fetchPage = useCallback(
    async (requestUrl: string, requestKey: string, page: number, previous?: State<T>) => {
      if (requestKey !== activeKey.current) return
      controller.current?.abort()
      const request = new AbortController()
      controller.current = request
      setState({
        ...previous,
        key: requestKey,
        page: previous?.page ?? 0,
        count: previous?.count ?? 0,
        loading: true,
        error: undefined,
        failedPage: undefined,
      })
      try {
        // Keep the previous DOM and scroll position until the entire visible range is ready.
        const lastPage = page === 0 ? (previous?.page ?? 0) : page
        let data = page === 0 ? undefined : previous?.data
        let count = page === 0 ? 0 : (previous?.count ?? 0)
        let exhausted = false
        let index = page
        for (;;) {
          const next = await apiRequest<T>(pageUrl(requestUrl, index), { signal: request.signal })
          if (request.signal.aborted) return
          data = data ? merge(data, next) : next
          count += next.items.length
          exhausted = next.items.length === 0
          if (index >= lastPage || exhausted || count >= next.total) break
          index++
        }
        setState({
          key: requestKey,
          page: index,
          count,
          data,
          loading: false,
          exhausted,
        })
      } catch (error) {
        if (!request.signal.aborted)
          setState({
            ...(error instanceof HttpError && [401, 403, 404].includes(error.status)
              ? {}
              : previous),
            key: requestKey,
            page: previous?.page ?? 0,
            count: previous?.count ?? 0,
            loading: false,
            failedPage: page,
            error:
              error instanceof HttpError
                ? error.message
                : 'Не удалось загрузить список. Повторите попытку.',
          })
      }
    },
    [merge],
  )

  useEffect(() => {
    activeKey.current = key
    if (!url) return
    const timer = setTimeout(() => void fetchPage(url, key, 0), 0)
    return () => {
      activeKey.current = ''
      clearTimeout(timer)
      controller.current?.abort()
    }
  }, [url, key, fetchPage])

  const reload = useCallback(() => {
    if (url) void fetchPage(url, key, 0, current)
  }, [url, key, current, fetchPage])
  const more = !!current?.data && !current.exhausted && current.count < current.data.total
  const loadMore = () => {
    if (url && current?.data && more && !current.loading)
      void fetchPage(url, key, current.page + 1, current)
  }
  return {
    data: current?.data,
    loading: !!url && (!current || current.loading),
    error: current?.error,
    reload,
    retry: current?.data && current.failedPage ? loadMore : reload,
    more,
    loadMore,
  }
}
