import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../api/client'
import { useAppLayout } from '../layouts/useAppLayout'

type Usage = { limit: number; remaining: number; resetsAt: string; riskUsesModel: boolean }

export function useGenerationQuota() {
  const [usage, setUsage] = useState<Usage | null>(null)
  const { notify } = useAppLayout()
  const pending = useRef<AbortController | null>(null)
  const refresh = useCallback(async () => {
    pending.current?.abort()
    const controller = new AbortController()
    pending.current = controller
    try {
      const next = await api<Usage>('/api/v1/assistant/usage', controller.signal)
      if (!controller.signal.aborted) setUsage(next)
    } catch {
      if (!controller.signal.aborted) {
        setUsage(null)
        notify('Не удалось обновить остаток генераций.')
      }
    }
  }, [notify])

  useEffect(() => {
    const initial = window.setTimeout(refresh, 0)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearTimeout(initial)
      pending.current?.abort()
      window.removeEventListener('focus', refresh)
    }
  }, [refresh])

  useEffect(() => {
    if (!usage) return
    const delay = Math.max(30_000, Date.parse(usage.resetsAt) - Date.now() + 500)
    const timer = window.setTimeout(refresh, delay)
    return () => window.clearTimeout(timer)
  }, [usage, refresh])

  const exhausted = usage?.remaining === 0
  const label = usage
    ? exhausted
      ? '0 из ' + usage.limit + ' до 00:00 МСК'
      : 'Осталось ' + usage.remaining + ' из ' + usage.limit
    : 'Лимит на сегодня'
  return { exhausted, label, refresh, usage }
}
