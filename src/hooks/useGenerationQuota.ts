import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../api/client'
import { useAppLayout } from '../layouts/useAppLayout'
import type { ChatLimits } from '../api/assistant'

type Usage = ChatLimits & {
  limit: number
  remaining: number
  resetsAt: string
  riskUsesModel: boolean
}

const MIN_QUOTA_REFRESH_MS = 30_000
const RESET_CLOCK_MARGIN_MS = 500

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
      if (
        !next ||
        !Number.isSafeInteger(next.contextMaxCharacters) ||
        !Number.isSafeInteger(next.maxMessageCharacters) ||
        !Number.isSafeInteger(next.maxMessages) ||
        next.maxMessageCharacters <= 0 ||
        next.contextMaxCharacters < next.maxMessageCharacters ||
        next.maxMessages < 1 ||
        !Number.isSafeInteger(next.limit) ||
        !Number.isSafeInteger(next.remaining) ||
        next.limit < 1 ||
        next.remaining < 0 ||
        next.remaining > next.limit ||
        !Number.isFinite(Date.parse(next.resetsAt))
      ) {
        throw new Error('Invalid assistant usage')
      }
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
    const delay = Math.max(
      MIN_QUOTA_REFRESH_MS,
      Date.parse(usage.resetsAt) - Date.now() + RESET_CLOCK_MARGIN_MS,
    )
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
