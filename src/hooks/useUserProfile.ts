import { useCallback, useEffect, useState } from 'react'
import { clearUserProfile } from '../api/user-profile-resource'
import { getCurrentUser } from '../api/users'
import type { UserProfile } from '../api/users'

type ProfileState = { profile: UserProfile | null; loading: boolean; error: string }
export function useUserProfile() {
  const [state, setState] = useState<ProfileState>({ profile: null, loading: true, error: '' })
  const [revision, setRevision] = useState(0)
  const reload = useCallback(() => {
    clearUserProfile()
    setState((previous) => ({ ...previous, loading: true, error: '' }))
    setRevision((value) => value + 1)
  }, [])
  useEffect(() => {
    let active = true
    getCurrentUser()
      .then((profile) => {
        if (active) setState({ profile, loading: false, error: '' })
      })
      .catch((cause: unknown) => {
        if (active)
          setState((previous) => ({
            ...previous,
            loading: false,
            error: cause instanceof Error ? cause.message : 'Не удалось загрузить профиль.',
          }))
      })
    return () => {
      active = false
    }
  }, [revision])
  return { ...state, reload }
}
