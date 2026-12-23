import { useCallback, useEffect, useRef, useState } from 'react'
import { getNotifications } from '../api/notifications'
import type { NotificationDto } from '../api/notifications'

type State = {
  status: 'idle' | 'loading' | 'ready' | 'error'
  items: NotificationDto[]
}

export function useNotifications() {
  const [state, setState] = useState<State>({ status: 'idle', items: [] })
  const request = useRef<AbortController | null>(null)
  const cancel = useCallback(() => request.current?.abort(), [])

  const load = useCallback(async () => {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setState({ status: 'loading', items: [] })
    try {
      const items = await getNotifications(controller.signal)
      if (!controller.signal.aborted) setState({ status: 'ready', items })
    } catch {
      if (!controller.signal.aborted) setState({ status: 'error', items: [] })
    }
  }, [])

  useEffect(() => cancel, [cancel])
  return { ...state, load, cancel }
}
