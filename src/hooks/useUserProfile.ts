import { useCallback, useEffect, useState } from 'react'
import { getCurrentUser } from '../api/users'
import type { UserProfile } from '../api/users'
export function useUserProfile() {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const reload = useCallback(() => setRevision((value) => value + 1), [])
  useEffect(() => {
    const controller = new AbortController()
    getCurrentUser(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return
        setProfile(data)
        setError('')
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted)
          setError(cause instanceof Error ? cause.message : 'Не удалось загрузить профиль.')
      })
    return () => controller.abort()
  }, [revision])
  return { profile, error, reload }
}
