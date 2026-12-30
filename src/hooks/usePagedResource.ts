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
  const [revision, setRevision] = useState(0)
  const key = url === null ? '' : url + '#' + revision
  const [state, setState] = useState<State<T>>()
  const controller = useRef<AbortController | null>(null)
  const current = state?.key === key ? state : undefined
  const reload = useCallback(() => setRevision((value) => value + 1), [])

  const fetchPage = useCallback(
    async (requestUrl: string, requestKey: string, page: number, previous?: State<T>) => {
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
      })
      try {
        const next = await apiRequest<T>(pageUrl(requestUrl, page), { signal: request.signal })
        if (request.signal.aborted) return
        setState({
          key: requestKey,
          page,
          count: (previous?.count ?? 0) + next.items.length,
          data: previous?.data ? merge(previous.data, next) : next,
          loading: false,
          exhausted: next.items.length === 0,
        })
      } catch (error) {
        if (!request.signal.aborted)
          setState({
            ...previous,
            key: requestKey,
            page: previous?.page ?? 0,
            count: previous?.count ?? 0,
            loading: false,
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
    if (!url) return
    const timer = setTimeout(() => void fetchPage(url, key, 0), 0)
    return () => {
      clearTimeout(timer)
      controller.current?.abort()
    }
  }, [url, key, fetchPage])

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
    retry: current?.data ? loadMore : reload,
    more,
    loadMore,
  }
}
