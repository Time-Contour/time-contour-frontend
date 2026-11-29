import { useOutletContext } from 'react-router-dom'
import type { UserProfile } from '../api/users'
import type { Density } from '../hooks/useDensity'
export type AppLayoutContext = {
  user: UserProfile | null
  profileLoading: boolean
  profileError: string
  reloadProfile: () => void
  density: Density
  setDensity: (value: Density) => void
  notify: (message: string) => void
}
export function useAppLayout() {
  return useOutletContext<AppLayoutContext>()
}
