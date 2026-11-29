import { useCallback, useEffect, useState } from 'react'
import { getCurrentUser } from '../api/users'
import type { UserProfile } from '../api/users'

type ProfileState = { profile: UserProfile | null; loading: boolean; error: string }
export function useUserProfile() {
  const [state, setState] = useState<ProfileState>({ profile: null, loading: true, error: '' })
  const [revision, setRevision] = useState(0)
  const reload = useCallback(() => {
    setState((previous) => ({ ...previous, loading: true, error: '' }))
    setRevision((value) => value + 1)
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    getCurrentUser(controller.signal)
      .then((profile) => {
        if (!controller.signal.aborted) setState({ profile, loading: false, error: '' })
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted)
          setState((previous) => ({
            ...previous,
            loading: false,
            error: cause instanceof Error ? cause.message : 'Не удалось загрузить профиль.',
          }))
      })
    return () => controller.abort()
  }, [revision])
  return { ...state, reload }
}
