import { useCallback, useEffect, useRef, useState } from 'react'
import {
  getNotifications,
  markNotificationRead,
  mergeNotificationPages,
  type NotificationFeed,
} from '../api/notifications'

const NOTIFICATION_POLL_INTERVAL_MS = 30_000

type State = NotificationFeed & {
  status: 'idle' | 'loading' | 'ready' | 'error'
  page: number
  count: number
  exhausted: boolean
}

const initial: State = {
  status: 'idle',
  items: [],
  total: 0,
  unread: 0,
  page: 0,
  count: 0,
  exhausted: false,
}

export function useNotifications() {
  const [state, setState] = useState<State>(initial)
  const request = useRef<AbortController | null>(null)
  const expanded = useRef(false)
  const foreground = useRef(false)
  const marking = useRef(new Set<string>())
  const readRevision = useRef(0)
  const confirmedReads = useRef(new Set<string>())

  const cancel = useCallback(() => {
    request.current?.abort()
    request.current = null
    foreground.current = false
  }, [])

  const markRead = useCallback(async (id: string) => {
    if (marking.current.has(id) || confirmedReads.current.has(id)) return
    marking.current.add(id)
    try {
      await markNotificationRead(id)
      confirmedReads.current.add(id)
      readRevision.current += 1
      setState((current) => ({
        ...current,
        unread: Math.max(
          0,
          current.unread - Number(current.items.some((item) => item.id === id && !item.read)),
        ),
        items: current.items.map((item) => (item.id === id ? { ...item, read: true } : item)),
      }))
    } finally {
      marking.current.delete(id)
    }
  }, [])

  const fetchPage = useCallback(async (page = 0, background = false) => {
    if (background && (request.current || marking.current.size)) return
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    foreground.current = !background
    const revision = readRevision.current
    if (!background) {
      setState((current) =>
        page === 0
          ? { ...initial, status: 'loading', unread: current.unread }
          : { ...current, status: 'loading' },
      )
    }
    try {
      const response = await getNotifications(page, controller.signal)
      if (controller.signal.aborted) return
      setState((current) => {
        const unread = revision === readRevision.current ? response.unread : current.unread
        // Polling updates the badge, but never changes the open list or its pagination offset.
        if (background && expanded.current) return { ...current, unread }
        const items = response.items.map((item) =>
          confirmedReads.current.has(item.id) ? { ...item, read: true } : item,
        )
        return {
          ...response,
          unread,
          status: 'ready',
          page,
          count: (page === 0 ? 0 : current.count) + items.length,
          exhausted: items.length === 0,
          items: page === 0 ? items : mergeNotificationPages(current.items, items),
        }
      })
    } catch {
      if (!controller.signal.aborted && !background)
        setState((current) => ({ ...current, status: 'error' }))
    } finally {
      if (request.current === controller) {
        request.current = null
        foreground.current = false
      }
    }
  }, [])

  const load = useCallback(() => {
    expanded.current = true
    confirmedReads.current.clear()
    return fetchPage()
  }, [fetchPage])

  const close = useCallback(() => {
    expanded.current = false
    cancel()
  }, [cancel])

  const more = !state.exhausted && state.count < state.total
  const loadMore = () => {
    if (!foreground.current && more) void fetchPage(state.page + 1)
  }

  useEffect(() => {
    const initialLoad = window.setTimeout(() => void fetchPage(), 0)
    const interval = window.setInterval(
      () => void fetchPage(0, true),
      NOTIFICATION_POLL_INTERVAL_MS,
    )
    return () => {
      window.clearTimeout(initialLoad)
      window.clearInterval(interval)
      cancel()
    }
  }, [cancel, fetchPage])

  return { ...state, load, cancel: close, markRead, more, loadMore }
}
