import { useOutletContext } from 'react-router-dom'
import type { UserProfile } from '../api/users'
export type AppLayoutContext = {
  user: UserProfile | null
  profileLoading: boolean
  profileError: string
  reloadProfile: () => void
  notify: (message: string) => void
}
export function useAppLayout() {
  return useOutletContext<AppLayoutContext>()
}
