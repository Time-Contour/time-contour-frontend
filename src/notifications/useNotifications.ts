import { useCallback, useEffect, useRef, useState } from 'react'
import { getNotifications, markNotificationRead, type NotificationFeed } from '../api/notifications'

const NOTIFICATION_POLL_INTERVAL_MS = 30_000

type State = NotificationFeed & {
  status: 'idle' | 'loading' | 'ready' | 'error'
  page: number
  count: number
}
const initial: State = { status: 'idle', items: [], total: 0, unread: 0, page: 0, count: 0 }

export function useNotifications() {
  const [state, setState] = useState<State>(initial)
  const request = useRef<AbortController | null>(null)
  const busy = useRef(false)
  const expanded = useRef(false)
  const cancel = useCallback(() => request.current?.abort(), [])
  const markRead = useCallback(async (id: string) => {
    await markNotificationRead(id)
    setState((current) => ({
      ...current,
      unread: Math.max(
        0,
        current.unread - Number(current.items.some((item) => item.id === id && !item.read)),
      ),
      items: current.items.map((item) => (item.id === id ? { ...item, read: true } : item)),
    }))
  }, [])
  const fetchPage = useCallback(async (page = 0, background = false) => {
    if (busy.current && background) return
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    busy.current = true
    if (!background) setState((current) => ({ ...current, status: 'loading' }))
    try {
      const response = await getNotifications(page, controller.signal)
      if (controller.signal.aborted) return
      setState((current) => {
        if (background && expanded.current && current.page > 0)
          return { ...current, unread: response.unread }
        if (page === 0) return { ...response, status: 'ready', page, count: response.items.length }
        return {
          ...response,
          status: 'ready',
          page,
          count: response.items.length ? current.count + response.items.length : response.total,
          items: [
            ...new Map(
              [...current.items, ...response.items].map((item) => [item.id, item]),
            ).values(),
          ],
        }
      })
    } catch {
      if (!controller.signal.aborted && !background)
        setState((current) => ({ ...current, status: 'error' }))
    } finally {
      if (request.current === controller) busy.current = false
    }
  }, [])

  const load = useCallback(() => {
    expanded.current = true
    return fetchPage()
  }, [fetchPage])
  const close = useCallback(() => {
    expanded.current = false
    cancel()
  }, [cancel])
  const more = state.count < state.total
  const loadMore = () => {
    if (!busy.current && more) void fetchPage(state.page + 1)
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
